import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../context/AppContext';
import { 
  Search, 
  BookMarked, 
  ZoomIn, 
  ZoomOut, 
  BookOpen, 
  Volume2, 
  BookText, 
  Globe, 
  ChevronRight,
  AlignJustify,
  ArrowUp,
  List,
  ChevronLeft,
  ChevronDown,
  Bookmark,
  MapPin,
  SlidersHorizontal,
  X,
  Play
} from 'lucide-react';
import { quranService, QuranChapter, QuranVerse, QuranSearchResult, JuzItem } from '../services/quranService';
import { quranEncProvider } from '../services/content/QuranEncProvider';
import { useQuranText } from '../hooks/useQuranText';
import { QuranText } from './content/QuranText';
import { versesLabelAr } from '../utils/arabicPlural';
import { JUZ_INFO, TOTAL_PAGES } from '../data/juzMapping';
import { adhkarDay } from '../services/adhkarDay';
import { portion } from '../services/khatma';
import { PortionBar } from './khatma/PortionBar';

const VerseMarker: React.FC<{ number: number }> = ({ number }) => {
  return (
    <span className="inline-flex items-center justify-center relative mx-2 select-none align-middle" style={{ top: '-1px' }} id={`verse-marker-${number}`}>
      <svg className="w-6 h-6 text-amber-600/60 fill-none stroke-current" viewBox="0 0 24 24">
        {/* Rotated square */}
        <rect x="6" y="6" width="12" height="12" rx="1.5" strokeWidth="1" transform="rotate(45 12 12)" />
        {/* Standing square */}
        <rect x="6" y="6" width="12" height="12" rx="1.5" strokeWidth="1" />
        {/* Inner thin circle */}
        <circle cx="12" cy="12" r="4.5" strokeWidth="0.7" className="stroke-amber-600/35" />
      </svg>
      {/* Number centered */}
      <span className="absolute inset-0 flex items-center justify-center font-sans text-[7.5px] font-bold text-current">
        {number}
      </span>
    </span>
  );
};

const BISMILLAH = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';

/** Name and bismillah of a surah that begins on the page; nothing before other verses. */
const SurahOpening: React.FC<{ verse: QuranVerse; chapters: QuranChapter[]; color: string }> = ({ verse, chapters, color }) => {
  if (verse.verseNumber !== 1) return null;
  const surah = parseInt(verse.verseKey, 10);
  return (
    <span className="block select-none pb-4 pt-6 text-center" data-surah-opening={surah}>
      <span className="arabic-text block text-xl font-bold text-primary">سورة {chapters.find((c) => c.id === surah)?.nameArabic}</span>
      {surah !== 1 && surah !== 9 && (
        <span className="quran-text mt-3 block text-2xl sm:text-3xl" style={{ color, textAlign: 'center' }}>
          {BISMILLAH}
        </span>
      )}
    </span>
  );
};

/** Search results shown at first, and added by "show more". */
const RESULTS_STEP = 50;

