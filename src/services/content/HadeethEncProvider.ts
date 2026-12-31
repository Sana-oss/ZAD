/**
 * Hadiths from HadeethEnc.com, read from the bundled files.
 *
 * There is no online update here on purpose: the site's data files send no CORS
 * headers and its API does not report a version, so the app could not tell
 * which version it shows. New versions arrive with app releases, which
 * `npm run content:check` enforces.
 */
import { Attribution, Hadith, HadithLanguage, HadithText, LocalizedText } from '../../types';
import { contentManifest, loadContent } from './manifest';

interface RawHadith {
  id: string;
  title: string;
  hadeeth: string;
  explanation: string;
  hints: string[];
  grade: string;
  attribution: string;
}

interface RawArabicHadith extends RawHadith {
  words: { word: string; meaning: string }[];
  reference: string;
  categories: string[];
}

export interface HadithCategory {
  id: string;
  parentId: string | null;
  /** English is missing for categories without a translated hadith. */
  title: Partial<LocalizedText>;
}

export interface IHadithProvider {
  readonly chunkCount: number;
  getChunk(index: number, language: HadithLanguage): Promise<Hadith[]>;
  getAll(language: HadithLanguage): Promise<Hadith[]>;
  /** In the language if it is translated, else in Arabic. */
  getById(id: string, language: HadithLanguage): Promise<Hadith | null>;
  getCategories(): Promise<HadithCategory[]>;
}

const { chunks, chunkStarts, languages, categories } = contentManifest.hadith;

const toText = (raw: RawHadith): HadithText => ({
  title: raw.title,
  hadeeth: raw.hadeeth,
  explanation: raw.explanation,
  hints: raw.hints,
  grade: raw.grade,
  takhrij: raw.attribution,
});

export const hadithAttribution = (id: string, language: HadithLanguage): Attribution => ({
  sourceName: 'HadeethEnc.com',
  sourceUrl: `https://hadeethenc.com/${language}/browse/hadith/${id}`,
  version:
    language === 'ar'
      ? languages.ar.version
      : `${languages[language].version} (${language}) / ${languages.ar.version} (ar)`,
  fetchedAt: languages[language].fetchedAt,
});

export class HadeethEncProvider implements IHadithProvider {
  readonly chunkCount = chunks;
  private cache = new Map<string, Promise<unknown>>();

  /** Hadiths of one chunk that exist in the language, always with the Arabic original. */
  getChunk(index: number, language: HadithLanguage): Promise<Hadith[]> {
    return this.once(`${language}/${index}`, async () => {
      const [arabic, translated] = await Promise.all([
        this.raw<RawArabicHadith>('ar', index),
        language === 'ar' ? null : this.raw<RawHadith>(language, index),
      ]);
      const byId = translated && new Map(translated.map((r) => [r.id, r]));
      const result: Hadith[] = [];
      for (const ar of arabic) {
        const raw = byId ? byId.get(ar.id) : ar;
        if (!raw) continue;
        const original = toText(ar);
        result.push({
          id: ar.id,
          language,
          original,
          text: raw === ar ? original : toText(raw),
          words: ar.words,
          reference: ar.reference,
          categories: ar.categories,
          attribution: hadithAttribution(ar.id, language),
        });
      }
      return result;
    });
  }

  getAll(language: HadithLanguage): Promise<Hadith[]> {
    return this.once(`${language}/all`, async () =>
      (
        await Promise.all(Array.from({ length: chunks }, (_, i) => this.getChunk(i, language)))
      ).flat()
    );
  }

  async getById(id: string, language: HadithLanguage): Promise<Hadith | null> {
    const index = chunkStarts.filter((start) => start <= Number(id)).length - 1;
    if (index < 0) return null;
    const find = async (l: HadithLanguage) =>
      (await this.getChunk(index, l)).find((h) => h.id === id) ?? null;
    return (await find(language)) ?? (language === 'ar' ? null : find('ar'));
  }

  getCategories(): Promise<HadithCategory[]> {
    return this.once('categories', () => loadContent<HadithCategory[]>(categories.path));
  }

  private raw<T extends RawHadith>(language: HadithLanguage, index: number): Promise<T[]> {
    return this.once(`raw/${language}/${index}`, () =>
      loadContent<T[]>(languages[language].files[index].path)
    );
  }

  private once<T>(key: string, load: () => Promise<T>): Promise<T> {
    let job = this.cache.get(key) as Promise<T> | undefined;
    if (!job) {
      job = load();
      this.cache.set(key, job);
      job.catch(() => this.cache.delete(key)); // let the next call retry
    }
    return job;
  }
}

export const hadeethEncProvider: IHadithProvider = new HadeethEncProvider();
