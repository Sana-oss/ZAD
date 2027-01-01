import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserSettings, Dhikr, DhikrCategory } from '../types';
import { DEFAULT_TAFSIR, DEFAULT_TRANSLATION } from '../services/content/QuranEncProvider';
import { DAILY_ADHKAR, adhkarDay, extendStreak, loadDhikrCounts, saveDhikrCounts } from '../services/adhkarDay';
import { RECITERS } from '../services/quranAudio';
import { DEFAULT_METHOD, migrateStoredMethod } from '../services/prayerTimesService';

interface AppContextType {
  activeTab: 'home' | 'adhkar' | 'quran' | 'prayer' | 'settings' | 'hadith' | 'sources';
  setActiveTab: (tab: 'home' | 'adhkar' | 'quran' | 'prayer' | 'settings' | 'hadith' | 'sources') => void;
  /** Hadith of a tapped reminder, shown at the top of the hadith tab. */
  openHadithId: string | null;
  setOpenHadithId: (id: string | null) => void;
  activeCategory: DhikrCategory | null;
  setActiveCategory: (cat: DhikrCategory | null) => void;
  settings: UserSettings;
  updateSettings: (newSettings: Partial<UserSettings>) => void;
  toggleFavorite: (id: string) => void;
  isFavorite: (id: string) => boolean;
  toggleFavoriteHadith: (id: string) => void;
  isFavoriteHadith: (id: string) => boolean;
  quranSearchQuery: string;
  setQuranSearchQuery: (query: string) => void;
  quranContinueTarget: { surahNumber: number; verseNumber: number } | null;
  setQuranContinueTarget: (target: { surahNumber: number; verseNumber: number } | null) => void;
  /** A page of the mushaf to open, when reading the portion of a khatma. */
  quranPageTarget: number | null;
  setQuranPageTarget: (page: number | null) => void;
  adhkarSearchQuery: string;
  setAdhkarSearchQuery: (query: string) => void;
  dhikrCounts: Record<string, number>;
  setDhikrCounts: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  incrementDhikrCount: (id: string, max: number) => void;
  resetCategoryProgress: (cat: string) => void;
  markCategoryCompleted: (categoryId: string) => void;
  playingAudio: { id: string; text: string; title: string; category: string; audioUrl?: string; isQuran?: boolean } | null;
  setPlayingAudio: (audio: { id: string; text: string; title: string; category: string; audioUrl?: string; isQuran?: boolean } | null) => void;
  audioPlaying: boolean;
  setAudioPlaying: (playing: boolean) => void;
  audioQueue: { id: string; text: string; title: string; category: string; audioUrl?: string; isQuran?: boolean }[] | null;
  setAudioQueue: (queue: { id: string; text: string; title: string; category: string; audioUrl?: string; isQuran?: boolean }[] | null) => void;
  audioQueueIndex: number;
  setAudioQueueIndex: (idx: number) => void;
  playbackSpeed: number;
  setPlaybackSpeed: (speed: number) => void;
  /** Id of a reciter in services/quranAudio.ts */
  reciter: string;
  setReciter: (reciter: string) => void;
}

/**
 * Defaults come from prayerTimesService so the calculation method lives in one
 * place; `migrateStoredMethod` normalizes settings saved by older versions.
 */
const DEFAULT_SETTINGS: UserSettings = {
  theme: 'light',
  fontFamily: 'ibmPlexSans',
  fontSize: 'medium',
  language: 'ar',
  prayerNotifications: true,
  prayerMethod: DEFAULT_METHOD,
  prayerNotificationPrefs: {
    fajr: true,
    sunrise: false,
    dhuhr: true,
    asr: true,
    maghrib: true,
    isha: true,
  },
  fridayReminder: true,
  ramadanReminders: true,
  ramadanShift: 0,
  eidReminders: true,
  eidShift: 0,
  adhkarReminders: {
    morning: { on: true, time: '07:00' },
    evening: { on: true, time: '17:00' },
    sleep: { on: true, time: '22:00' },
  },
  favorites: [],
  favoriteHadiths: [],
  quranTranslation: DEFAULT_TRANSLATION,
  quranTafsir: DEFAULT_TAFSIR,
  quranProgress: null,
  khatmaReminder: { on: true, time: '20:00' },
  quranViewMode: 'surah',
  adhkarStreak: {
    count: 0,
    lastCompletedDate: '',
  },
  adhkarCompletedToday: {},
  adhanSettings: {
    type: 'full_adhan',
    soundOption: 'makkah',
    volume: 80,
  },
};

