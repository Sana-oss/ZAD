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
 * The key is what gets persisted in settings; the underlying Aladhan numeric
 * method id is an implementation detail owned by prayerTimesService.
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
}

export interface QuranSurah {
  number: number;
  name: string;
  englishName: string;
  revelationType: 'Meccan' | 'Medinan' | 'مكية' | 'مدنية';
  verses: {
    number: number;
    text: string;
  }[];
}

export type HadithGrade = 'Sahih' | 'Hasan' | 'Daif' | 'Unknown';

export interface NarratorProfile {
  fullName: string;
  totalNarrations: number;
  deathYear: string;
}

export interface BookMetadata {
  author: string;
  totalCount: number;
  authenticityNotes: string;
}

export interface HadithCommentary {
  complexTerms: Record<string, string>;
  keyLessons: string[];
  practicalApplications: string[];
}

export interface Hadith {
  id: string;
  textAr: string;
  textEn: string;
  narrator: string;
  book: string;
  grade: HadithGrade;
  reference: string;
  tags: string[];
  narratorProfile?: NarratorProfile;
  bookMetadata?: BookMetadata;
  commentary?: HadithCommentary;
}

export interface AdhanSettings {
  type: 'takbeer' | 'full_adhan' | 'call';
  soundOption: string;
  volume: number;
}

export interface QuranBookmark {
  surahNumber: number;
  verseNumber: number;
  /** Short snippet of the verse so the list needs no network. */
  text: string;
  createdAt: number;
}

export interface UserSettings {
  theme: 'light' | 'dark';
  fontFamily: 'ibmPlexSans' | 'tajawal';
  fontSize: 'small' | 'medium' | 'large';
  language: 'ar' | 'en';
  prayerNotifications: boolean;
  prayerLocation?: PrayerLocation;
  prayerMethod?: PrayerMethodKey;
  prayerNotificationPrefs?: Record<PrayerTime['id'], boolean>;
  adhkarNotifications: boolean;
  generalNotifications: boolean;
  favorites: string[]; // List of Dhikr IDs
  favoriteHadiths: string[]; // List of Hadith IDs
  quranProgress: {
    surahNumber: number;
    verseNumber: number;
    progressPercentage: number;
  } | null;
  quranViewMode: 'surah' | 'juz' | 'page';
  quranTheme?: 'white' | 'cream';
  quranFontPercent?: number;
  quranReadingMode?: 'verse' | 'continuous';
  quranShowTranslation?: boolean;
  quranBookmarks?: QuranBookmark[];
  adhkarStreak: {
    count: number;
    lastCompletedDate: string; // YYYY-MM-DD
  };
  adhkarCompletedToday: {
    [key: string]: boolean | undefined;
  };
  adhanSettings?: AdhanSettings;
}
