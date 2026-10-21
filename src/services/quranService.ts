import { QURAN_SURAS } from '../data/quran';
import { JUZ_INFO } from '../data/juzMapping';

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
  translationText?: string;
  audioUrl?: string;
  pageNumber?: number;
  juzNumber?: number;
}

export interface QuranChapterDetail extends QuranChapter {
  pages: number[];
}

export interface TafsirData {
  resourceId: number;
  text: string;
}

export interface QuranSearchResult {
  verseKey: string;
  textUthmani: string;
  translationText: string;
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
  getVerses(chapterId: number, translationId?: number): Promise<QuranVerse[]>;
  getTafsir(chapterId: number, verseNumber: number, tafsirId?: number): Promise<TafsirData>;
  getChapterAudio(chapterId: number, reciterId?: number): Promise<string>;
  searchQuran(query: string): Promise<QuranSearchResult[]>;
  getJuzs(): Promise<JuzItem[]>;
  getJuzVerses(juzNumber: number, translationId?: number): Promise<QuranVerse[]>;
  getPageVerses(pageNumber: number, translationId?: number): Promise<QuranVerse[]>;
}

// Simple In-Memory / LocalStorage Cache
class QuranCache {
  // v2: bumped to invalidate old cached verse text that had tatweel stripped
  // (was causing broken glyph shaping) — forces a fresh fetch after the fix.
  private static PREFIX = 'quran_cache_v2_';

  static get<T>(key: string): T | null {
    try {
      const cached = localStorage.getItem(this.PREFIX + key);
      if (cached) {
        const parsed = JSON.parse(cached);
        // Expire cache after 1 day (86400000ms) to ensure fresh data
        if (Date.now() - parsed.timestamp < 86400000) {
          return parsed.data as T;
        }
        localStorage.removeItem(this.PREFIX + key);
      }
    } catch (e) {
      console.warn('Cache read error:', e);
    }
    return null;
  }

  static set<T>(key: string, data: T): void {
    try {
      const payload = {
        timestamp: Date.now(),
        data
      };
      localStorage.setItem(this.PREFIX + key, JSON.stringify(payload));
    } catch (e) {
      console.warn('Cache write error:', e);
    }
  }
}

// 1. Quran.com API Implementation
export class QuranComProvider implements IQuranProvider {
  private baseUrl = 'https://api.quran.com/api/v4';

  async getChapters(): Promise<QuranChapter[]> {
    const cacheKey = 'chapters';
    const cached = QuranCache.get<QuranChapter[]>(cacheKey);
    if (cached) return cached;

    try {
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

      QuranCache.set(cacheKey, chapters);
      return chapters;
    } catch (err) {
      console.error('Quran.com API Error fetching chapters, falling back:', err);
      throw err;
    }
  }

  async getChapterDetails(chapterId: number): Promise<QuranChapterDetail> {
    const cacheKey = `chapter_detail_${chapterId}`;
    const cached = QuranCache.get<QuranChapterDetail>(cacheKey);
    if (cached) return cached;

    try {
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

      QuranCache.set(cacheKey, detail);
      return detail;
    } catch (err) {
      console.error(`Quran.com API Error fetching chapter ${chapterId} details, falling back:`, err);
      throw err;
    }
  }

  async getVerses(chapterId: number, translationId = 131): Promise<QuranVerse[]> {
    const cacheKey = `verses_${chapterId}_trans_${translationId}`;
    const cached = QuranCache.get<QuranVerse[]>(cacheKey);
    if (cached) return cached;

    try {
      // Fetch text_qpc_hafs and translations from Quran.com
      // Setting per_page to 300 to fetch all verses of any surah in a single request (longest is Al-Baqarah with 286 verses)
      const res = await fetch(
        `${this.baseUrl}/verses/by_chapter/${chapterId}?language=ar&words=false&translations=${translationId}&fields=text_qpc_hafs&per_page=300`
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
          translationText: v.translations?.[0]?.text || '',
          audioUrl: `https://everyayah.com/data/Alafasy_128kbps/${String(chapterId).padStart(3, '0')}${String(v.verse_number).padStart(3, '0')}.mp3`,
        };
      });

