import { QURAN_SURAS } from '../data/quran';
import { JUZ_INFO } from '../data/juzMapping';
import { everyAyahVerseUrl } from './quranAudio';
import { readCache, writeCache } from './content/contentCache';

// Arabic text, pages, juz and audio come from api.quran.com. Translations and
// tafsirs come from QuranEnc, see ./content/QuranEncProvider.ts.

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

export const getSurahNameAr = (surahNumber: number): string => {
  return QURAN_SURAH_NAMES_AR[surahNumber] ?? QURAN_SURAS.find((s) => s.number === surahNumber)?.name ?? '';
};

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

export interface QuranChapterDetail extends QuranChapter {
  pages: number[];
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

export interface PageInfo {
  pageNumber: number;
  verseKeyStart?: string;
}

export interface IQuranProvider {
  getChapters(): Promise<QuranChapter[]>;
  getChapterDetails(chapterId: number): Promise<QuranChapterDetail>;
  getVerses(chapterId: number): Promise<QuranVerse[]>;
  getChapterAudio(chapterId: number, reciterId?: number): Promise<string>;
  searchQuran(query: string): Promise<QuranSearchResult[]>;
  getJuzs(): Promise<JuzItem[]>;
  getJuzVerses(juzNumber: number): Promise<QuranVerse[]>;
  getPageVerses(pageNumber: number): Promise<QuranVerse[]>;
}

const CACHE_DURATION = 24 * 60 * 60 * 1000;
const cacheName = (key: string) => `quran-com/${key}`;

/**
 * Returns the saved copy for a day, then asks the network again. Without a
 * connection the saved copy keeps working however old it is, so everything the
 * user has opened once can be read offline.
 */
async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const saved = await readCache<T>(cacheName(key));
  if (saved && Date.now() - saved.savedAt < CACHE_DURATION) return saved.data;
  try {
    const data = await load();
    void writeCache(cacheName(key), data);
    return data;
  } catch (err) {
    if (saved) return saved.data;
    throw err;
  }
}

/** Older versions kept these responses in localStorage, next to the settings. */
export function removeLegacyQuranCache(): void {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('quran_cache_')) localStorage.removeItem(key);
    }
  } catch {
    // storage unavailable: nothing to clean
  }
}

// 1. Quran.com API Implementation
export class QuranComProvider implements IQuranProvider {
  private baseUrl = 'https://api.quran.com/api/v4';

  async getChapters(): Promise<QuranChapter[]> {
    return cached<QuranChapter[]>('chapters', async () => {
      const res = await fetch(`${this.baseUrl}/chapters?language=ar`);
      if (!res.ok) throw new Error('Failed to fetch chapters');
      const data = await res.json();
      
      const chapters: QuranChapter[] = data.chapters.map((ch: any) => ({
        id: ch.id,
        nameSimple: ch.name_simple,
        nameComplex: ch.name_complex,
        nameArabic: ch.name_arabic,
        versesCount: ch.verses_count,
        revelationPlace: ch.revelation_place,
        revelationOrder: ch.revelation_order,
        bismillahPre: ch.bismillah_pre,
        translatedName: ch.translated_name?.name || ch.name_simple,
        pages: ch.pages,
      }));
      return chapters;
    });
  }

  async getChapterDetails(chapterId: number): Promise<QuranChapterDetail> {
    return cached<QuranChapterDetail>(`chapter_detail_${chapterId}`, async () => {
      const res = await fetch(`${this.baseUrl}/chapters/${chapterId}?language=ar`);
      if (!res.ok) throw new Error('Failed to fetch chapter details');
      const data = await res.json();
      const ch = data.chapter;

      const detail: QuranChapterDetail = {
        id: ch.id,
        nameSimple: ch.name_simple,
        nameComplex: ch.name_complex,
        nameArabic: ch.name_arabic,
        versesCount: ch.verses_count,
        revelationPlace: ch.revelation_place,
        revelationOrder: ch.revelation_order,
        bismillahPre: ch.bismillah_pre,
        translatedName: ch.translated_name?.name || ch.name_simple,
        pages: ch.pages || [1, 1],
      };
      return detail;
    });
  }

