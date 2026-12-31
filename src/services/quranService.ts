import { JUZ_INFO } from '../data/juzMapping';
import { foldForSearch } from '../utils/arabicSearch';
import { removeCached } from './content/contentCache';
import { contentManifest, loadContent } from './content/manifest';
import { DEFAULT_TRANSLATION, quranEncProvider } from './content/QuranEncProvider';
import { everyAyahVerseUrl } from './quranAudio';

// The Arabic text, pages and juz are bundled with the app (from Quran.com, see
// scripts/syncIslamicContent.mjs), so the whole mushaf works offline.
// Translations and tafsirs come from ./content/QuranEncProvider.ts.

const QURAN_SURAH_NAMES_AR: Record<number, string> = {
  1: 'الفاتحة', 2: 'البقرة', 3: 'آل عمران', 4: 'النساء', 5: 'المائدة', 6: 'الأنعام', 7: 'الأعراف',
  8: 'الأنفال', 9: 'التوبة', 10: 'يونس', 11: 'هود', 12: 'يوسف', 13: 'الرعد', 14: 'إبراهيم', 15: 'الحجر',
  16: 'النحل', 17: 'الإسراء', 18: 'الكهف', 19: 'مريم', 20: 'طه', 21: 'الأنبياء', 22: 'الحج', 23: 'المؤمنون',
  24: 'النور', 25: 'الفرقان', 26: 'الشعراء', 27: 'النمل', 28: 'القصص', 29: 'العنكبوت', 30: 'الروم',
  31: 'لقمان', 32: 'السجدة', 33: 'الأحزاب', 34: 'سبأ', 35: 'فاطر', 36: 'يس', 37: 'الصافات', 38: 'ص',
  39: 'الزمر', 40: 'غافر', 41: 'فصلت', 42: 'الشورى', 43: 'الزخرف', 44: 'الدخان', 45: 'الجاثية', 46: 'الأحقاف',
  47: 'محمد', 48: 'الفتح', 49: 'الحجرات', 50: 'ق', 51: 'الذاريات', 52: 'الطور', 53: 'النجم', 54: 'القمر',
  55: 'الرحمن', 56: 'الواقعة', 57: 'الحديد', 58: 'المجادلة', 59: 'الحشر', 60: 'الممتحنة', 61: 'الصف', 62: 'الجمعة',
  63: 'المنافقون', 64: 'التغابن', 65: 'الطلاق', 66: 'التحريم', 67: 'الملك', 68: 'القلم', 69: 'الحاقة', 70: 'المعارج',
  71: 'نوح', 72: 'الجن', 73: 'المزمل', 74: 'المدثر', 75: 'القيامة', 76: 'الإنسان', 77: 'المرسلات', 78: 'النبأ',
  79: 'النازعات', 80: 'عبس', 81: 'التكوير', 82: 'الانفطار', 83: 'المطففين', 84: 'الانشقاق', 85: 'البروج', 86: 'الطارق',
  87: 'الأعلى', 88: 'الغاشية', 89: 'الفجر', 90: 'البلد', 91: 'الشمس', 92: 'الليل', 93: 'الضحى', 94: 'الشرح',
  95: 'التين', 96: 'العلق', 97: 'القدر', 98: 'البينة', 99: 'الزلزلة', 100: 'العاديات', 101: 'القارعة', 102: 'التكاثر',
  103: 'العصر', 104: 'الهمزة', 105: 'الفيل', 106: 'قريش', 107: 'الماعون', 108: 'الكوثر', 109: 'الكافرون', 110: 'النصر',
  111: 'المسد', 112: 'الإخلاص', 113: 'الفلق', 114: 'الناس',
};

export const getSurahNameAr = (surahNumber: number): string => QURAN_SURAH_NAMES_AR[surahNumber] ?? '';

export interface QuranChapter {
  id: number;
  nameSimple: string;
  nameComplex: string;
  nameArabic: string;
  versesCount: number;
  revelationPlace: string;
  revelationOrder: number;
  bismillahPre: boolean;
  translatedName: string;
  pages?: number[];
}

export interface QuranVerse {
  id: number;
  verseNumber: number;
  verseKey: string;
  textUthmani: string;
  audioUrl?: string;
  pageNumber?: number;
  juzNumber?: number;
}

export interface QuranSearchResult {
  verseKey: string;
  textUthmani: string;
}

export interface JuzItem {
  juzNumber: number;
  verseKeyStart: string;
  verseKeyEnd: string;
  nameAr: string;
  surahNameAr: string;
}