export const QuranSection: React.FC = () => {
  const { 
    settings, 
    updateSettings, 
    quranSearchQuery, 
    setQuranSearchQuery,
    setPlayingAudio,
    audioPlaying,
    setAudioPlaying,
    playingAudio,
    audioQueue,
    setAudioQueue,
    audioQueueIndex,
    setAudioQueueIndex,
    quranContinueTarget,
    setQuranContinueTarget,
    quranPageTarget,
    setQuranPageTarget
  } = useApp();

  const [chapters, setChapters] = useState<QuranChapter[]>([]);
  const [selectedSurahNum, setSelectedSurahNum] = useState<number>(settings.quranProgress?.surahNumber ?? 1);
  const [verses, setVerses] = useState<QuranVerse[]>([]);
  
  const [loadingChapters, setLoadingChapters] = useState(true);
  const [loadingVerses, setLoadingVerses] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Juz/Page view mode state
  const savedViewMode = settings.quranViewMode;
  const [viewMode, setViewMode] = useState<'surah' | 'juz' | 'page'>(
    quranPageTarget
      ? 'page'
      : savedViewMode === 'surah' || savedViewMode === 'juz' || savedViewMode === 'page'
        ? savedViewMode
        : 'surah'
  );
  const [selectedJuzNum, setSelectedJuzNum] = useState<number>(1);
  const [selectedPageNum, setSelectedPageNum] = useState<number>(quranPageTarget ?? 1);
  const [pageInput, setPageInput] = useState<string>('');
  const [juzsList, setJuzsList] = useState<JuzItem[]>([]);
  const [loadingJuzs, setLoadingJuzs] = useState(false);

  // Hover, active and copied state for individual verses (for continuous flow and popup actions)
  const [hoveredVerse, setHoveredVerse] = useState<string | null>(null);
  const [activeVerse, setActiveVerse] = useState<string | null>(null);
  const [copiedVerseNumber, setCopiedVerseNumber] = useState<number | null>(null);

  // Quran.com Display Settings
  const [showTranslation, setShowTranslation] = useState<boolean>(settings.quranShowTranslation ?? false);
  const [readingMode, setReadingMode] = useState<'verse' | 'continuous'>(
    settings.quranReadingMode === 'verse' ? 'verse' : 'continuous',
  );
  const [quranTheme, setQuranTheme] = useState<'white' | 'cream'>(
    (settings.quranTheme as 'white' | 'cream') || 'white'
  );
  const [fontSizePercent, setFontSizePercent] = useState<number>(() => {
    const saved = settings.quranFontPercent;
    return typeof saved === 'number' && saved >= 80 && saved <= 180 ? saved : 100;
  });
  const [showSettingsSheet, setShowSettingsSheet] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<'index' | 'verses' | 'bookmarks'>('index');
  const [verseResults, setVerseResults] = useState<QuranSearchResult[]>([]);
  const [searchingVerses, setSearchingVerses] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const [gotoVerseInput, setGotoVerseInput] = useState('');
  // On phones the index is a drawer: picking an entry should reveal the text.
  const closeSidebarOnMobile = () => {
    if (window.innerWidth < 1024) setShowSidebar(false);
  };

  // Jump to a verse: "Continue reading" already switches to the surah and
  // scrolls to the verse once it has loaded.
  const goToVerse = (surahNumber: number, verseNumber: number) => {
    setQuranContinueTarget({ surahNumber, verseNumber });
    closeSidebarOnMobile();
  };

  // Bookmarks (any number of verses, kept in settings).
  const bookmarks = settings.quranBookmarks ?? [];
  const verseSurahOf = (v: QuranVerse) => parseInt(v.verseKey.split(':')[0], 10) || selectedSurahNum;
  const isBookmarked = (v: QuranVerse) =>
    bookmarks.some((b) => b.surahNumber === verseSurahOf(v) && b.verseNumber === v.verseNumber);
  const toggleBookmark = (v: QuranVerse) => {
    const surahNumber = verseSurahOf(v);
    if (isBookmarked(v)) {
      updateSettings({
        quranBookmarks: bookmarks.filter((b) => !(b.surahNumber === surahNumber && b.verseNumber === v.verseNumber)),
      });
    } else {
      updateSettings({
        quranBookmarks: [
          { surahNumber, verseNumber: v.verseNumber, text: v.textUthmani.slice(0, 90), createdAt: Date.now() },
          ...bookmarks,
        ],
      });
    }
  };
  const removeBookmark = (b: { surahNumber: number; verseNumber: number }) =>
    updateSettings({
      quranBookmarks: bookmarks.filter((x) => !(x.surahNumber === b.surahNumber && x.verseNumber === b.verseNumber)),
    });

  // "2:255" in the search box jumps straight to that verse.
  const toLatinDigits = (str: string) => str.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  const verseRef = (() => {
    const m = toLatinDigits(quranSearchQuery).match(/^\s*(\d{1,3})\s*[:\-/،]\s*(\d{1,3})\s*$/);
    if (!m) return null;
    const surah = Number(m[1]);
    const verse = Number(m[2]);
    const ch = chapters.find((x) => x.id === surah);
    return ch && verse >= 1 && verse <= ch.versesCount ? { surah, verse, name: ch.nameArabic } : null;
  })();

  const [shownResults, setShownResults] = useState(RESULTS_STEP);
  // Full-text verse search (debounced), only while that tab is open.
  useEffect(() => {
    const q = quranSearchQuery.trim();
    if (sidebarTab !== 'verses' || q.length < 2 || /^[\d٠-٩\s:\-/،]+$/.test(q)) {
      setVerseResults([]);
      setSearchingVerses(false);
      setSearchFailed(false);
      return;
    }
    let cancelled = false;
    setSearchingVerses(true);
    setSearchFailed(false);
    const timer = window.setTimeout(async () => {
      try {
        const r = await quranService.searchQuran(q);
        if (!cancelled) {
          setVerseResults(r);
          setShownResults(RESULTS_STEP);
        }
      } catch {
        if (!cancelled) {
          setVerseResults([]);
          setSearchFailed(true);
        }
      } finally {
        if (!cancelled) setSearchingVerses(false);
      }
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [quranSearchQuery, sidebarTab]);
  // Height of the app's sticky header, so the reading bar can stick beneath it.
  const [headerH, setHeaderH] = useState(0);
  useEffect(() => {
    const header = document.getElementById('desktop-header');
    const measure = () => setHeaderH(header?.offsetHeight ?? 0);
    measure();
    window.addEventListener('resize', measure);
    // The status-bar inset is injected after first render and changes the height.
    const ro = header && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (header && ro) ro.observe(header);
    return () => {
      window.removeEventListener('resize', measure);
      ro?.disconnect();
    };
  }, []);
  // Remember the reading preferences between sessions.
  useEffect(() => {
    updateSettings({
      quranFontPercent: fontSizePercent,
      quranReadingMode: readingMode,
      quranShowTranslation: showTranslation,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fontSizePercent, readingMode, showTranslation]);
  // Phones get a smaller base size and tighter paddings so a line holds more
  // than two or three words.
  const [isNarrow, setIsNarrow] = useState<boolean>(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches,
  );
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const onChange = (e: MediaQueryListEvent) => setIsNarrow(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const quranFontPx = isNarrow ? fontSizePercent * 0.08 + 16 : fontSizePercent * 0.18 + 18;
  const [isSavedProgress, setIsSavedProgress] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const lastTrackedVerseRef = useRef<number>(-1);
  const lastTrackSaveTimeRef = useRef<number>(0);

  // Quran text color: adapts to the reading panel's actual background.
  // - Cream theme: always light background (#FAF6EC) → dark text
  // - White theme: bg-surface (light in light mode, dark in dark mode) → dark text in light mode, light text in dark mode
  const isDarkMode = settings.theme === 'dark';
  const quranTextColor = quranTheme === 'cream' 
    ? '#2B2519' 
    : isDarkMode 
      ? '#F3F4F1' 
      : '#1F2937';

  useEffect(() => {
    // Set sidebar closed on mobile/tablet initially for optimized initial reading experience
    if (window.innerWidth < 1024) {
      setShowSidebar(false);
    }
  }, []);

  // Track Reading Progress (Scroll)
  useEffect(() => {
    const handleScroll = () => {
      const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
      const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      
      setShowBackToTop(winScroll > 400);

      if (height <= 0) {
        setScrollProgress(0);
      } else {
        const scrolled = (winScroll / height) * 100;
        setScrollProgress(scrolled);
      }

      // Track the topmost visible verse and save the actual reading position (throttled, no toast)
      if (viewMode === 'surah' && verses.length > 0) {
        const now = Date.now();
        if (now - lastTrackSaveTimeRef.current > 700) {
          // Verse elements are `verse-row-N` in verse-by-verse mode and
          // `verse-inline-N` in continuous reading (the default).
          const rowEls = document.querySelectorAll('[id^="verse-row-"], [id^="verse-inline-"]');
          let topVerse = -1;
          for (const el of Array.from(rowEls)) {
            const rect = (el as HTMLElement).getBoundingClientRect();
            if (rect.top <= headerH + 100) {
              const num = parseInt((el as HTMLElement).id.replace(/^verse-(row|inline)-/, ''), 10);
              if (!isNaN(num)) topVerse = num;
            } else {
              break;
            }
          }
          if (topVerse > 0 && topVerse !== lastTrackedVerseRef.current) {
            lastTrackedVerseRef.current = topVerse;
            lastTrackSaveTimeRef.current = now;
            const surahForCount = chapters.find((c) => c.id === selectedSurahNum);
            updateSettings({
              quranProgress: {
                surahNumber: selectedSurahNum,
                verseNumber: topVerse,
                progressPercentage: Math.round((topVerse / (surahForCount?.versesCount || 1)) * 100),
              }
            });
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    // Initial call to set progress
    handleScroll();
    
    return () => window.removeEventListener('scroll', handleScroll);
  }, [verses, quranTheme, fontSizePercent, showTranslation, readingMode, viewMode, selectedSurahNum, headerH]);

  // Active Tafsir State
  const [activeTafsirVerse, setActiveTafsirVerse] = useState<QuranVerse | null>(null);

  const isAr = settings.language === 'ar';

  // The pages of the khatma to read next, and whether this is one of them.
  const wird = settings.khatma ? portion(settings.khatma, adhkarDay()) : null;
  const inPortion = viewMode === 'page' && !!wird && selectedPageNum >= wird.from && selectedPageNum <= wird.to;
  useEffect(() => {
    if (inPortion && settings.khatma && settings.khatma.openPage !== selectedPageNum) {
      updateSettings({ khatma: { ...settings.khatma, openPage: selectedPageNum } });
    }
  }, [inPortion, selectedPageNum]); // eslint-disable-line react-hooks/exhaustive-deps

  // Published texts from QuranEnc, loaded only once they are shown.
  const translation = useQuranText(
    quranEncProvider.resolveKey('translation', settings.quranTranslation),
    showTranslation && readingMode === 'verse',
  );
  const tafsir = useQuranText(
    quranEncProvider.resolveKey('tafsir', settings.quranTafsir),
    activeTafsirVerse !== null,
  );

  // 1. Fetch Chapters list on Mount
  useEffect(() => {
    const fetchChapters = async () => {
      setLoadingChapters(true);
      try {
        const data = await quranService.getChapters();
        setChapters(data);
        setError(null);
      } catch (err) {
        console.error('Failed to load Quran chapters', err);
        setError(isAr ? 'تعذر تحميل فهرس السور. الرجاء التحقق من الاتصال بالشبكة.' : 'Failed to load chapters list. Please check your connection.');
      } finally {
        setLoadingChapters(false);
      }
    };
    fetchChapters();
  }, [isAr]);

  // Persist viewMode to settings whenever it changes
  useEffect(() => {
    updateSettings({ quranViewMode: viewMode });
  }, [viewMode]);

  // Persist quranTheme to settings whenever it changes
  useEffect(() => {
    updateSettings({ quranTheme });
  }, [quranTheme]);

  // Fetch Juz list on mount
  useEffect(() => {
    const fetchJuzs = async () => {
      setLoadingJuzs(true);
      try {
        const data = await quranService.getJuzs();
        setJuzsList(data);
      } catch (err) {
        console.error('Failed to load juzs list', err);
      } finally {
        setLoadingJuzs(false);
      }
    };
    fetchJuzs();
  }, []);

  // 2. Fetch Verses based on current view mode
  useEffect(() => {
    const fetchVerses = async () => {
      setLoadingVerses(true);
      setActiveTafsirVerse(null);
      try {
        let data: QuranVerse[];
        if (viewMode === 'juz') {
          data = await quranService.getJuzVerses(selectedJuzNum);
        } else if (viewMode === 'page') {
          data = await quranService.getPageVerses(selectedPageNum);
        } else {
          data = await quranService.getVerses(selectedSurahNum);
        }
        setVerses(data);
        if (viewMode === 'surah' && data.length > 0 && !quranContinueTarget && settings.quranProgress?.surahNumber !== selectedSurahNum) {
          updateSettings({
            quranProgress: {
              surahNumber: selectedSurahNum,
              verseNumber: 1,
              progressPercentage: 0,
            }
          });
        }
      } catch (err) {
        console.error(`Failed to load verses for ${viewMode}`, err);
      } finally {
        setLoadingVerses(false);
      }
    };
    fetchVerses();
  }, [viewMode, selectedSurahNum, selectedJuzNum, selectedPageNum]);

  // Opened from the tab rather than a link: go on where the reader stopped.
  useEffect(() => {
    if (viewMode === 'surah' && !quranContinueTarget && (settings.quranProgress?.verseNumber ?? 1) > 1) {
      setQuranContinueTarget(settings.quranProgress);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // The portion of a khatma is read page by page.
  useEffect(() => {
    if (!quranPageTarget) return;
    setViewMode('page');
    setSelectedPageNum(quranPageTarget);
    setQuranPageTarget(null);
  }, [quranPageTarget]); // eslint-disable-line react-hooks/exhaustive-deps

  // 2b. Apply "Continue Reading" target: switch to surah view and select the saved surah
  useEffect(() => {
    if (quranContinueTarget) {
      setViewMode('surah');
      setSelectedSurahNum(quranContinueTarget.surahNumber);
    }
  }, [quranContinueTarget]);

  // 2c. When the target surah's verses are loaded, scroll to the verse and highlight it.
  useEffect(() => {
    if (
      quranContinueTarget &&
      viewMode === 'surah' &&
      !loadingVerses &&
      verses.length > 0 &&
      selectedSurahNum === quranContinueTarget.surahNumber &&
      // `verses` may still hold the previous surah while the new one loads.
      verses[0].verseKey.startsWith(`${quranContinueTarget.surahNumber}:`)
    ) {
      const n = quranContinueTarget.verseNumber;
      // Wait a frame so the verse elements exist after render.
      requestAnimationFrame(() => {
        const el = document.getElementById(`verse-row-${n}`) ?? document.getElementById(`verse-inline-${n}`);
        if (el) {
          // Within the line by which the scroll handler tells the current verse,
          // and at once: on the way there it would save the verses passed.
          const top = el.getBoundingClientRect().top + window.scrollY - (headerH + 95);
          window.scrollTo({ top: Math.max(0, top) });
          setActiveVerse(`${quranContinueTarget.surahNumber}:${n}`);
        }
      });
      setQuranContinueTarget(null);
    }
  }, [quranContinueTarget, verses, viewMode, selectedSurahNum, loadingVerses]);

  // 3. Save Reading Progress to User Settings
  const handleSaveProgress = (verseNumber = 1) => {
    setIsSavedProgress(true);
    updateSettings({
      quranProgress: {
        surahNumber: selectedSurahNum,
        verseNumber,
        progressPercentage: Math.round((verseNumber / (selectedSurah?.versesCount || 1)) * 100),
      }
    });
    setTimeout(() => setIsSavedProgress(false), 2000);
  };

  // 6. Play individual verse audio
  const handlePlayVerse = (verse: QuranVerse) => {
    const verseSurahNum = parseInt(verse.verseKey.split(':')[0], 10) || selectedSurahNum;
    const verseSurah = chapters.find((c) => c.id === verseSurahNum);
    const isPlayingCurrent = playingAudio && playingAudio.id === `quran_v_${verseSurahNum}_${verse.verseNumber}`;
    if (isPlayingCurrent) {
      setAudioPlaying(!audioPlaying);
    } else {
      setAudioQueue(null);
      setAudioQueueIndex(0);
      setPlayingAudio({
        id: `quran_v_${verseSurahNum}_${verse.verseNumber}`,
        text: verse.textUthmani,
        title: `${isAr ? 'سورة' : 'Sura'} ${verseSurah?.nameArabic || verseSurah?.nameSimple || ''} - ${isAr ? 'آية' : 'Ayah'} ${verse.verseNumber}`,
        category: 'quran',
        audioUrl: verse.audioUrl,
        isQuran: true
      });
    }
  };

  const handlePlayAll = () => {
    if (!verses.length) return;
    const queue = verses.map((v) => {
      const surahNum = parseInt(v.verseKey.split(':')[0], 10) || selectedSurahNum;
      const surah = chapters.find((c) => c.id === surahNum);
      return {
        id: `quran_v_${surahNum}_${v.verseNumber}`,
        text: v.textUthmani,
        title: `${isAr ? 'سورة' : 'Sura'} ${surah?.nameArabic || surah?.nameSimple || ''} - ${isAr ? 'آية' : 'Ayah'} ${v.verseNumber}`,
        category: 'quran' as const,
        audioUrl: v.audioUrl,
        isQuran: true
      };
    });
    setAudioQueue(queue);
    setAudioQueueIndex(0);
    setPlayingAudio(queue[0]);
  };

  // 7. Copy verse text with elegant feedback
  const handleCopyVerse = async (verse: QuranVerse) => {
    try {
      await navigator.clipboard.writeText(verse.textUthmani);
      setCopiedVerseNumber(verse.verseNumber);
      setTimeout(() => setCopiedVerseNumber(null), 1500);
    } catch (err) {
      console.error('Failed to copy verse text', err);
    }
  };

  // Helpers
  const selectedSurah = chapters.find((c) => c.id === selectedSurahNum);
  const selectedJuzInfo = JUZ_INFO[selectedJuzNum - 1] || null;

  const filteredChapters = chapters.filter((c) => {
    if (!quranSearchQuery) return true;
    const q = quranSearchQuery.toLowerCase();
    return c.nameArabic.includes(q) || c.nameSimple.toLowerCase().includes(q) || String(c.id) === q;
  });

  const getFontSizeClass = () => {
    if (fontSizePercent <= 80) return 'text-md';
    if (fontSizePercent <= 100) return 'text-lg';
    if (fontSizePercent <= 120) return 'text-xl';
    if (fontSizePercent <= 140) return 'text-2xl';
    return 'text-3xl';
  };

  // 8. Scroll to top utility
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 py-4 sm:py-8 overflow-x-clip" id="quran-root">
      
      {/* Reading Progress Track (Fixed at top) */}
      <div 
        className="fixed top-[var(--zad-inset-top)] left-0 w-full h-1 z-[100] pointer-events-none"
        id="quran-reading-progress-track"
      >
        <div 
          className="h-full bg-[#d9a02f] transition-all duration-150 ease-out"
          style={{ width: `${scrollProgress}%` }}
          id="quran-reading-progress-bar"
        />
      </div>

      {/* Dynamic Immersive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start max-w-7xl mx-auto w-full" id="quran-layout-grid">
        
        {/* Left Mushaf Content Area */}
        <div className={`flex flex-col gap-5 order-2 lg:order-1 w-full transition-all duration-300 ${showSidebar ? 'lg:col-span-8' : 'lg:col-span-12'}`} id="quran-reading-pane">
          
          {/* Sticky reading bar: where am I + play + settings */}
          <div
            className="sticky z-30 flex items-center justify-between gap-2 rounded-2xl border border-border-custom bg-surface/95 backdrop-blur-md px-3 py-2 shadow-sm"
            style={{ top: headerH + 8 }}
            id="reading-topbar"
          >
            <button
              onClick={() => setShowSettingsSheet(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border-custom bg-surface-muted text-text-primary active-press cursor-pointer"
              title={isAr ? 'إعدادات القراءة' : 'Reading settings'}
              aria-label={isAr ? 'إعدادات القراءة' : 'Reading settings'}
              id="btn-open-reading-settings"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>

            <button
              onClick={() => setShowSidebar(!showSidebar)}
              className="flex min-w-0 flex-1 flex-col items-center rounded-xl px-2 py-1 cursor-pointer"
              title={isAr ? 'الفهرس والبحث' : 'Index & search'}
              id="btn-toggle-sidebar"
            >
              <span className="flex items-center gap-1 arabic-text text-sm font-black text-text-primary max-w-full">
                <span className="truncate">
                  {viewMode === 'surah'
                    ? `سورة ${selectedSurah?.nameArabic ?? ''}`
                    : viewMode === 'juz'
                      ? JUZ_INFO[selectedJuzNum - 1]?.nameAr || `الجزء ${selectedJuzNum}`
                      : `${isAr ? 'الصفحة' : 'Page'} ${selectedPageNum}`}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-primary" />
              </span>
              <span className="arabic-text text-[10px] font-bold text-text-secondary truncate max-w-full">
                {viewMode === 'surah' && selectedSurah
                  ? `${selectedSurah.revelationPlace === 'makkah' ? 'مكية' : 'مدنية'} · ${versesLabelAr(selectedSurah.versesCount)}${selectedSurah.pages?.[0] ? ` · ص ${selectedSurah.pages[0]}` : ''}`
                  : viewMode === 'juz'
                    ? JUZ_INFO[selectedJuzNum - 1]?.surahNameAr || ''
                    : isAr ? `من ${TOTAL_PAGES} صفحة` : `of ${TOTAL_PAGES}`}
              </span>
            </button>

            <button
              onClick={handlePlayAll}
              disabled={!verses.length}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all ${
                !verses.length
                  ? 'opacity-40 cursor-not-allowed bg-primary text-white'
                  : 'bg-primary text-white hover:bg-primary-hover shadow-sm active-press cursor-pointer'
              }`}
              title={isAr ? 'تشغيل الكل' : 'Play All Verses'}
              aria-label={isAr ? 'تشغيل الكل' : 'Play All Verses'}
              id="btn-play-all"
            >
              <Play className="h-4 w-4" />
            </button>
          </div>

          {/* Reading settings bottom sheet */}
          {showSettingsSheet && (
createPortal(<>
              <div
                className="fixed inset-0 z-[70] bg-black/40 backdrop-blur-xs animate-fade-in"
                onClick={() => setShowSettingsSheet(false)}
                id="reading-settings-backdrop"
              />
              <div
                className="fixed inset-x-0 bottom-0 z-[80] mx-auto w-full max-w-md box-border rounded-t-3xl border border-border-custom bg-surface p-5 pb-[calc(2rem+var(--zad-inset-bottom))] shadow-2xl max-h-[85vh] overflow-y-auto"
                role="dialog"
                aria-label={isAr ? 'إعدادات القراءة' : 'Reading settings'}
                id="reading-settings-sheet"
              >
                <div className="mb-5 flex items-center justify-between">
                  <button
                    onClick={() => setShowSettingsSheet(false)}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-muted text-text-secondary cursor-pointer"
                    aria-label={isAr ? 'إغلاق' : 'Close'}
                    id="btn-close-reading-settings"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <h3 className="arabic-text text-base font-black text-text-primary">إعدادات القراءة</h3>
                </div>

                {([
                  {
                    label: 'طريقة العرض',
                    id: 'view-mode-toggle',
                    value: viewMode,
                    onChange: (v: string) => setViewMode(v as 'surah' | 'juz' | 'page'),
                    options: [['surah', 'سور'], ['juz', 'جزء'], ['page', 'صفحة']],
                  },
                  {
                    label: 'نمط القراءة',
                    id: 'reading-mode-toggle',
                    value: readingMode,
                    onChange: (v: string) => setReadingMode(v as 'verse' | 'continuous'),
                    options: [['continuous', 'قراءة متصلة'], ['verse', 'آية آية']],
                  },
                  {
                    label: 'لون الصفحة',
                    id: 'reading-theme-toggle',
                    value: quranTheme,
                    onChange: (v: string) => setQuranTheme(v as 'white' | 'cream'),
                    options: [['cream', 'كريمي'], ['white', 'أبيض']],
                  },
                ]).map((group) => (
                  <div key={group.id} className="mb-5" id={group.id}>
                    <p className="arabic-text mb-2 text-xs font-bold text-text-secondary">{group.label}</p>
                    <div className="flex gap-1 rounded-2xl border border-border-custom bg-surface-muted p-1">
                      {group.options.map(([val, text]) => (
                        <button
                          key={val}
                          onClick={() => group.onChange(val)}
                          className={`arabic-text flex-1 rounded-xl px-3 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                            group.value === val
                              ? 'bg-primary text-white shadow-sm'
                              : 'text-text-secondary hover:text-text-primary'
                          }`}
                        >
                          {text}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}

                <div className="mb-5" id="font-size-adjuster">
                  <p className="arabic-text mb-2 text-xs font-bold text-text-secondary">حجم الخط</p>
                  <div className="flex items-center justify-between gap-4 rounded-2xl border border-border-custom bg-surface-muted p-2">
                    <button
                      onClick={() => setFontSizePercent((prev) => Math.min(180, prev + 20))}
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-surface border border-border-custom text-text-primary cursor-pointer"
                      aria-label="تكبير الخط"
                      id="btn-font-increase"
                    >
                      <ZoomIn className="h-4 w-4" />
                    </button>
                    <span className="font-sans text-sm font-extrabold text-text-primary select-none">{fontSizePercent}%</span>
                    <button
                      onClick={() => setFontSizePercent((prev) => Math.max(80, prev - 20))}
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-surface border border-border-custom text-text-primary cursor-pointer"
                      aria-label="تصغير الخط"
                      id="btn-font-decrease"
                    >
                      <ZoomOut className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {readingMode === 'verse' && (
                  <button
                    onClick={() => setShowTranslation(!showTranslation)}
                    className={`mb-3 flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-xs font-bold cursor-pointer ${
                      showTranslation
                        ? 'border-primary/30 bg-primary/5 text-primary'
                        : 'border-border-custom bg-surface-muted text-text-secondary'
                    }`}
                    id="btn-toggle-translation"
                  >
                    <Globe className="h-4 w-4" />
                    <span className="arabic-text">{isAr ? 'إظهار الترجمة' : 'Show translation'}</span>
                  </button>
                )}

                {viewMode === 'surah' && selectedSurah && (
                  <div className="mb-5" id="goto-verse">
                    <p className="arabic-text mb-2 text-xs font-bold text-text-secondary">
                      الانتقال إلى آية (١ – {selectedSurah.versesCount})
                    </p>
                    <form
                      className="flex gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const n = Number(toLatinDigits(gotoVerseInput));
                        if (Number.isInteger(n) && n >= 1 && n <= selectedSurah.versesCount) {
                          setShowSettingsSheet(false);
                          setGotoVerseInput('');
                          goToVerse(selectedSurah.id, n);
                        }
                      }}
                    >
                      <input
                        type="text"
                        inputMode="numeric"
                        value={gotoVerseInput}
                        onChange={(e) => setGotoVerseInput(e.target.value)}
                        placeholder="رقم الآية"
                        className="arabic-text flex-1 rounded-2xl border border-border-custom bg-surface-muted px-4 py-3 text-center text-sm font-bold focus:border-primary focus:outline-none"
                        id="goto-verse-input"
                      />
                      <button
                        type="submit"
                        className="arabic-text rounded-2xl bg-primary px-6 py-3 text-xs font-bold text-white cursor-pointer"
                        id="btn-goto-verse"
                      >
                        اذهب
                      </button>
                    </form>
                  </div>
                )}

                <button
                  onClick={() => handleSaveProgress(lastTrackedVerseRef.current > 0 ? lastTrackedVerseRef.current : 1)}
                  className="flex w-full items-center justify-between rounded-2xl border border-primary/15 bg-primary/5 px-4 py-3 text-xs font-bold text-primary cursor-pointer"
                  id="btn-save-progress"
                >
                  <MapPin className="h-4 w-4" />
                  <span className="arabic-text">{isSavedProgress ? 'تم حفظ التقدم!' : 'حفظ موضع القراءة'}</span>
                </button>
              </div>
</>, document.body)
          )}

          {/* Reading panel */}
          <div 
            className={`rounded-3xl border transition-all duration-300 px-3 py-6 sm:p-10 shadow-sm flex flex-col items-center relative overflow-visible min-h-[550px] ${
              quranTheme === 'cream' 
                ? 'bg-[#FAF6EC] border-[#E8DFC9] text-[#2B2519]' 
                : 'bg-surface border-border-custom text-text-primary'
            }`}
            id="mushaf-paper"
          >
            {loadingVerses ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/70 backdrop-blur-sm z-20 rounded-3xl" id="reading-pane-loader">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary" />
                <p className="arabic-text text-sm font-bold text-primary mt-4">جاري تحميل الآيات العطرة...</p>
              </div>
            ) : null}

            {/* Top decorative badge */}
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/5 mb-4" id="mushaf-illustration">
              <BookOpen className="h-6 w-6 text-primary" />
            </div>

            {/* Active Header Block - Mode aware */}
            {viewMode === 'surah' && selectedSurah ? (
              <div className="text-center mb-6 sm:mb-8" id="mushaf-surah-header">
                <h2 className="arabic-text text-2xl sm:text-3xl font-black text-primary" id="mushaf-surah-title">
                  سُورَةُ {selectedSurah.nameArabic}
                </h2>
                <p className="arabic-text text-xs text-text-secondary mt-1 font-bold">
                  {isAr ? (selectedSurah.revelationPlace === 'makkah' ? 'مكية' : 'مدنية') : selectedSurah.revelationPlace.toUpperCase()} | {isAr ? versesLabelAr(selectedSurah.versesCount) : `${selectedSurah.versesCount} Verses`}
                </p>
              </div>
            ) : viewMode === 'surah' ? (
              <div className="text-center mb-6 sm:mb-8" id="mushaf-surah-header-fallback">
                <h2 className="arabic-text text-2xl sm:text-3xl font-black text-primary">سُورَةُ الفَاتِحَة</h2>
              </div>
            ) : viewMode === 'juz' ? (
              <div className="text-center mb-6 sm:mb-8" id="mushaf-juz-header">
                <h2 className="arabic-text text-2xl sm:text-3xl font-black text-primary">
                  {JUZ_INFO[selectedJuzNum - 1]?.nameAr || `الجزء ${selectedJuzNum}`}
                </h2>
                <p className="arabic-text text-xs text-text-secondary mt-1 font-bold">
                  {JUZ_INFO[selectedJuzNum - 1]?.surahNameAr || ''}
                </p>
              </div>
            ) : (
              <div className="text-center mb-6 sm:mb-8" id="mushaf-page-header">
                <h2 className="arabic-text text-2xl sm:text-3xl font-black text-primary">
                  {isAr ? 'الصفحة' : 'Page'} {selectedPageNum}
                </h2>
                <p className="arabic-text text-xs text-text-secondary mt-1 font-bold">
                  {isAr ? `من أصل ${TOTAL_PAGES} صفحة` : `of ${TOTAL_PAGES}`}
                </p>
              </div>
            )}

            {/* Surah Bismillah - only in surah mode */}
            {viewMode === 'surah' && selectedSurahNum !== 1 && selectedSurahNum !== 9 && (
              <div 
                className="text-center quran-text text-2xl sm:text-4xl my-6 sm:my-10 tracking-wide font-normal select-none"
                style={{
                  textShadow: '0 1px 2px rgba(0,0,0,0.05)',
                  fontFeatureSettings: '"ccmp" 1, "locl" 1, "rlig" 1, "calt" 1',
                  color: quranTextColor,
                }}
                id="mushaf-bismillah"
              >
                {BISMILLAH}
              </div>
            )}

            {/* Verses Flow Display - Beautiful Continuous Reading Layout */}
            {readingMode === 'verse' ? (
              /* 1. Translation / Stacked view - single cohesive column without cards */
              <div className="w-full max-w-[950px] mx-auto flex flex-col divide-y divide-border-custom/30" id="mushaf-verses-stacked">
                {verses.map((v) => {
                  const isPlaying = playingAudio && playingAudio.id === `quran_v_${v.verseKey.replace(':', '_')}`;
                  const isSelectedForTafsir = activeTafsirVerse?.verseKey === v.verseKey;
                  const isHovered = hoveredVerse === v.verseKey;
                  const isActive = activeVerse === v.verseKey;

                  return (
                    <React.Fragment key={v.id}>
                    {inPortion && <SurahOpening verse={v} chapters={chapters} color={quranTextColor} />}
                    <div 
                      className={`group py-5 px-2 sm:py-6 sm:px-4 transition-all duration-200 flex flex-col gap-4 relative rounded-2xl ${
                        isSelectedForTafsir 
                          ? 'bg-primary/5' 
                          : isPlaying
                            ? 'bg-primary/5'
                            : isHovered || isActive
                              ? 'bg-surface-muted/30'
                              : 'bg-transparent'
                      }`}
                      id={`verse-row-${v.verseNumber}`}
                      onMouseEnter={() => setHoveredVerse(v.verseKey)}
                      onMouseLeave={() => setHoveredVerse(null)}
                      onClick={() => setActiveVerse(activeVerse === v.verseKey ? null : v.verseKey)}
                    >
                      {/* Verse Text Header (Control row & Arabic text) */}
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-1 md:gap-4" id={`verse-top-row-${v.verseNumber}`}>
                        
                        {/* Left: Interactive action buttons for this verse - subtle, lower visual weight */}
                        {/* Fades and slides up 6px (translate-y-1.5 -> 0) on hover or active */}
                        <div 
                          className={`flex items-center gap-1.5 transition-all duration-200 ease-out ${
                            isHovered || isActive || isPlaying || isSelectedForTafsir
                              ? 'max-h-14 opacity-100 translate-y-0 pointer-events-auto' 
                              : 'max-h-0 overflow-hidden opacity-0 pointer-events-none md:max-h-none md:overflow-visible md:translate-y-1.5'
                          }`}
                          id={`verse-actions-${v.verseNumber}`}
                          onClick={(e) => e.stopPropagation()} // Prevent card toggle on action click
                        >
                          {/* Play Audio Button */}
                          <button
                            onClick={() => handlePlayVerse(v)}
                            className={`p-2 rounded-full border transition-colors cursor-pointer ${
                              isPlaying
                                ? 'bg-primary text-white border-primary shadow-sm'
                                : 'bg-surface border-border-custom text-text-secondary hover:text-primary hover:bg-primary/5'
                            }`}
                            title={isPlaying && audioPlaying ? 'إيقاف مؤقت' : 'استمع للآية الكريمة'}
                            id={`btn-play-verse-${v.verseNumber}`}
                          >
                            {isPlaying && audioPlaying ? (
                              <span className="flex items-center justify-center h-3.5 w-3.5">
                                <span className="animate-ping absolute inline-flex h-2.5 w-2.5 rounded-full bg-primary opacity-75" />
                                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary" />
                              </span>
                            ) : (
                              <Volume2 className="h-3.5 w-3.5" />
                            )}
                          </button>

                          {/* Tafsir Details trigger */}
                          <button
                            onClick={() => setActiveTafsirVerse(v)}
                            className={`flex items-center gap-1.5 p-2 px-3 rounded-full border transition-colors cursor-pointer ${
                              isSelectedForTafsir
                                ? 'bg-primary text-white border-primary shadow-sm'
                                : 'bg-surface border-border-custom text-text-secondary hover:text-primary hover:bg-primary/5'
                            }`}
                            title={isAr ? 'تفسير الآية' : 'Tafsir of the verse'}
                            id={`btn-tafsir-${v.verseNumber}`}
                          >
                            <BookText className="h-3.5 w-3.5" />
                            <span className="text-[10px] font-bold arabic-text">{isAr ? 'التفسير' : 'View Tafsir'}</span>
                          </button>

                          {/* Bookmark this verse */}
                          <button
                            onClick={() => toggleBookmark(v)}
                            className={`p-2 rounded-full border transition-colors cursor-pointer ${
                              isBookmarked(v)
                                ? 'bg-amber-500/15 border-amber-500/40 text-amber-600'
                                : 'bg-surface border-border-custom text-text-secondary hover:text-primary hover:bg-primary/5'
                            }`}
                            title={isBookmarked(v) ? 'إزالة العلامة' : 'إضافة علامة'}
                            id={`btn-bookmark-${v.verseNumber}`}
                          >
                            <Bookmark className={`h-3.5 w-3.5 ${isBookmarked(v) ? 'fill-amber-500' : ''}`} />
                          </button>

                          {/* Mark reading progress to this verse */}
                          <button
                            onClick={() => handleSaveProgress(v.verseNumber)}
                            className="p-2 rounded-full border border-border-custom bg-surface text-text-secondary hover:text-primary hover:bg-primary/5 transition-colors cursor-pointer"
                            title="حفظ موضع القراءة هنا"
                            id={`btn-save-progress-here-${v.verseNumber}`}
                          >
                            <MapPin className="h-3.5 w-3.5" />
                          </button>

                          {/* Copy Button */}
                          <button
                            onClick={() => handleCopyVerse(v)}
                            className="p-2 rounded-full border border-border-custom bg-surface text-text-secondary hover:text-primary hover:bg-primary/5 transition-colors cursor-pointer flex items-center justify-center"
                            title="نسخ الآية"
                            id={`btn-copy-verse-${v.verseNumber}`}
                          >
                            {copiedVerseNumber === v.verseNumber ? (
                              <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 px-1">تم!</span>
                            ) : (
                              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                              </svg>
                            )}
                          </button>

                        </div>

                        {/* Right: Beautiful Arabic text */}
                        <div className="text-right flex-1" id={`verse-text-container-${v.verseNumber}`}>
                          <p 
                            className="quran-text text-right tracking-wide leading-[2.2]"
                            dir="rtl"
                            lang="ar"
                            style={{ 
                              fontSize: `${quranFontPx}px`,
                              color: quranTextColor,
                            }}
                          >
                            {v.textUthmani}
                            <VerseMarker number={v.verseNumber} />
                            {isBookmarked(v) && <Bookmark className="inline h-3.5 w-3.5 mx-1 align-middle text-amber-500 fill-amber-500" aria-label="علامة" />}
                          </p>
                        </div>

                      </div>

                      {/* Translation row */}
                      {showTranslation && (
                        <div className="pt-1 animate-fade-in" id={`verse-translation-${v.verseNumber}`} onClick={(e) => e.stopPropagation()}>
                          <QuranText kind="translation" source={translation} sura={verseSurahOf(v)} aya={v.verseNumber} />
                        </div>
                      )}

                      {/* Live Tafsir view panel */}
                      {isSelectedForTafsir && (
                        <div className="mt-3 bg-primary/5 rounded-2xl p-5 border border-primary/10 text-right animate-fade-in" id={`verse-tafsir-card-${v.verseNumber}`} onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-between border-b border-primary/10 pb-2 mb-3">
                            <button 
                              onClick={() => setActiveTafsirVerse(null)}
                              className="text-xs font-bold text-red-500 hover:underline cursor-pointer"
                            >
                              {isAr ? 'إغلاق التفسير ×' : 'Close tafsir ×'}
                            </button>
                            <span className="arabic-text text-xs font-bold text-primary">{isAr ? 'التفسير' : 'Tafsir (in Arabic)'}</span>
                          </div>
                          <QuranText kind="tafsir" source={tafsir} sura={verseSurahOf(v)} aya={v.verseNumber} />
                        </div>
                      )}

                    </div>
                    </React.Fragment>
                  );
                })}
              </div>
            ) : (
              /* 2. Mushaf Mode - continuous flowing prose paragraphs */
              <div className="w-full flex flex-col items-center gap-6" id="mushaf-verses-continuous-container">
                <div 
                  className="w-full max-w-[950px] mx-auto text-right quran-text select-text leading-[2.3] sm:leading-[2.8]"
                  dir="rtl"
                  lang="ar"
                  style={{ 
                    fontSize: `${quranFontPx}px`,
                    textAlign: 'justify',
                    textJustify: 'inter-word',
                    color: quranTextColor,
                  }}
                  id="mushaf-verses-continuous"
                >
                  {verses.map((v, idx) => {
                    const isPlaying = playingAudio && playingAudio.id === `quran_v_${v.verseKey.replace(':', '_')}`;
                    const isSelectedForTafsir = activeTafsirVerse?.verseKey === v.verseKey;
                    const isHovered = hoveredVerse === v.verseKey;
                    const isActive = activeVerse === v.verseKey;
                    const prevPage = idx > 0 ? verses[idx - 1].pageNumber : undefined;
                    const startsNewPage = !!v.pageNumber && !!prevPage && v.pageNumber !== prevPage;

                    return (
                      <React.Fragment key={v.id}>
                      {inPortion && <SurahOpening verse={v} chapters={chapters} color={quranTextColor} />}
                      {startsNewPage && (
                        <span
                          className="flex items-center gap-3 my-5 select-none font-sans text-[11px] font-bold text-text-secondary"
                          style={{ fontFamily: 'inherit' }}
                          aria-hidden="true"
                          id={`page-divider-${v.pageNumber}`}
                        >
                          <span className="h-px flex-1 bg-current opacity-20" />
                          <span className="arabic-text">{isAr ? `صفحة ${v.pageNumber}` : `Page ${v.pageNumber}`}</span>
                          <span className="h-px flex-1 bg-current opacity-20" />
                        </span>
                      )}
                      <span 
                        className={`relative inline transition-all duration-200 rounded-xl cursor-pointer px-1.5 py-1 ${
                          isPlaying 
                            ? 'bg-primary/10 text-primary ring-1 ring-primary/20 shadow-sm' 
                            : isSelectedForTafsir 
                              ? 'bg-amber-500/15 ring-1 ring-amber-500/20 shadow-sm'
                              : isHovered || isActive
                                ? 'bg-primary/5 text-primary ring-1 ring-primary/10 shadow-sm'
                                : 'hover:bg-primary/5 hover:text-primary'
                        }`}
                        style={{ color: quranTextColor }}
                        onMouseEnter={() => setHoveredVerse(v.verseKey)}
                        onMouseLeave={() => setHoveredVerse(null)}
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveVerse(activeVerse === v.verseKey ? null : v.verseKey);
                        }}
                        id={`verse-inline-${v.verseNumber}`}
                      >
                        {v.textUthmani}
                        <VerseMarker number={v.verseNumber} />
                        {isBookmarked(v) && <Bookmark className="inline h-3.5 w-3.5 mx-0.5 align-middle text-amber-500 fill-amber-500" aria-label="علامة" />}
                        
                        {/* Hover action popup for continuous mode */}
                        <span 
                          className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-3 flex items-center gap-1.5 bg-surface border border-border-custom px-2 py-1 rounded-full shadow-lg z-30 transition-all duration-150 ease-out pointer-events-auto ${
                            isHovered || isActive
                              ? 'opacity-100 translate-y-0 scale-100'
                              : 'opacity-0 translate-y-1 scale-95 pointer-events-none'
                          }`}
                          onClick={(e) => e.stopPropagation()} // Prevent closing
                          id={`verse-popup-actions-${v.verseNumber}`}
                        >
                          {/* Play Button */}
                          <button
                            onClick={() => handlePlayVerse(v)}
                            className={`p-1.5 rounded-full hover:bg-primary/10 transition-colors cursor-pointer ${
                              isPlaying ? 'text-primary' : 'text-text-secondary hover:text-primary'
                            }`}
                            title="تشغيل الصوت"
                          >
                            {isPlaying && audioPlaying ? (
                              <span className="flex items-center justify-center h-3 w-3 relative">
                                <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-primary opacity-75" />
                                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary" />
                              </span>
                            ) : (
                              <Volume2 className="h-3.5 w-3.5" />
                            )}
                          </button>
                          
                          {/* Tafsir Button */}
                          <button
                            onClick={() => setActiveTafsirVerse(v)}
                            className={`flex items-center gap-1 p-1.5 px-2.5 rounded-full hover:bg-primary/10 transition-colors cursor-pointer ${
                              isSelectedForTafsir ? 'text-primary bg-primary/10 font-bold' : 'text-text-secondary hover:text-primary'
                            }`}
                            title="التفسير"
                          >
                            <BookText className="h-3.5 w-3.5" />
                            <span className="text-[9px] font-bold arabic-text hidden sm:inline-block">{isAr ? 'التفسير' : 'Tafsir'}</span>
                          </button>

                          {/* Bookmark Button */}
                          <button
                            onClick={() => toggleBookmark(v)}
                            className={`p-1.5 rounded-full hover:bg-primary/10 transition-colors cursor-pointer ${
                              isBookmarked(v) ? 'text-amber-600' : 'text-text-secondary hover:text-primary'
                            }`}
                            title={isBookmarked(v) ? 'إزالة العلامة' : 'إضافة علامة'}
                          >
                            <Bookmark className={`h-3.5 w-3.5 ${isBookmarked(v) ? 'fill-amber-500' : ''}`} />
                          </button>

                          {/* Save Progress Button */}
                          <button
                            onClick={() => handleSaveProgress(v.verseNumber)}
                            className="p-1.5 rounded-full text-text-secondary hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                            title="حفظ موضع القراءة"
                          >
                            <MapPin className="h-3.5 w-3.5" />
                          </button>

                          {/* Copy Button */}
                          <button
                            onClick={() => handleCopyVerse(v)}
                            className="p-1.5 rounded-full text-text-secondary hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer flex items-center justify-center"
                            title="نسخ الآية"
                          >
                            {copiedVerseNumber === v.verseNumber ? (
                              <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 px-1">تم!</span>
                            ) : (
                              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                              </svg>
                            )}
                          </button>
                        </span>
                      </span>
                      </React.Fragment>
                    );
                  })}
                </div>

                {/* Live Tafsir view panel for continuous mode at the bottom of the prose */}
                {activeTafsirVerse && (
                  <div className="w-full max-w-[800px] mt-8 bg-primary/5 rounded-2xl p-5 border border-primary/10 text-right animate-fade-in" id="continuous-tafsir-card">
                    <div className="flex items-center justify-between border-b border-primary/10 pb-2 mb-3">
                      <button 
                        onClick={() => setActiveTafsirVerse(null)}
                        className="text-xs font-bold text-red-500 hover:underline cursor-pointer"
                      >
                        {isAr ? 'إغلاق التفسير ×' : 'Close tafsir ×'}
                      </button>
                      <span className="arabic-text text-xs font-bold text-primary">
                        {isAr ? 'التفسير، الآية' : 'Tafsir (in Arabic), verse'} {activeTafsirVerse.verseNumber}
                      </span>
                    </div>
                    <QuranText kind="tafsir" source={tafsir} sura={verseSurahOf(activeTafsirVerse)} aya={activeTafsirVerse.verseNumber} />
                  </div>
                )}
              </div>
            )}

            {/* Bottom Sura Pages indicator */}
            <div className="w-full flex items-center justify-between border-t border-border-custom/30 pt-6 mt-12 text-[10px] font-bold text-text-secondary font-mono" id="mushaf-footer">
              {viewMode === 'surah' && (
                <>
                  <span>PAGE {selectedSurah?.pages?.[0] || 1}</span>
                  <span className="arabic-text">{isAr ? 'صدق الله العظيم' : 'Sadaqallahul-Azim'}</span>
                  <span>SURAH {selectedSurahNum}</span>
                </>
              )}
              {viewMode === 'juz' && selectedJuzInfo && (
                <>
                  <span>{selectedJuzInfo.surahNameAr}</span>
                  <span className="arabic-text">{isAr ? 'صدق الله العظيم' : 'Sadaqallahul-Azim'}</span>
                  <span>{isAr ? selectedJuzInfo.nameAr : `Juz ${selectedJuzNum}`}</span>
                </>
              )}
              {viewMode === 'page' && (
                <>
                  <span>PAGE {selectedPageNum}</span>
                  <span className="arabic-text">{isAr ? 'صدق الله العظيم' : 'Sadaqallahul-Azim'}</span>
                  <span>{isAr ? `صفحة ${selectedPageNum}` : `Page ${selectedPageNum}`}</span>
                </>
              )}
            </div>

            {/* Mode-aware Previous / Next navigation */}
            <div className="w-full flex items-center justify-between gap-2 pt-5 mt-8 border-t border-border-custom/30" id="reading-nav">
              <button
                onClick={() => {
                  if (viewMode === 'surah') setSelectedSurahNum((s) => Math.max(1, s - 1));
                  else if (viewMode === 'juz') setSelectedJuzNum((j) => Math.max(1, j - 1));
                  else setSelectedPageNum((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0 });
                }}
                disabled={
                  viewMode === 'surah'
                    ? selectedSurahNum <= 1
                    : viewMode === 'juz'
                      ? selectedJuzNum <= 1
                      : selectedPageNum <= 1
                }
                className="flex items-center gap-1.5 rounded-full bg-surface border border-border-custom px-5 py-2.5 text-xs font-bold text-text-secondary hover:text-text-primary transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                id="btn-reading-prev"
              >
                <ChevronRight className="h-4 w-4" />
                {isAr ? 'السابقة' : 'Previous'}
              </button>

              <span className="text-[11px] font-mono font-bold text-text-secondary select-none" id="reading-nav-indicator">
                {viewMode === 'surah'
                  ? `${isAr ? 'سورة' : 'Surah'} ${selectedSurahNum} / ${chapters.length || 114}`
                  : viewMode === 'juz'
                    ? `${isAr ? 'جزء' : 'Juz'} ${selectedJuzNum} / ${JUZ_INFO.length}`
                    : `${selectedPageNum} / ${TOTAL_PAGES}`}
              </span>

              <button
                onClick={() => {
                  if (viewMode === 'surah') setSelectedSurahNum((s) => Math.min(chapters.length || 114, s + 1));
                  else if (viewMode === 'juz') setSelectedJuzNum((j) => Math.min(JUZ_INFO.length, j + 1));
                  else setSelectedPageNum((p) => Math.min(TOTAL_PAGES, p + 1));
                  window.scrollTo({ top: 0 });
                }}
                disabled={
                  viewMode === 'surah'
                    ? selectedSurahNum >= (chapters.length || 114)
                    : viewMode === 'juz'
                      ? selectedJuzNum >= JUZ_INFO.length
                      : selectedPageNum >= TOTAL_PAGES
                }
                className="flex items-center gap-1.5 rounded-full bg-surface border border-border-custom px-5 py-2.5 text-xs font-bold text-text-secondary hover:text-text-primary transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                id="btn-reading-next"
              >
                {isAr ? 'التالية' : 'Next'}
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>

            {inPortion && wird && <PortionBar page={selectedPageNum} portion={wird} />}

          </div>

        </div>

        {/* Mobile Drawer Backdrop */}
        {showSidebar && (
          <div 
            className="fixed inset-0 bg-black/40 z-40 lg:hidden backdrop-blur-xs transition-opacity duration-300 animate-fade-in" 
            onClick={() => setShowSidebar(false)} 
            id="sidebar-backdrop"
          />
        )}

        {/* Right Index & Global Search Sidebar Panel (col-span 4) */}
        <div 
          className={showSidebar
            ? "lg:col-span-4 flex flex-col gap-4 order-1 lg:order-2 bg-surface status-strip max-lg:fixed max-lg:top-0 max-lg:right-0 max-lg:h-dvh max-lg:w-full max-lg:z-50 max-lg:p-5 max-lg:pt-[calc(1.25rem+var(--zad-inset-top))] max-lg:pb-[calc(1.25rem+var(--zad-inset-bottom))] transition-transform duration-300 translate-x-0"
            : "lg:col-span-4 flex flex-col gap-4 order-1 lg:order-2 bg-surface status-strip max-lg:fixed max-lg:top-0 max-lg:right-0 max-lg:h-dvh max-lg:w-full max-lg:z-50 max-lg:p-5 max-lg:pt-[calc(1.25rem+var(--zad-inset-top))] max-lg:pb-[calc(1.25rem+var(--zad-inset-bottom))] transition-transform duration-300 translate-x-full lg:hidden pointer-events-none lg:pointer-events-auto"
          } 
          id="quran-sidebar"
        >
          
          {/* Index Header */}
          <div className="flex flex-col gap-4" id="sidebar-header">
            <div className="flex items-center justify-between gap-2" id="sidebar-header-title-row">
              <button
                onClick={() => setShowSidebar(false)}
                className="lg:hidden flex h-10 w-10 items-center justify-center rounded-full bg-surface-muted text-text-primary active-press cursor-pointer"
                title="إغلاق الفهرس"
                aria-label="إغلاق"
                id="btn-close-sidebar-mobile"
              >
                <X className="h-5 w-5" />
              </button>
              <h3 className="arabic-text text-lg font-extrabold text-text-primary">مصحف زاد المعرفة</h3>
            </div>

            {/* Tabs: index / verse search / bookmarks */}
            <div className="flex border-b border-border-custom" id="sidebar-tabs" role="tablist">
              {([
                ['index', 'الفهرس'],
                ['verses', 'بحث في الآيات'],
                ['bookmarks', `العلامات${bookmarks.length ? ` (${bookmarks.length})` : ''}`],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  role="tab"
                  aria-selected={sidebarTab === id}
                  onClick={() => setSidebarTab(id)}
                  className={`arabic-text relative flex-1 px-2 py-3 text-xs font-bold transition-colors cursor-pointer ${
                    sidebarTab === id ? 'text-primary' : 'text-text-secondary hover:text-text-primary'
                  }`}
                  id={`sidebar-tab-${id}`}
                >
                  {label}
                  {sidebarTab === id && <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-primary" />}
                </button>
              ))}
            </div>

            {/* Search box (surah index or verse text) */}
            <div className={`relative w-full ${sidebarTab === 'bookmarks' ? 'hidden' : ''}`} id="search-surah-wrapper">
              <Search className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-text-secondary" />
              <input
                type="text"
                enterKeyHint="search"
                placeholder={sidebarTab === 'verses' ? 'ابحث في نص القرآن أو اكتب 2:255' : 'ابحث عن سورة بالاسم أو رقمها'}
                value={quranSearchQuery}
                onChange={(e) => setQuranSearchQuery(e.target.value)}
                className="arabic-text h-12 w-full rounded-2xl border border-border-custom bg-surface-muted/60 pr-12 pl-11 text-right text-sm font-medium transition-colors focus:border-primary focus:bg-surface focus:outline-none"
                id="search-surah-input"
              />
              {quranSearchQuery && (
                <button
                  onClick={() => setQuranSearchQuery('')}
                  className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-text-secondary hover:bg-surface-muted cursor-pointer"
                  aria-label="مسح البحث"
                  id="btn-clear-search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Verse text search results */}
          {sidebarTab === 'verses' && (
            <div className="flex flex-col gap-2 overflow-y-auto lg:max-h-[500px] max-lg:flex-1 max-lg:min-h-0 pr-1" id="sidebar-verse-results">
              {verseRef && (
                <button
                  onClick={() => goToVerse(verseRef.surah, verseRef.verse)}
                  className="w-full rounded-2xl border border-primary/30 bg-primary/10 p-4 text-right cursor-pointer active-press"
                  id="verse-ref-jump"
                >
                  <span className="arabic-text text-sm font-black text-primary">
                    اذهب إلى سورة {verseRef.name} – آية {verseRef.verse}
                  </span>
                </button>
              )}
              {!verseRef && quranSearchQuery.trim().length < 2 && (
                <p className="arabic-text text-xs font-semibold text-text-secondary text-center py-6">
                  اكتب كلمة أو جزءًا من آية للبحث في نص القرآن.
                </p>
              )}
              {searchingVerses && (
                <div className="flex justify-center py-6">
                  <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-primary" />
                </div>
              )}
              {searchFailed && (
                <p className="arabic-text text-xs font-semibold text-red-500 text-center py-4">
                  تعذّر البحث. حاول مرة أخرى.
                </p>
              )}
              {!searchingVerses && !searchFailed && !verseRef && quranSearchQuery.trim().length >= 2 && verseResults.length === 0 && (
                <p className="arabic-text text-xs font-semibold text-text-secondary text-center py-6">لا توجد نتائج.</p>
              )}
              {verseResults.length > 0 && (
                <p className="arabic-text px-1 text-[11px] font-bold text-text-secondary">
                  {verseResults.length} نتيجة
                </p>
              )}
              {verseResults.slice(0, shownResults).map((r) => {
                const [sn, vn] = r.verseKey.split(':').map(Number);
                const ch = chapters.find((x) => x.id === sn);
                return (
                  <button
                    key={r.verseKey}
                    onClick={() => goToVerse(sn, vn)}
                    className="w-full rounded-2xl border border-border-custom/60 bg-surface p-4 text-right shadow-sm hover:border-primary/40 cursor-pointer active-press"
                    id={`verse-result-${sn}-${vn}`}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="rounded-full bg-primary/10 px-2.5 py-1 font-sans text-[11px] font-extrabold text-primary">
                        {sn}:{vn}
                      </span>
                      <span className="arabic-text text-xs font-black text-text-primary">سورة {ch?.nameArabic ?? sn}</span>
                    </div>
                    <span className="quran-text block text-xl leading-[2.1] text-text-primary line-clamp-4" dir="rtl">
                      {r.textUthmani}
                    </span>
                  </button>
                );
              })}
              {verseResults.length > shownResults && (
                <button
                  onClick={() => setShownResults((n) => n + RESULTS_STEP)}
                  className="arabic-text rounded-2xl border border-border-custom py-3 text-xs font-bold text-primary hover:bg-surface-muted cursor-pointer"
                  id="more-verse-results"
                >
                  عرض المزيد
                </button>
              )}
            </div>
          )}

          {/* Bookmarks list */}
          {sidebarTab === 'bookmarks' && (
            <div className="flex flex-col gap-2 overflow-y-auto lg:max-h-[500px] max-lg:flex-1 max-lg:min-h-0 pr-1" id="sidebar-bookmarks">
              {bookmarks.length === 0 && (
                <p className="arabic-text text-xs font-semibold text-text-secondary text-center py-8 leading-loose">
                  لا توجد علامات بعد.<br />اضغط على أيقونة العلامة بجانب أي آية لحفظها هنا.
                </p>
              )}
              {bookmarks.map((b) => {
                const ch = chapters.find((x) => x.id === b.surahNumber);
                return (
                  <div
                    key={`${b.surahNumber}:${b.verseNumber}`}
                    className="flex items-start gap-2 rounded-2xl border border-border-custom/60 bg-surface p-4 shadow-sm"
                    id={`bookmark-${b.surahNumber}-${b.verseNumber}`}
                  >
                    <button
                      onClick={() => removeBookmark(b)}
                      className="mt-0.5 shrink-0 rounded-full p-1.5 text-text-secondary hover:text-red-500 hover:bg-surface-muted cursor-pointer"
                      aria-label="حذف العلامة"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => goToVerse(b.surahNumber, b.verseNumber)}
                      className="min-w-0 flex-1 text-right cursor-pointer"
                    >
                      <span className="arabic-text mb-1 block text-[11px] font-black text-primary">
                        سورة {ch?.nameArabic ?? b.surahNumber} – آية {b.verseNumber}
                      </span>
                      <span className="quran-text block text-xl leading-[2.1] text-text-primary line-clamp-2" dir="rtl">{b.text}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Sidebar scrollable container */}
          <div className={`flex flex-col gap-2 overflow-y-auto lg:max-h-[500px] max-lg:flex-1 max-lg:min-h-0 pr-1 ${sidebarTab === 'index' ? '' : 'hidden'}`} id="sidebar-scrollable-content">
            
            {/* 1. Surah index display (only in surah mode) */}
            {viewMode === 'surah' && (
              <>
                {loadingChapters ? (
                  <div className="flex flex-col items-center justify-center py-10" id="chapters-loader">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary" />
                  </div>
                ) : (
                  filteredChapters.map((surah) => {
                    const isActive = selectedSurahNum === surah.id;
                    return (
                      <button
                        key={surah.id}
                        onClick={() => { setSelectedSurahNum(surah.id); closeSidebarOnMobile(); }}
                        className={`w-full p-3.5 rounded-2xl flex items-center justify-between transition-all border text-right cursor-pointer active-press ${
                          isActive 
                            ? 'bg-primary border-primary text-white shadow-md' 
                            : 'bg-surface border-border-custom/50 text-text-primary hover:border-primary/20 hover:bg-surface-muted/30'
                        }`}
                        id={`surah-btn-${surah.id}`}
                      >
                        <div className="text-left" id={`surah-left-${surah.id}`}>
                          <span className={`arabic-text text-[10px] font-bold block ${isActive ? 'text-white/90' : 'text-text-secondary'}`}>
                            {isAr ? versesLabelAr(surah.versesCount) : `${surah.versesCount} Verses`}
                          </span>
                          <span className={`text-[9px] font-sans font-bold block ${isActive ? 'text-white/80' : 'text-text-secondary/70'}`}>
                            {surah.revelationPlace === 'makkah' ? 'MECCAN' : 'MEDINAN'}
                          </span>
                        </div>

                        <div className="flex items-center gap-3" id={`surah-right-${surah.id}`}>
                          <div className="text-right" id={`surah-meta-${surah.id}`}>
                            <span className="arabic-text font-black text-sm block">
                              {surah.nameArabic}
                            </span>
                            <span className={`text-[10px] font-sans font-bold block ${isActive ? 'text-white/90' : 'text-text-secondary'}`}>
                              {surah.nameSimple}
                            </span>
                          </div>

                          <div className={`flex h-9 w-9 items-center justify-center rounded-xl font-sans font-extrabold text-xs ${
                            isActive ? 'bg-white/20 text-white' : 'bg-surface-muted text-primary border border-border-custom'
                          }`} id={`surah-number-${surah.id}`}>
                            {surah.id}
                          </div>
                        </div>

                      </button>
                    );
                  })
                )}

                {filteredChapters.length === 0 && !loadingChapters && (
                  <p className="arabic-text text-xs font-semibold text-text-secondary text-center py-6">
                    لا توجد سور مطابقة لاسم بحثك.
                  </p>
                )}
              </>
            )}

            {/* 2. Juz list display (only in juz mode) */}
            {viewMode === 'juz' && (
              <>
                {loadingJuzs ? (
                  <div className="flex flex-col items-center justify-center py-10">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary" />
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2" id="juz-list-grid">
                    {JUZ_INFO.map((juz) => {
                      const isActive = selectedJuzNum === juz.juzNumber;
                      return (
                        <button
                          key={juz.juzNumber}
                          onClick={() => { setSelectedJuzNum(juz.juzNumber); closeSidebarOnMobile(); }}
                          className={`w-full p-3 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all border text-center cursor-pointer active-press ${
                            isActive 
                              ? 'bg-primary border-primary text-white shadow-md' 
                              : 'bg-surface border-border-custom/50 text-text-primary hover:border-primary/20 hover:bg-surface-muted/30'
                          }`}
                          id={`juz-btn-${juz.juzNumber}`}
                        >
                          <span className="arabic-text font-black text-sm">{juz.nameAr}</span>
                          <span className={`text-[10px] font-sans font-bold ${isActive ? 'text-white/80' : 'text-text-secondary'}`}>
                            {isAr ? 'الجزء' : 'Juz'} {juz.juzNumber}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {/* 3. Page navigator display (only in page mode) */}
            {viewMode === 'page' && (
              <div className="flex flex-col gap-4" id="page-navigator-block">
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={TOTAL_PAGES}
                    value={pageInput}
                    onChange={(e) => setPageInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        const p = parseInt(pageInput);
                        if (p >= 1 && p <= TOTAL_PAGES) { setSelectedPageNum(p); closeSidebarOnMobile(); }
                      }
                    }}
                    placeholder={isAr ? `رقم الصفحة (1-${TOTAL_PAGES})` : `Page number (1-${TOTAL_PAGES})`}
                    className="arabic-text text-xs flex-1 rounded-full border border-border-custom bg-surface py-2.5 px-4 focus:outline-none focus:border-primary transition-colors text-center font-bold"
                    id="page-input"
                  />
                  <button
                    onClick={() => {
                      const p = parseInt(pageInput);
                      if (p >= 1 && p <= TOTAL_PAGES) { setSelectedPageNum(p); closeSidebarOnMobile(); }
                    }}
                    className="rounded-full bg-primary text-white px-5 py-2.5 text-xs font-bold hover:bg-primary-hover transition-colors cursor-pointer"
                    id="btn-go-page"
                  >
                    {isAr ? 'اذهب' : 'Go'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={() => setSelectedPageNum((p) => Math.max(1, p - 1))}
                    disabled={selectedPageNum <= 1}
                    className="flex items-center gap-1 rounded-full bg-surface border border-border-custom px-4 py-2 text-xs font-bold text-text-secondary hover:text-text-primary transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                    {isAr ? 'السابقة' : 'Previous'}
                  </button>
                  <span className="text-[10px] font-mono font-bold text-text-secondary">
                    {selectedPageNum} / {TOTAL_PAGES}
                  </span>
                  <button
                    onClick={() => setSelectedPageNum((p) => Math.min(TOTAL_PAGES, p + 1))}
                    disabled={selectedPageNum >= TOTAL_PAGES}
                    className="flex items-center gap-1 rounded-full bg-surface border border-border-custom px-4 py-2 text-xs font-bold text-text-secondary hover:text-text-primary transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isAr ? 'التالية' : 'Next'}
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

          </div>

        </div>

      </div>

      {/* Back to Top FAB */}
      {showBackToTop && (
        <button
          onClick={scrollToTop}
          className={`fixed ${playingAudio ? 'bottom-[calc(9.5rem+var(--zad-inset-bottom))]' : 'bottom-[calc(5.5rem+var(--zad-inset-bottom))]'} md:bottom-6 right-4 md:right-6 lg:bottom-10 lg:right-10 p-3 rounded-full bg-primary text-white shadow-lg hover:bg-primary-hover hover:scale-105 transition-all z-50 animate-fade-in flex items-center justify-center group`}
          title={isAr ? 'العودة للأعلى' : 'Back to top'}
          id="btn-back-to-top"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
      )}
    </div>
  );
};