  async getVerses(chapterId: number): Promise<QuranVerse[]> {
    return cached<QuranVerse[]>(`verses_${chapterId}`, async () => {
      // Fetch text_qpc_hafs from Quran.com
      // Setting per_page to 300 to fetch all verses of any surah in a single request (longest is Al-Baqarah with 286 verses)
      const res = await fetch(
        `${this.baseUrl}/verses/by_chapter/${chapterId}?language=ar&words=false&fields=text_qpc_hafs&per_page=300`
      );
      if (!res.ok) throw new Error('Failed to fetch verses');
      const data = await res.json();

      const verses: QuranVerse[] = data.verses.map((v: any) => {
        // Sanitize the text:
        // 1. Remove the appended verse number from text_qpc_hafs (e.g., " ٥")
        // 2. Remove ZWNJ, ZWJ, ZWS which break text shaping
        // 3. Remove Tatweel (Kashida)
        // Sanitize the text:
        // 1. Remove the appended verse number from text_qpc_hafs (e.g., " ٥")
        // 2. Remove ZWNJ, ZWJ, ZWS (not part of standard Uthmani Unicode, safe to drop)
        // NOTE: Tatweel (U+0640) is intentionally left in place. It is placed after
        // certain joining letters in the qpc_hafs encoding to correctly position
        // diacritics (harakat) so they don't render on top of the letter. Stripping
        // it breaks glyph shaping when using the matching QPC Hafs font.
        let cleanText = v.text_qpc_hafs || '';
        cleanText = cleanText.replace(/[\s\u00A0]*[\u0660-\u0669]+$/, '');
        cleanText = cleanText.replace(/[\u200B-\u200D\uFEFF]/g, '');

        return {
          id: v.id,
          verseNumber: v.verse_number,
          verseKey: v.verse_key,
          textUthmani: cleanText,
          audioUrl: everyAyahVerseUrl(chapterId, v.verse_number),
          pageNumber: v.page_number,
          juzNumber: v.juz_number,
        };
      });
      return verses;
    });
  }

  async getChapterAudio(chapterId: number, reciterId = 7): Promise<string> {
    return cached<string>(`audio_chapter_${chapterId}_reciter_${reciterId}`, async () => {
      const res = await fetch(`${this.baseUrl}/chapter_recitations/${reciterId}/${chapterId}`);
      if (!res.ok) throw new Error('Failed to fetch chapter audio');
      const data = await res.json();
      const audioUrl = data.audio_file?.audio_url;
      if (!audioUrl) throw new Error('No chapter audio');
      return audioUrl;
    });
  }

  async searchQuran(query: string): Promise<QuranSearchResult[]> {
    return cached<QuranSearchResult[]>(`search_v2_${encodeURIComponent(query)}`, async () => {
      const res = await fetch(`${this.baseUrl}/search?q=${encodeURIComponent(query)}&size=20`);
      if (!res.ok) throw new Error('Failed to search Quran');
      const data = await res.json();
      
      const results: QuranSearchResult[] = (data.search?.results || []).map((r: any) => ({
        verseKey: r.verse_key,
        textUthmani: r.text || '',
      }));
      return results;
    });
  }

  async getJuzs(): Promise<JuzItem[]> {
    return cached<JuzItem[]>('juzs', async () => {
      const res = await fetch(`${this.baseUrl}/juzs?language=ar`);
      if (!res.ok) throw new Error('Failed to fetch juzs');
      const data = await res.json();

      // Deduplicate by juz_number (API returns duplicates)
      const seen = new Set<number>();
      const juzs: JuzItem[] = [];
      for (const j of data.juzs || []) {
        if (!seen.has(j.juz_number)) {
          seen.add(j.juz_number);
          juzs.push({
            juzNumber: j.juz_number,
            verseKeyStart: j.verse_mapping ? Object.entries(j.verse_mapping)[0]?.join(':') || '' : '',
            verseKeyEnd: j.verse_mapping ? Object.entries(j.verse_mapping).slice(-1)[0]?.join(':') || '' : '',
            nameAr: '',
            surahNameAr: '',
          });
        }
      }

      // Merge in Arabic names from static mapping
      for (const j of juzs) {
        const staticJuz = JUZ_INFO.find((ji) => ji.juzNumber === j.juzNumber);
        if (staticJuz) {
          j.nameAr = staticJuz.nameAr;
          j.surahNameAr = staticJuz.surahNameAr;
        }
      }
      return juzs;
    });
  }

  async getJuzVerses(juzNumber: number): Promise<QuranVerse[]> {
    return cached<QuranVerse[]>(`juz_${juzNumber}`, async () => {
      const res = await fetch(
        `${this.baseUrl}/verses/by_juz/${juzNumber}?language=ar&words=false&fields=text_qpc_hafs&per_page=600`
      );
      if (!res.ok) throw new Error('Failed to fetch juz verses');
      const data = await res.json();

      const verses: QuranVerse[] = data.verses.map((v: any) => {
        // Tatweel (U+0640) is intentionally left in place — see getVerses() for why.
        let cleanText = v.text_qpc_hafs || '';
        cleanText = cleanText.replace(/[\s\u00A0]*[\u0660-\u0669]+$/, '');
        cleanText = cleanText.replace(/[\u200B-\u200D\uFEFF]/g, '');
        return {
          id: v.id,
          verseNumber: v.verse_number,
          verseKey: v.verse_key,
          textUthmani: cleanText,
          audioUrl: everyAyahVerseUrl(
            Number(v.verse_key.split(':')[0]),
            Number(v.verse_key.split(':')[1])
          ),
          pageNumber: v.page_number,
          juzNumber: v.juz_number,
        };
      });
      return verses;
    });
  }