export interface IQuranProvider {
  getChapters(): Promise<QuranChapter[]>;
  getVerses(chapterId: number): Promise<QuranVerse[]>;
  getJuzs(): Promise<JuzItem[]>;
  getJuzVerses(juzNumber: number): Promise<QuranVerse[]>;
  getPageVerses(pageNumber: number): Promise<QuranVerse[]>;
  /** All matching verses, in the order of the mushaf. */
  searchQuran(query: string): Promise<QuranSearchResult[]>;
}

/** Older versions saved the responses of api.quran.com in the browser. */
export function removeLegacyQuranCache(): void {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('quran_cache_')) localStorage.removeItem(key);
    }
  } catch {
    // storage unavailable: nothing to clean
  }
  void removeCached('quran-com/');
}

interface MushafFile {
  chapters: QuranChapter[];
  /** [text, page, juz] per verse, grouped by sura. */
  suras: [string, number, number][][];
}

interface Mushaf {
  chapters: QuranChapter[];
  verses: QuranVerse[];
}

export class BundledQuranProvider implements IQuranProvider {
  private mushaf: Promise<Mushaf> | null = null;
  private searchable: Promise<string[]> | null = null;

  private load(): Promise<Mushaf> {
    this.mushaf ??= loadContent<MushafFile>(contentManifest.mushaf.file.path)
      .then(({ chapters, suras }) => {
        let id = 0;
        const verses = suras.flatMap((sura, s) =>
          sura.map(([textUthmani, pageNumber, juzNumber], v) => ({
            id: ++id,
            verseNumber: v + 1,
            verseKey: `${s + 1}:${v + 1}`,
            textUthmani,
            audioUrl: everyAyahVerseUrl(s + 1, v + 1),
            pageNumber,
            juzNumber,
          }))
        );
        return { chapters, verses };
      })
      .catch((err) => {
        this.mushaf = null; // so that the next call tries again
        throw err;
      });
    return this.mushaf;
  }

  /** Folded text of every verse, in the order of the mushaf. */
  private loadSearchable(): Promise<string[]> {
    this.searchable ??= loadContent<string[][]>(contentManifest.mushaf.searchFile.path)
      .then((suras) => suras.flat().map(foldForSearch))
      .catch((err) => {
        this.searchable = null;
        throw err;
      });
    return this.searchable;
  }

  async getChapters(): Promise<QuranChapter[]> {
    return (await this.load()).chapters;
  }

  async getVerses(chapterId: number): Promise<QuranVerse[]> {
    const prefix = `${chapterId}:`;
    return (await this.load()).verses.filter((v) => v.verseKey.startsWith(prefix));
  }

  async getJuzs(): Promise<JuzItem[]> {
    return JUZ_INFO.map((j) => ({
      juzNumber: j.juzNumber,
      verseKeyStart: `${j.startSurah}:${j.startVerse}`,
      verseKeyEnd: `${j.endSurah}:${j.endVerse}`,
      nameAr: j.nameAr,
      surahNameAr: j.surahNameAr,
    }));
  }

  async getJuzVerses(juzNumber: number): Promise<QuranVerse[]> {
    return (await this.load()).verses.filter((v) => v.juzNumber === juzNumber);
  }

  async getPageVerses(pageNumber: number): Promise<QuranVerse[]> {
    return (await this.load()).verses.filter((v) => v.pageNumber === pageNumber);
  }

  /** Arabic words are looked up in the Quran itself, others in the English translation. */
  async searchQuran(query: string): Promise<QuranSearchResult[]> {
    const needle = foldForSearch(query).replace(/\s+/g, ' ').trim();
    if (!needle) return [];
    const { verses } = await this.load();
    let matches: (verse: QuranVerse, index: number) => boolean;
    if (/[\u0621-\u064A]/.test(needle)) {
      const searchable = await this.loadSearchable();
      matches = (_, i) => searchable[i].includes(needle);
    } else {
      await quranEncProvider.load(DEFAULT_TRANSLATION);
      matches = (v) => {
        const [sura, aya] = v.verseKey.split(':').map(Number);
        const entry = quranEncProvider.getEntry(DEFAULT_TRANSLATION, sura, aya);
        return !!entry && foldForSearch(entry.text).includes(needle);
      };
    }
    return verses.filter(matches).map(({ verseKey, textUthmani }) => ({ verseKey, textUthmani }));
  }
}

export const quranService: IQuranProvider = new BundledQuranProvider();