      QuranCache.set(cacheKey, verses);
      return verses;
    } catch (err) {
      console.error(`Quran.com API Error fetching verses for chapter ${chapterId}, falling back:`, err);
      throw err;
    }
  }

  async getTafsir(chapterId: number, verseNumber: number, tafsirId = 169): Promise<TafsirData> {
    // 169 is Tafsir Al-Saddi (Arabic) or Tafsir Ibn Kathir
    const cacheKey = `tafsir_${chapterId}_${verseNumber}_${tafsirId}`;
    const cached = QuranCache.get<TafsirData>(cacheKey);
    if (cached) return cached;

    try {
      const res = await fetch(`${this.baseUrl}/tafsirs/${tafsirId}/by_ayah/${chapterId}:${verseNumber}`);
      if (!res.ok) throw new Error('Failed to fetch tafsir');
      const data = await res.json();

      const tafsir: TafsirData = {
        resourceId: tafsirId,
        text: data.tafsir?.text || 'التفسير غير متوفر حالياً.',
      };

      QuranCache.set(cacheKey, tafsir);
      return tafsir;
    } catch (err) {
      console.error(`Quran.com API Error fetching tafsir for ${chapterId}:${verseNumber}:`, err);
      throw err;
    }
  }

  async getChapterAudio(chapterId: number, reciterId = 7): Promise<string> {
    const cacheKey = `audio_chapter_${chapterId}_reciter_${reciterId}`;
    const cached = QuranCache.get<string>(cacheKey);
    if (cached) return cached;

    try {
      const res = await fetch(`${this.baseUrl}/chapter_recitations/${reciterId}/${chapterId}`);
      if (!res.ok) throw new Error('Failed to fetch chapter audio');
      const data = await res.json();
      const audioUrl = data.audio_file?.audio_url || '';

      if (audioUrl) QuranCache.set(cacheKey, audioUrl);
      return audioUrl;
    } catch (err) {
      console.error(`Quran.com API Error fetching audio for chapter ${chapterId}, falling back:`, err);
      throw err;
    }
  }

  async searchQuran(query: string): Promise<QuranSearchResult[]> {
    const cacheKey = `search_${encodeURIComponent(query)}`;
    const cached = QuranCache.get<QuranSearchResult[]>(cacheKey);
    if (cached) return cached;

    try {
      const res = await fetch(`${this.baseUrl}/search?query=${encodeURIComponent(query)}&size=15&language=ar`);
      if (!res.ok) throw new Error('Failed to search Quran');
      const data = await res.json();
      
      const results: QuranSearchResult[] = (data.search?.results || []).map((r: any) => ({
        verseKey: r.verse_key,
        textUthmani: r.text || '',
        translationText: r.translations?.[0]?.text || '',
      }));

      QuranCache.set(cacheKey, results);
      return results;
    } catch (err) {
      console.error('Quran.com API Error searching Quran:', err);
      throw err;
    }
  }

  async getJuzs(): Promise<JuzItem[]> {
    const cacheKey = 'juzs';
    const cached = QuranCache.get<JuzItem[]>(cacheKey);
    if (cached) return cached;

    try {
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

      QuranCache.set(cacheKey, juzs);
      return juzs;
    } catch (err) {
      console.error('Quran.com API Error fetching juzs:', err);
      throw err;
    }
  }

  async getJuzVerses(juzNumber: number, translationId = 131): Promise<QuranVerse[]> {
    const cacheKey = `juz_${juzNumber}_verses_trans_${translationId}`;
    const cached = QuranCache.get<QuranVerse[]>(cacheKey);
    if (cached) return cached;

    try {
      const res = await fetch(
        `${this.baseUrl}/verses/by_juz/${juzNumber}?language=ar&words=false&translations=${translationId}&fields=text_qpc_hafs&per_page=600`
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
          translationText: v.translations?.[0]?.text || '',
          audioUrl: `https://everyayah.com/data/Alafasy_128kbps/${v.verse_key.split(':')[0].padStart(3, '0')}${v.verse_key.split(':')[1].padStart(3, '0')}.mp3`,
          pageNumber: v.page_number,
          juzNumber: v.juz_number,
        };
      });

      QuranCache.set(cacheKey, verses);
      return verses;
    } catch (err) {
      console.error(`Quran.com API Error fetching juz ${juzNumber} verses:`, err);
      throw err;
    }
  }

  async getPageVerses(pageNumber: number, translationId = 131): Promise<QuranVerse[]> {
    const cacheKey = `page_${pageNumber}_verses_trans_${translationId}`;
    const cached = QuranCache.get<QuranVerse[]>(cacheKey);
    if (cached) return cached;

    try {
      const res = await fetch(
        `${this.baseUrl}/verses/by_page/${pageNumber}?language=ar&words=false&translations=${translationId}&fields=text_qpc_hafs&per_page=100`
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
          translationText: v.translations?.[0]?.text || '',
          audioUrl: `https://everyayah.com/data/Alafasy_128kbps/${v.verse_key.split(':')[0].padStart(3, '0')}${v.verse_key.split(':')[1].padStart(3, '0')}.mp3`,
          pageNumber: v.page_number,
          juzNumber: v.juz_number,
        };
      });

      QuranCache.set(cacheKey, verses);
      return verses;
    } catch (err) {
      console.error(`Quran.com API Error fetching page ${pageNumber} verses:`, err);
      throw err;
    }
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
      translationText: 'Translation offline placeholder.',
      audioUrl: `https://everyayah.com/data/Alafasy_128kbps/${String(chapterId).padStart(3, '0')}${String(v.number).padStart(3, '0')}.mp3`,
    }));
  }

  async getTafsir(chapterId: number, verseNumber: number): Promise<TafsirData> {
    return {
      resourceId: 169,
      text: 'التفسير غير متوفر في وضع عدم الاتصال بالشبكة (Offline).',
    };
  }

  async getChapterAudio(chapterId: number, reciterId?: number): Promise<string> {
    return `https://everyayah.com/data/Alafasy_128kbps/${String(chapterId).padStart(3, '0')}001.mp3`;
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
            translationText: `Sura ${s.englishName}, Verse ${v.number}`,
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
            translationText: '',
            audioUrl: `https://everyayah.com/data/Alafasy_128kbps/${String(s).padStart(3, '0')}${String(verseData.number).padStart(3, '0')}.mp3`,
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
        translationText: '',
        audioUrl: `https://everyayah.com/data/Alafasy_128kbps/${String(location.surah).padStart(3, '0')}${String(vv.number).padStart(3, '0')}.mp3`,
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

  async getVerses(chapterId: number, translationId?: number): Promise<QuranVerse[]> {
    try {
      return await this.provider.getVerses(chapterId, translationId);
    } catch (e) {
      console.warn(`Switching to LocalQuranProvider fallback for chapter ${chapterId} verses`);
      const fallback = new LocalQuranProvider();
      return await fallback.getVerses(chapterId);
    }
  }

  async getTafsir(chapterId: number, verseNumber: number, tafsirId?: number): Promise<TafsirData> {
    try {
      return await this.provider.getTafsir(chapterId, verseNumber, tafsirId);
    } catch (e) {
      console.warn(`Switching to LocalQuranProvider fallback for tafsir ${chapterId}:${verseNumber}`);
      const fallback = new LocalQuranProvider();
      return await fallback.getTafsir(chapterId, verseNumber);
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

  async getJuzVerses(juzNumber: number, translationId?: number): Promise<QuranVerse[]> {
    try {
      return await this.provider.getJuzVerses(juzNumber, translationId);
    } catch (e) {
      console.warn(`Switching to LocalQuranProvider fallback for juz ${juzNumber} verses`);
      const fallback = new LocalQuranProvider();
      return await fallback.getJuzVerses(juzNumber);
    }
  }

  async getPageVerses(pageNumber: number, translationId?: number): Promise<QuranVerse[]> {
    try {
      return await this.provider.getPageVerses(pageNumber, translationId);
    } catch (e) {
      console.warn(`Switching to LocalQuranProvider fallback for page ${pageNumber} verses`);
      const fallback = new LocalQuranProvider();
      return await fallback.getPageVerses(pageNumber);
    }
  }
}

export const quranService = new QuranService();