/**
 * Hadith favourites saved before the move to HadeethEnc use ids of the old data
 * set, which match nothing now. They are set aside, not deleted.
 */
const LEGACY_HADITH_FAVORITES_KEY = 'zad_legacy_favorite_hadiths';
const migrateFavoriteHadiths = (ids: string[] = []): string[] => {
  const legacy = ids.filter((id) => !/^\d+$/.test(id));
  if (legacy.length > 0) localStorage.setItem(LEGACY_HADITH_FAVORITES_KEY, JSON.stringify(legacy));
  return ids.filter((id) => /^\d+$/.test(id));
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeTab, setActiveTab] = useState<'home' | 'adhkar' | 'quran' | 'prayer' | 'settings' | 'hadith' | 'sources'>('home');
  const [openHadithId, setOpenHadithId] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<DhikrCategory | null>(null);
  const [quranSearchQuery, setQuranSearchQuery] = useState('');
  const [quranContinueTarget, setQuranContinueTarget] = useState<{ surahNumber: number; verseNumber: number } | null>(null);
  const [quranPageTarget, setQuranPageTarget] = useState<number | null>(null);
  const [adhkarSearchQuery, setAdhkarSearchQuery] = useState('');
  const [day, setDay] = useState(() => adhkarDay());
  const [dhikrCounts, setDhikrCounts] = useState<Record<string, number>>(() => loadDhikrCounts(day));
  const [playingAudio, setPlayingAudio] = useState<{ id: string; text: string; title: string; category: string; audioUrl?: string; isQuran?: boolean } | null>(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioQueue, setAudioQueue] = useState<{ id: string; text: string; title: string; category: string; audioUrl?: string; isQuran?: boolean }[] | null>(null);
  const [audioQueueIndex, setAudioQueueIndex] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);

  // Load settings from LocalStorage
  const [settings, setSettings] = useState<UserSettings>(() => {
    try {
      const stored = localStorage.getItem('zad_settings');
      if (stored) {
        const parsed = JSON.parse(stored);
        const migrated: Partial<UserSettings> = {
          ...parsed,
          favoriteHadiths: migrateFavoriteHadiths(parsed.favoriteHadiths),
        };
        if (parsed.prayerMethod !== undefined) {
          const method = migrateStoredMethod(parsed.prayerMethod);
          if (method) migrated.prayerMethod = method;
        }
        return { ...DEFAULT_SETTINGS, ...migrated };
      }
    } catch (e) {
      console.error('Failed to parse settings', e);
    }
    return DEFAULT_SETTINGS;
  });

  // Sync settings to LocalStorage
  useEffect(() => {
    localStorage.setItem('zad_settings', JSON.stringify(settings));
    
    // Apply theme
    const root = window.document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    // Android shell: keep status/navigation bar icon colours readable.
    window.ZadSystemBars?.setDark(settings.theme === 'dark');

    // Every size in the app is relative to this one. The Mushaf has its own.
    root.style.fontSize = { small: '93.75%', medium: '', large: '112.5%' }[settings.fontSize] ?? '';

    // Apply font-family
    if (settings.fontFamily === 'tajawal') {
      root.style.setProperty('--font-family-arabic', '"Tajawal", sans-serif');
    } else {
      root.style.setProperty('--font-family-arabic', '"IBM Plex Sans Arabic", sans-serif');
    }
  }, [settings]);

  const updateSettings = (newSettings: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
  };

  const reciter = settings.quranReciter ?? RECITERS[0].id;
  const setReciter = (quranReciter: string) => updateSettings({ quranReciter });

  const toggleFavorite = (id: string) => {
    setSettings((prev) => {
      const favorites = prev.favorites.includes(id)
        ? prev.favorites.filter((favId) => favId !== id)
        : [...prev.favorites, id];
      return { ...prev, favorites };
    });
  };

  const isFavorite = (id: string) => settings.favorites.includes(id);

  const toggleFavoriteHadith = (id: string) => {
    setSettings((prev) => {
      const favoriteHadiths = prev.favoriteHadiths.includes(id)
        ? prev.favoriteHadiths.filter((favId) => favId !== id)
        : [...prev.favoriteHadiths, id];
      return { ...prev, favoriteHadiths };
    });
  };

  const isFavoriteHadith = (id: string) => settings.favoriteHadiths.includes(id);

  const incrementDhikrCount = (id: string, max: number) => {
    setDhikrCounts((prev) => {
      const current = prev[id] || 0;
      if (current >= max) return prev; // already done
      return { ...prev, [id]: current + 1 };
    });
  };

  const resetCategoryProgress = (category: string) => {
    setDhikrCounts((prev) => {
      const copy = { ...prev };
      Object.keys(copy).forEach((key) => {
        if (key.startsWith(category + '_') || key.startsWith(category[0])) {
          // This is a simple cleanup for specific categories
          delete copy[key];
        }
      });
      return copy;
    });
  };

  const markCategoryCompleted = (categoryId: string) => {
    updateSettings({
      adhkarCompletedToday: {
        ...settings.adhkarCompletedToday,
        [categoryId]: true,
      },
    });
  };

  // The day can turn while the app is open, or asleep in the background.
  useEffect(() => {
    const check = () => setDay(adhkarDay());
    const timer = setInterval(check, 60000);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);

  useEffect(() => {
    if (settings.adhkarDay === day) return;
    setDhikrCounts(loadDhikrCounts(day));
    updateSettings({ adhkarCompletedToday: {}, adhkarDay: day });
  }, [day, settings.adhkarDay]);

  useEffect(() => {
    if (settings.adhkarDay === day) saveDhikrCounts(day, dhikrCounts);
  }, [dhikrCounts]); // eslint-disable-line react-hooks/exhaustive-deps

  // Extend the streak once all the daily adhkar are done.
  useEffect(() => {
    if (settings.adhkarDay !== day || !DAILY_ADHKAR.every((id) => settings.adhkarCompletedToday[id])) return;
    const adhkarStreak = extendStreak(settings.adhkarStreak, day);
    if (adhkarStreak !== settings.adhkarStreak) updateSettings({ adhkarStreak });
  }, [settings.adhkarCompletedToday]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <AppContext.Provider
      value={{
        activeTab,
        setActiveTab,
        openHadithId,
        setOpenHadithId,
        activeCategory,
        setActiveCategory,
        settings,
        updateSettings,
        toggleFavorite,
        isFavorite,
        toggleFavoriteHadith,
        isFavoriteHadith,
        quranSearchQuery,
        setQuranSearchQuery,
        quranContinueTarget,
        setQuranContinueTarget,
        quranPageTarget,
        setQuranPageTarget,
        adhkarSearchQuery,
        setAdhkarSearchQuery,
        dhikrCounts,
        setDhikrCounts,
        incrementDhikrCount,
        resetCategoryProgress,
        markCategoryCompleted,
        playingAudio,
        setPlayingAudio,
        audioPlaying,
        setAudioPlaying,
        audioQueue,
        setAudioQueue,
        audioQueueIndex,
        setAudioQueueIndex,
        playbackSpeed,
        setPlaybackSpeed,
        reciter,
        setReciter,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
