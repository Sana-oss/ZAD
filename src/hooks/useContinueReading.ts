import { useApp } from '../context/AppContext';

/** Opens the Quran where the reader stopped, or at Al-Fatihah on a fresh install. */
export function useContinueReading(): () => void {
  const { settings, setActiveTab, setQuranContinueTarget } = useApp();
  return () => {
    setActiveTab('quran');
    setQuranContinueTarget({
      surahNumber: settings.quranProgress?.surahNumber ?? 1,
      verseNumber: settings.quranProgress?.verseNumber ?? 1,
    });
  };
}
