import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { AyaOfTheDay } from './AyaOfTheDay';
import { BenefitOfTheDay } from './BenefitOfTheDay';
import { HadithOfTheDay } from './HadithOfTheDay';

const TABS = [
  { id: 'aya', labelAr: 'آية', labelEn: 'Verse', Panel: AyaOfTheDay },
  { id: 'hadith', labelAr: 'حديث', labelEn: 'Hadith', Panel: HadithOfTheDay },
  { id: 'benefit', labelAr: 'فائدة', labelEn: 'Benefit', Panel: BenefitOfTheDay },
] as const;

/** A verse, a hadith and a benefit for the day, one at a time. */
export const DailyCard: React.FC = () => {
  const { settings } = useApp();
  const isAr = settings.language === 'ar';
  const [active, setActive] = useState<(typeof TABS)[number]['id']>('aya');
  const { Panel } = TABS.find((tab) => tab.id === active)!;

  return (
    <section
      className="rounded-3xl border border-border-custom bg-surface p-5"
      dir={isAr ? 'rtl' : 'ltr'}
      aria-labelledby="daily-card-title"
      id="daily-card"
    >
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="source-text font-bold text-text-primary" id="daily-card-title">
          {isAr ? 'زادك اليوم' : 'Today'}
        </h2>
        <div className="flex rounded-xl bg-surface-muted p-1" role="group" aria-labelledby="daily-card-title">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActive(tab.id)}
              aria-pressed={active === tab.id}
              className={`source-text rounded-lg px-3.5 py-1 text-xs transition-colors ${
                active === tab.id ? 'bg-surface font-bold text-primary shadow-sm dark:text-white' : 'text-text-secondary hover:text-text-primary'
              }`}
              id={`daily-tab-${tab.id}`}
            >
              {isAr ? tab.labelAr : tab.labelEn}
            </button>
          ))}
        </div>
      </div>
      <Panel />
    </section>
  );
};