  async getPageVerses(pageNumber: number): Promise<QuranVerse[]> {
    return cached<QuranVerse[]>(`page_${pageNumber}`, async () => {
      const res = await fetch(
        `${this.baseUrl}/verses/by_page/${pageNumber}?language=ar&words=false&fields=text_qpc_hafs&per_page=100`
      );
      if (!res.ok) throw new Error('Failed to fetch page verses');
      const data = await res.json();

      const verses: QuranVerse[] = data.verses.map((v: any) => {
        // Tatweel (U+0640) is intentionally left in place — see getVerses() for why.
        let cleanText = v.text_qpc_hafs || '';
        cleanText = cleanText.replace(/[\s\u00A0]*[\u0660-\u0669]+$/, '');
        cleanText = cleanText.replace(/[\u200B-\u200D\uFEFF]/g, '');
        return {
          id: v.id,
          verseNumber: v.verse_number,
          verseKey: v.verse_key,
          textUthmani: cleanText,
          audioUrl: everyAyahVerseUrl(
            Number(v.verse_key.split(':')[0]),
            Number(v.verse_key.split(':')[1])
          ),
          pageNumber: v.page_number,
          juzNumber: v.juz_number,
        };
      });
      return verses;
    });
  }
}

// 2. Offline Fallback Local Provider
export class LocalQuranProvider implements IQuranProvider {
  async getChapters(): Promise<QuranChapter[]> {
    return QURAN_SURAS.map((s) => ({
      id: s.number,
      nameSimple: s.englishName,
      nameComplex: s.englishName,
      nameArabic: s.name,
      versesCount: s.verses.length,
      revelationPlace: s.revelationType === 'مكية' || s.revelationType === 'Meccan' ? 'makkah' : 'madinah',
      revelationOrder: s.number,
      bismillahPre: s.number !== 1,
      translatedName: s.englishName,
    }));
  }

  async getChapterDetails(chapterId: number): Promise<QuranChapterDetail> {
    const found = QURAN_SURAS.find((s) => s.number === chapterId);
    if (!found) throw new Error('Chapter not found in local data');
    return {
      id: found.number,
      nameSimple: found.englishName,
      nameComplex: found.englishName,
      nameArabic: found.name,
      versesCount: found.verses.length,
      revelationPlace: found.revelationType === 'مكية' || found.revelationType === 'Meccan' ? 'makkah' : 'madinah',
      revelationOrder: found.number,
      bismillahPre: found.number !== 1,
      translatedName: found.englishName,
      pages: [1, 1],
    };
  }

  async getVerses(chapterId: number): Promise<QuranVerse[]> {
    const found = QURAN_SURAS.find((s) => s.number === chapterId);
    if (!found) throw new Error('Chapter not found in local data');
    return found.verses.map((v) => ({
      id: v.number,
      verseNumber: v.number,
      verseKey: `${chapterId}:${v.number}`,
      textUthmani: v.text,
      audioUrl: everyAyahVerseUrl(chapterId, v.number),
    }));
  }

  async getChapterAudio(chapterId: number, reciterId?: number): Promise<string> {
    return everyAyahVerseUrl(chapterId, 1);
  }

  async searchQuran(query: string): Promise<QuranSearchResult[]> {
    const queryLower = query.toLowerCase();
    const results: QuranSearchResult[] = [];
    
    for (const s of QURAN_SURAS) {
      for (const v of s.verses) {
        if (v.text.includes(query) || s.name.includes(query) || s.englishName.toLowerCase().includes(queryLower)) {
          results.push({
            verseKey: `${s.number}:${v.number}`,
            textUthmani: v.text,
          });
        }
      }
    }
    return results;
  }

  async getJuzs(): Promise<JuzItem[]> {
    return JUZ_INFO.map((j) => ({
      juzNumber: j.juzNumber,
      verseKeyStart: j.startSurah + ':' + j.startVerse,
      verseKeyEnd: j.endSurah + ':' + j.endVerse,
      nameAr: j.nameAr,
      surahNameAr: j.surahNameAr,
    }));
  }

