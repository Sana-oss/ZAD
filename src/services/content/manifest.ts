import manifestJson from '../../data/content-manifest.json';
import { HadithLanguage, LocalizedText, QuranTextKind } from '../../types';

/** Written by scripts/syncIslamicContent.mjs. */
interface ContentFile {
  path: string;
  sha256: string;
}

export interface QuranManifestEntry {
  key: string;
  kind: QuranTextKind;
  language: string;
  direction: 'rtl' | 'ltr';
  name: LocalizedText;
  publisher: LocalizedText;
  version: string;
  lastUpdate: string;
  fetchedAt: string;
  sourceUrl: string;
  file: ContentFile;
}

export interface HadithManifestEntry {
  language: HadithLanguage;
  direction: 'rtl' | 'ltr';
  version: string;
  lastUpdate: string;
  fetchedAt: string;
  count: number;
  sourceUrl: string;
  files: ContentFile[];
}

interface ContentManifest {
  /** The Uthmani text from Quran.com, and its everyday spelling to search in. */
  mushaf: { sourceUrl: string; fetchedAt: string; file: ContentFile; searchFile: ContentFile };
  /** Adhkar quoted from the book Hisn al-Muslim, as published by IslamHouse.com. */
  hisn: { sourceUrl: string; documentUrl: string; documentSha256: string; fetchedAt: string; file: ContentFile };
  quran: QuranManifestEntry[];
  hadith: {
    chunks: number;
    /** First hadith id of every chunk, ascending. */
    chunkStarts: number[];
    categories: ContentFile;
    languages: Record<HadithLanguage, HadithManifestEntry>;
  };
}

export const contentManifest = manifestJson as unknown as ContentManifest;

// Only the URLs end up in the main bundle; the files are fetched on demand.
const urls = import.meta.glob('../../data/content/**/*.json', {
  query: '?url',
  import: 'default',
  eager: true,
}) as Record<string, string>;

export const contentUrl = (path: string): string => {
  const url = urls[`../../data/content/${path}`];
  if (!url) throw new Error(`Content file is not bundled: ${path}`);
  return url;
};

export async function loadContent<T>(path: string): Promise<T> {
  const res = await fetch(contentUrl(path));
  if (!res.ok) throw new Error(`Could not load ${path}: HTTP ${res.status}`);
  return (await res.json()) as T;
}

/** Fetches every bundled file, so the service worker keeps them for offline use. */
export async function downloadAllContent(onProgress: (done: number, total: number) => void): Promise<void> {
  const all = Object.values(urls);
  let next = 0;
  let done = 0;
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      while (next < all.length) {
        const res = await fetch(all[next++]);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        await res.arrayBuffer();
        onProgress(++done, all.length);
      }
    })
  );
}

export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return Math.sign(d);
  }
  return 0;
}
