/**
 * Translations and tafsirs from QuranEnc.com.
 *
 * The bundled copy is always available. When online, a newer published version
 * of the texts in use replaces it and is kept for offline use.
 * API: https://quranenc.com/en/home/api
 */
import { QuranTextEntry, QuranTextInfo, QuranTextKind } from '../../types';
import { compareVersions, contentManifest, loadContent, QuranManifestEntry } from './manifest';
import { readCache, writeCache } from './contentCache';

const API = 'https://quranenc.com/api/v1';
const CHECK_INTERVAL = 24 * 60 * 60 * 1000;
const TOTAL_SURAS = 114;
const TOTAL_AYAT = 6236;

export const DEFAULT_TRANSLATION = 'english_saheeh';
export const DEFAULT_TAFSIR = 'arabic_moyassar';

/** [text] or [text, footnotes] per verse, grouped by sura. */
interface QuranTextData {
  key: string;
  version: string;
  fetchedAt: string;
  suras: [string, string?][][];
}

export interface IQuranTextProvider {
  list(kind: QuranTextKind): QuranTextInfo[];
  /** The chosen key when it is still offered, else the default of that kind. */
  resolveKey(kind: QuranTextKind, key?: string): string;
  load(key: string): Promise<void>;
  /** Null until `load(key)` has finished. */
  getEntry(key: string, sura: number, aya: number): QuranTextEntry | null;
  /** Downloads a newer published version if there is one. Resolves to true if so. */
  update(key: string): Promise<boolean>;
  subscribe(listener: () => void): () => void;
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`QuranEnc: HTTP ${res.status} for ${url}`);
  return (await res.json()) as T;
}

const fetchVersion = async (key: string): Promise<string> =>
  (await getJson<{ version: string }>(`${API}/translations/updates?key=${key}`)).version;

export class QuranEncProvider implements IQuranTextProvider {
  private data = new Map<string, QuranTextData>();
  private loading = new Map<string, Promise<void>>();
  private updating = new Map<string, Promise<boolean>>();
  private listeners = new Set<() => void>();

  list(kind: QuranTextKind): QuranTextInfo[] {
    return contentManifest.quran
      .filter((q) => q.kind === kind)
      .map(({ key, language, direction, name, publisher, version }) => ({
        key,
        kind,
        language,
        direction,
        name,
        publisher,
        version: this.data.get(key)?.version ?? version,
      }));
  }

  resolveKey(kind: QuranTextKind, key?: string): string {
    const known = contentManifest.quran.some((q) => q.kind === kind && q.key === key);
    return known ? key! : kind === 'translation' ? DEFAULT_TRANSLATION : DEFAULT_TAFSIR;
  }

  load(key: string): Promise<void> {
    if (this.data.has(key)) return Promise.resolve();
    let job = this.loading.get(key);
    if (!job) {
      job = this.loadBest(key).finally(() => this.loading.delete(key));
      this.loading.set(key, job);
    }
    return job;
  }

  getEntry(key: string, sura: number, aya: number): QuranTextEntry | null {
    const data = this.data.get(key);
    const verse = data?.suras[sura - 1]?.[aya - 1];
    if (!data || !verse) return null;
    const info = this.info(key);
    return {
      text: verse[0],
      footnotes: verse[1],
      language: info.language,
      direction: info.direction,
      attribution: {
        sourceName: 'QuranEnc.com',
        sourceUrl: `${info.sourceUrl}/${sura}/${aya}`,
        publisher: info.publisher,
        translationName: info.name,
        version: data.version,
        fetchedAt: data.fetchedAt,
      },
    };
  }

  update(key: string): Promise<boolean> {
    let job = this.updating.get(key);
    if (!job) {
      job = this.fetchNewer(key).finally(() => this.updating.delete(key));
      this.updating.set(key, job);
    }
    return job;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private info(key: string): QuranManifestEntry {
    const info = contentManifest.quran.find((q) => q.key === key);
    if (!info) throw new Error(`Unknown QuranEnc text: ${key}`);
    return info;
  }

  private use(data: QuranTextData): void {
    this.data.set(data.key, data);
    this.listeners.forEach((l) => l());
  }

  /** The newest copy on this device: a downloaded update or the bundled file. */
  private async loadBest(key: string): Promise<void> {
    const info = this.info(key);
    const downloaded = (await readCache<QuranTextData>(`quranenc/${key}`))?.data;
    this.use(
      downloaded && compareVersions(downloaded.version, info.version) > 0
        ? downloaded
        : await loadContent<QuranTextData>(info.file.path)
    );
  }

  private async fetchNewer(key: string): Promise<boolean> {
    await this.load(key);
    const checkKey = `quranenc-checked/${key}`;
    const checked = await readCache<true>(checkKey);
    if (checked && Date.now() - checked.savedAt < CHECK_INTERVAL) return false;

    const version = await fetchVersion(key);
    const current = this.data.get(key)!;
    if (compareVersions(version, current.version) <= 0) {
      await writeCache(checkKey, true);
      return false;
    }

    const suras: QuranTextData['suras'] = new Array(TOTAL_SURAS);
    let next = 1;
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        while (next <= TOTAL_SURAS) {
          const sura = next++;
          const { result } = await getJson<{
            result: { translation: string; footnotes: string | null }[];
          }>(`${API}/translation/sura/${key}/${sura}`);
          suras[sura - 1] = result.map((a) =>
            a.footnotes ? [a.translation, a.footnotes] : [a.translation]
          );
        }
      })
    );
    // Replace the old copy only when the new one is complete and consistent.
    if (suras.reduce((sum, s) => sum + s.length, 0) !== TOTAL_AYAT) return false;
    if ((await fetchVersion(key)) !== version) return false;

    const data: QuranTextData = { key, version, fetchedAt: new Date().toISOString(), suras };
    await writeCache(`quranenc/${key}`, data);
    await writeCache(checkKey, true);
    this.use(data);
    return true;
  }
}

export const quranEncProvider: IQuranTextProvider = new QuranEncProvider();
