import type { Khatma } from './services/khatma';

export type DhikrCategory =
  | 'morning'
  | 'evening'
  | 'sleep'
  | 'prayer_after'
  | 'entering_home'
  | 'leaving_home'
  | 'eating'
  | 'yawning'
  | 'toilet'
  | 'sickness'
  | 'fear'
  | 'sadness'
  | 'istikhara'
  | 'travel'
  | 'witr'
  | 'tasbih';

export interface Dhikr {
  id: string;
  text: string;
  translation?: string;
  reference: string;
  benefit?: string;
  count: number;
  category: DhikrCategory;
  source:
    | { kind: 'hadith'; hadithId: string; /** quoted word for word */ verbatim: boolean }
    /** An item of the book Hisn al-Muslim. */
    | { kind: 'hisn'; item: number; chapter: string };
}

export interface Category {
  id: DhikrCategory;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  icon: string;
  badge?: string;
  color: string;
}

export interface PrayerTime {
  id: 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
  nameAr: string;
  nameEn: string;
  time: string; // HH:MM
}

/**
 * Stable key for a prayer-time calculation method.
 *
 * The key is what gets persisted in settings; the angles behind it
 * are an implementation detail owned by prayerTimesService.
 */
export type PrayerMethodKey =
  | 'libya'
  | 'makkah'
  | 'egypt'
  | 'gulf'
  | 'mwl'
  | 'uoif'
  | 'isna'
  | 'karachi';

export interface PrayerLocation {
  latitude: number;
  longitude: number;
  cityName?: string;
  /** IANA timezone of the phone when the location was found. */
  timezone?: string;
}

/** A label the source publishes in both interface languages. */
export interface LocalizedText {
  ar: string;
  en: string;
}

/**
 * Where a published text comes from. Every translation, tafsir and hadith
 * carries one, and <SourcedContent> refuses to render a text without it.
 */
export interface Attribution {
  /** "QuranEnc.com" or "HadeethEnc.com" */
  sourceName: string;
  /** Page of this very text on the source's site. */
  sourceUrl: string;
  /** Publisher credit, word for word as on the source's page. */
  publisher?: LocalizedText;
  /** Name of the translation or tafsir as published. */
  translationName?: LocalizedText;
  version?: string;
  /** ISO date the copy in use was downloaded. */
  fetchedAt: string;
}

export type QuranTextKind = 'translation' | 'tafsir';

/** A Quran translation or tafsir the user can choose. */
export interface QuranTextInfo {
  key: string;
  kind: QuranTextKind;
  language: string;
  direction: 'rtl' | 'ltr';
  name: LocalizedText;
  publisher: LocalizedText;
  /** Version in use: the bundled one, or a newer one downloaded since. */
  version: string;
}

/** The published text of one verse. */
export interface QuranTextEntry {
  text: string;
  footnotes?: string;
  language: string;
  direction: 'rtl' | 'ltr';
  attribution: Attribution;
}

export type HadithLanguage = 'ar' | 'en';

/** One language of a hadith, every field exactly as published. */
export interface HadithText {
  title: string;
  hadeeth: string;
  explanation: string;
  hints: string[];
  grade: string;
  /** Who reported it (takhrij), e.g. "متفق عليه". */
  takhrij: string;
}

export interface Hadith {
  /** HadeethEnc id. */
  id: string;
  /** Text in the interface language. */
  text: HadithText;
  language: HadithLanguage;
  /** Arabic original. Same object as `text` in the Arabic interface. */
  original: HadithText;
  /** Published in Arabic only. */
  words: { word: string; meaning: string }[];
  /** Published in Arabic only. */
  reference: string;
  categories: string[];
  attribution: Attribution;
}

export interface AdhanSettings {
  type: 'takbeer' | 'full_adhan' | 'call';
  soundOption: string;
  volume: number;
  /** At Fajr, the chosen muezzin instead of the adhan of Fajr. */
  sameAtFajr?: boolean;
}

export interface QuranBookmark {
  surahNumber: number;
  verseNumber: number;
  /** Short snippet of the verse so the list needs no network. */
  text: string;
  createdAt: number;
}

/** The adhkar with a reminder of their own. */
export type ReminderCategory = 'morning' | 'evening' | 'sleep';

export interface UserSettings {
  theme: 'light' | 'dark';
  fontFamily: 'ibmPlexSans' | 'tajawal';
  fontSize: 'small' | 'medium' | 'large';
  language: 'ar' | 'en';
  prayerNotifications: boolean;
  prayerLocation?: PrayerLocation;
  prayerMethod?: PrayerMethodKey;
  prayerNotificationPrefs?: Record<PrayerTime['id'], boolean>;
  /** Android app only: a hadith every Friday morning. */
  fridayReminder: boolean;
  /** Android app only: a reminder before each prayer in Ramadan. */
  ramadanReminders: boolean;
  /** Days the local sighting starts Ramadan after (+) or before (-) Umm al-Qura. */
  ramadanShift: -1 | 0 | 1;
  eidReminders: boolean;
  /** The same for the months of the two Eids, which are sighted apart. */
  eidShift: -1 | 0 | 1;
  /** Android app only: daily reminders at 'HH:MM' on the phone's clock. */
  adhkarReminders: Record<ReminderCategory, { on: boolean; time: string }>;
  favorites: string[]; // List of Dhikr IDs
  favoriteHadiths: string[]; // List of HadeethEnc ids
  quranProgress: {
    surahNumber: number;
    verseNumber: number;
    progressPercentage: number;
  } | null;
  khatma?: Khatma | null;
  /** Android app only: a daily reminder of its portion at 'HH:MM'. */
  khatmaReminder: { on: boolean; time: string };
  quranViewMode: 'surah' | 'juz' | 'page';
  quranTheme?: 'white' | 'cream';
  quranFontPercent?: number;
  quranReadingMode?: 'verse' | 'continuous';
  quranShowTranslation?: boolean;
  /** QuranEnc keys, see src/data/content-manifest.json */
  quranTranslation?: string;
  quranTafsir?: string;
  /** Id in services/quranAudio.ts */
  quranReciter?: string;
  quranBookmarks?: QuranBookmark[];
  adhkarStreak: {
    count: number;
    lastCompletedDate: string; // YYYY-MM-DD
  };
  /** Day that adhkarCompletedToday is about, see services/adhkarDay.ts */
  adhkarDay?: string;
  adhkarCompletedToday: {
    [key: string]: boolean | undefined;
  };
  adhanSettings?: AdhanSettings;
}
