import { Hadith, HadithLanguage, LocalizedText } from '../types';
import { hadeethEncProvider, HadithCategory, IHadithProvider } from './content/HadeethEncProvider';
import { foldForSearch } from '../utils/arabicSearch';

/**
 * Facets match words inside the published Arabic grade and takhrij, which every
 * hadith has. They only narrow the list: the cards show the published wording.
 */
interface Facet {
  id: string;
  label: LocalizedText;
  match: (published: string) => boolean;
}

const AGREED = 'متفق عليه';
const SAHIH = /صحيح|صححه|تصحيح/;
const HASAN = /حسن/;

export const GRADE_FACETS: Facet[] = [
  { id: 'sahih', label: { ar: 'صحيح', en: 'Authentic (sahih)' }, match: (g) => SAHIH.test(g) },
  { id: 'hasan', label: { ar: 'حسن', en: 'Good (hasan)' }, match: (g) => HASAN.test(g) },
  {
    id: 'other',
    label: { ar: 'غير ذلك', en: 'Other' },
    match: (g) => g.includes('ضعيف') || (!SAHIH.test(g) && !HASAN.test(g)),
  },
];

const book = (id: string, ar: string, en: string, pattern: RegExp, agreed = false): Facet => ({
  id,
  label: { ar, en },
  match: (t) => pattern.test(t) || (agreed && t.includes(AGREED)),
});

export const BOOK_FACETS: Facet[] = [
  { id: 'agreed', label: { ar: AGREED, en: 'Al-Bukhari and Muslim' }, match: (t) => t.includes(AGREED) },
  book('bukhari', 'البخاري', 'Al-Bukhari', /البخاري/, true),
  book('muslim', 'مسلم', 'Muslim', /مسلم/, true),
  book('abudawud', 'أبو داود', 'Abu Dawud', /أبو داود|أبي داود/),
  book('tirmidhi', 'الترمذي', 'At-Tirmidhi', /الترمذي/),
  book('nasai', 'النسائي', "An-Nasa'i", /النسائي/),
  book('ibnmajah', 'ابن ماجه', 'Ibn Majah', /ابن ماج[هة]/),
  book('ahmad', 'أحمد', 'Ahmad', /أحمد/),
  book('malik', 'مالك', 'Malik', /مالك/),
];

export interface HadithFilterOptions {
  query?: string;
  /** Id from BOOK_FACETS. */
  book?: string;
  /** Id from GRADE_FACETS. */
  grade?: string;
  /** HadeethEnc category id; its sub-categories are included. */
  tag?: string;
}

export interface HadithTag {
  id: string;
  title: string;
}

const DAY = 24 * 60 * 60 * 1000;
/** Days since 1970 in the user's own calendar day. */
const today = (): number => {
  const now = new Date();
  return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY);
};

/** "الفضائل والآداب" */
const VIRTUES_CATEGORY = '5';
/** Longer ones are skipped, never shortened. */
const MAX_BENEFIT_LENGTH = 180;

export class HadithService {
  private searchIndex = new WeakMap<Hadith, string>();

  constructor(private provider: IHadithProvider = hadeethEncProvider) {}

  getHadiths(language: HadithLanguage): Promise<Hadith[]> {
    return this.provider.getAll(language);
  }

  /** The main HadeethEnc topics, named as published. */
  async getTags(language: HadithLanguage): Promise<HadithTag[]> {
    return (await this.provider.getCategories())
      .filter((c) => c.parentId === null && c.title[language])
      .map((c) => ({ id: c.id, title: c.title[language]! }));
  }

  async searchAndFilter(options: HadithFilterOptions, language: HadithLanguage): Promise<Hadith[]> {
    const [all, categories] = await Promise.all([
      this.getHadiths(language),
      options.tag ? this.provider.getCategories() : [],
    ]);
    const grade = GRADE_FACETS.find((f) => f.id === options.grade);
    const inBook = BOOK_FACETS.find((f) => f.id === options.book);
    const tags = options.tag ? this.withDescendants(options.tag, categories) : null;
    const words = foldForSearch(options.query ?? '').split(/\s+/).filter(Boolean);

    return all.filter(
      (h) =>
        (!grade || grade.match(h.original.grade)) &&
        (!inBook || inBook.match(h.original.takhrij)) &&
        (!tags || h.categories.some((c) => tags.has(c))) &&
        (words.length === 0 || this.matches(h, words))
    );
  }

  getById(id: string, language: HadithLanguage): Promise<Hadith | null> {
    return this.provider.getById(id, language);
  }

  /** The same hadith all day long, without loading the whole collection. */
  async getHadithOfTheDay(language: HadithLanguage): Promise<Hadith> {
    const day = today();
    const { chunkCount } = this.provider;
    // Some chunks can be empty in a language with few translations.
    for (let i = 0; i < chunkCount; i++) {
      const chunk = await this.provider.getChunk((day + i) % chunkCount, language);
      if (chunk.length > 0) return chunk[Math.floor(day / chunkCount) % chunk.length];
    }
    throw new Error(`No hadiths in language ${language}`);
  }

  /**
   * One published benefit, whole, from an authentic hadith on virtues and
   * manners. Half the collection away from the hadith of the day.
   */
  async getBenefitOfTheDay(language: HadithLanguage): Promise<{ hadith: Hadith; benefit: string }> {
    const day = today();
    const { chunkCount } = this.provider;
    const virtues = this.withDescendants(VIRTUES_CATEGORY, await this.provider.getCategories());
    for (let i = 0; i < chunkCount; i++) {
      const chunk = await this.provider.getChunk((day + (chunkCount >> 1) + i) % chunkCount, language);
      const benefits = chunk
        .filter((h) => SAHIH.test(h.original.grade) && h.categories.some((c) => virtues.has(c)))
        .flatMap((hadith) =>
          hadith.text.hints
            .filter((b) => b.length >= 25 && b.length <= MAX_BENEFIT_LENGTH)
            .map((benefit) => ({ hadith, benefit }))
        );
      if (benefits.length > 0) return benefits[Math.floor(day / chunkCount) % benefits.length];
    }
    throw new Error(`No benefits in language ${language}`);
  }

  private matches(h: Hadith, words: string[]): boolean {
    let text = this.searchIndex.get(h);
    if (text === undefined) {
      const parts = [h.original.title, h.original.hadeeth, h.original.takhrij];
      if (h.text !== h.original) parts.push(h.text.title, h.text.hadeeth, h.text.takhrij);
      text = foldForSearch(parts.join('\n'));
      this.searchIndex.set(h, text);
    }
    return words.every((w) => text.includes(w));
  }

  private withDescendants(id: string, categories: HadithCategory[]): Set<string> {
    const ids = new Set([id]);
    for (let size = 0; size !== ids.size; ) {
      size = ids.size;
      for (const c of categories) if (c.parentId && ids.has(c.parentId)) ids.add(c.id);
    }
    return ids;
  }
}

export const hadithService = new HadithService();
