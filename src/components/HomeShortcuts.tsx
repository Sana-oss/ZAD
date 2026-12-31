import React from 'react';
import { BookOpen, Compass, LucideIcon, Moon, Feather, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { calculateQibla } from '../services/qiblaService';
import { getSurahNameAr } from '../services/quranService';
import { useContinueReading } from '../hooks/useContinueReading';

export const HomeShortcuts: React.FC = () => {
  const { settings, setActiveTab, setActiveCategory } = useApp();
  const continueReading = useContinueReading();
  const isAr = settings.language === 'ar';

  const hour = new Date().getHours();
  const category = hour >= 3 && hour < 15 ? 'morning' : 'evening';
  const adhkarDone = settings.adhkarCompletedToday[category] === true;
  const progress = settings.quranProgress;
  const location = settings.prayerLocation;

  const openQibla = () => {
    setActiveTab('prayer');
    // After the tab has opened at its top.
    setTimeout(() => {
      document.getElementById('qibla-calculation-panel')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const shortcuts: { id: string; icon: LucideIcon; title: string; note: string; onClick: () => void }[] = [
    {
      id: 'adhkar',
      icon: category === 'morning' ? Sun : Moon,
      title: category === 'morning' ? (isAr ? 'أذكار الصباح' : 'Morning') : isAr ? 'أذكار المساء' : 'Evening',
      note: adhkarDone ? (isAr ? 'اكتملت' : 'Completed') : isAr ? 'ابدأ الآن' : 'Start now',
      onClick: () => {
        setActiveCategory(category);
        setActiveTab('adhkar');
      },
    },
    {
      id: 'quran',
      icon: BookOpen,
      title: progress ? (isAr ? 'متابعة القراءة' : 'Continue') : isAr ? 'القرآن' : 'Quran',
      note: progress
        ? isAr
          ? `${getSurahNameAr(progress.surahNumber)}، ${progress.verseNumber}`
          : `${progress.surahNumber}:${progress.verseNumber}`
        : isAr
          ? 'ابدأ القراءة'
          : 'Start reading',
      onClick: continueReading,
    },
    {
      id: 'qibla',
      icon: Compass,
      title: isAr ? 'القبلة' : 'Qibla',
      note: location
        ? `${Math.round(calculateQibla(location.latitude, location.longitude).bearing)}°`
        : isAr
          ? 'حدّد موقعك'
          : 'Set location',
      onClick: openQibla,
    },
    {
      id: 'hadith',
      icon: Feather,
      title: isAr ? 'الحديث' : 'Hadith',
      note: isAr ? 'المكتبة' : 'Library',
      onClick: () => setActiveTab('hadith'),
    },
  ];

  return (
    <nav
      className="relative -mt-8 grid grid-cols-4 gap-2 sm:gap-4"
      aria-label={isAr ? 'اختصارات' : 'Shortcuts'}
      id="home-shortcuts"
    >
      {shortcuts.map(({ id, icon: Icon, title, note, onClick }) => (
        <button
          key={id}
          onClick={onClick}
          className="source-text flex min-w-0 flex-col items-center rounded-2xl border border-border-custom bg-surface px-1 pb-2.5 pt-3 text-center transition-colors hover:border-primary/40 active-press"
          id={`shortcut-${id}`}
        >
          <span className="mb-1.5 grid h-10 w-10 place-items-center rounded-xl bg-surface-muted text-primary">
            <Icon className="h-5 w-5" />
          </span>
          <span className="text-xs font-bold text-text-primary">{title}</span>
          <span className="text-[11px] text-text-secondary">{note}</span>
        </button>
      ))}
    </nav>
  );
};