  async getJuzVerses(juzNumber: number): Promise<QuranVerse[]> {
    const juz = JUZ_INFO.find((j) => j.juzNumber === juzNumber);
    if (!juz) throw new Error(`Juz ${juzNumber} not found in local data`);

    const verses: QuranVerse[] = [];
    for (let s = juz.startSurah; s <= juz.endSurah; s++) {
      const sura = QURAN_SURAS.find((q) => q.number === s);
      if (!sura) continue;
      const startV = s === juz.startSurah ? juz.startVerse : 1;
      const endV = s === juz.endSurah ? juz.endVerse : sura.verses.length;
      for (let v = startV; v <= endV; v++) {
        const verseData = sura.verses.find((vv) => vv.number === v);
        if (verseData) {
          verses.push({
            id: verseData.number,
            verseNumber: verseData.number,
            verseKey: `${s}:${verseData.number}`,
            textUthmani: verseData.text,
            audioUrl: everyAyahVerseUrl(s, verseData.number),
            pageNumber: 0,
            juzNumber,
          });
        }
      }
    }
    return verses;
  }

  async getPageVerses(pageNumber: number): Promise<QuranVerse[]> {
    const { getPageLocation } = await import('../data/juzMapping');
    const location = getPageLocation(pageNumber);
    const sura = QURAN_SURAS.find((q) => q.number === location.surah);
    if (!sura) throw new Error(`Surah ${location.surah} not found in local data`);

    return sura.verses
      .filter((v) => v.number >= location.verse)
      .slice(0, 50)
      .map((vv) => ({
        id: vv.number,
        verseNumber: vv.number,
        verseKey: `${location.surah}:${vv.number}`,
        textUthmani: vv.text,
        audioUrl: everyAyahVerseUrl(location.surah, vv.number),
        pageNumber,
        juzNumber: 0,
      }));
  }
}

// 3. Main Replaceable Service Manager
export class QuranService {
  private provider: IQuranProvider;

  constructor(provider: IQuranProvider = new QuranComProvider()) {
    this.provider = provider;
  }

  setProvider(provider: IQuranProvider) {
    this.provider = provider;
  }

  async getChapters(): Promise<QuranChapter[]> {
    try {
      return await this.provider.getChapters();
    } catch (e) {
      console.warn('Switching to LocalQuranProvider fallback for chapters list');
      const fallback = new LocalQuranProvider();
      return await fallback.getChapters();
    }
  }

  async getChapterDetails(chapterId: number): Promise<QuranChapterDetail> {
    try {
      return await this.provider.getChapterDetails(chapterId);
    } catch (e) {
      console.warn(`Switching to LocalQuranProvider fallback for chapter ${chapterId} details`);
      const fallback = new LocalQuranProvider();
      return await fallback.getChapterDetails(chapterId);
    }
  }

  async getVerses(chapterId: number): Promise<QuranVerse[]> {
    try {
      return await this.provider.getVerses(chapterId);
    } catch (e) {
      console.warn(`Switching to LocalQuranProvider fallback for chapter ${chapterId} verses`);
      const fallback = new LocalQuranProvider();
      return await fallback.getVerses(chapterId);
    }
  }

  async getChapterAudio(chapterId: number, reciterId?: number): Promise<string> {
    try {
      return await this.provider.getChapterAudio(chapterId, reciterId);
    } catch (e) {
      console.warn(`Switching to LocalQuranProvider fallback for chapter audio ${chapterId}`);
      const fallback = new LocalQuranProvider();
      return await fallback.getChapterAudio(chapterId, reciterId);
    }
  }

  async searchQuran(query: string): Promise<QuranSearchResult[]> {
    try {
      return await this.provider.searchQuran(query);
    } catch (e) {
      console.warn(`Switching to LocalQuranProvider fallback for Quran search`);
      const fallback = new LocalQuranProvider();
      return await fallback.searchQuran(query);
    }
  }

  async getJuzs(): Promise<JuzItem[]> {
    try {
      return await this.provider.getJuzs();
    } catch (e) {
      console.warn('Switching to LocalQuranProvider fallback for juzs');
      const fallback = new LocalQuranProvider();
      return await fallback.getJuzs();
    }
  }

  async getJuzVerses(juzNumber: number): Promise<QuranVerse[]> {
    try {
      return await this.provider.getJuzVerses(juzNumber);
    } catch (e) {
      console.warn(`Switching to LocalQuranProvider fallback for juz ${juzNumber} verses`);
      const fallback = new LocalQuranProvider();
      return await fallback.getJuzVerses(juzNumber);
    }
  }

  async getPageVerses(pageNumber: number): Promise<QuranVerse[]> {
    try {
      return await this.provider.getPageVerses(pageNumber);
    } catch (e) {
      console.warn(`Switching to LocalQuranProvider fallback for page ${pageNumber} verses`);
      const fallback = new LocalQuranProvider();
      return await fallback.getPageVerses(pageNumber);
    }
  }
}

export const quranService = new QuranService();
