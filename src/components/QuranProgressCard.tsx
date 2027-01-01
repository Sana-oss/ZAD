import React from 'react';
import { useApp } from '../context/AppContext';
import { useContinueReading } from '../hooks/useContinueReading';
import { getSurahNameAr } from '../services/quranService';

export const QuranProgressCard: React.FC = () => {
  const { settings } = useApp();
  const continueReading = useContinueReading();

  const isAr = settings.language === 'ar';
  const progress = settings.quranProgress;
  const percentage = progress?.progressPercentage ?? 0;

  return (
    <section
      className="flex items-center gap-4 rounded-3xl border border-border-custom bg-surface p-5"
      dir={isAr ? 'rtl' : 'ltr'}
      id="quran-progress-card"
    >
      <div className="source-text min-w-0 flex-1">
        <h2 className="font-bold text-text-primary">{isAr ? 'وردك من القرآن' : 'Your Quran reading'}</h2>
        <p className="text-xs text-text-secondary">
          {progress
            ? isAr
              ? `سورة ${getSurahNameAr(progress.surahNumber)}، الآية ${progress.verseNumber} · ${percentage}%`
              : `Surah ${progress.surahNumber}, verse ${progress.verseNumber} · ${percentage}%`
            : isAr
              ? 'لم تبدأ القراءة بعد'
              : "You haven't started reading yet"}
        </p>
        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface-muted" id="progress-bar-bg">
          <div className="h-full rounded-full bg-primary" style={{ width: `${percentage}%` }} id="progress-bar-fill" />
        </div>
      </div>
      <button
        onClick={continueReading}
        className="source-text shrink-0 rounded-2xl bg-primary px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-hover active-press"
        id="btn-continue-reading"
      >
        {progress ? (isAr ? 'متابعة' : 'Continue') : isAr ? 'ابدأ' : 'Start'}
      </button>
    </section>
  );
};
