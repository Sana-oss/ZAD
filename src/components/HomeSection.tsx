import React from 'react';
import { useApp } from '../context/AppContext';
import { isEidTakbeerTime } from '../services/eid';
import { DailyCard } from './DailyCard';
import { EidTakbeerCard } from './EidTakbeerCard';
import { HomeShortcuts } from './HomeShortcuts';
import { NextPrayerHero } from './NextPrayerHero';
import { KhatmaCard } from './khatma/KhatmaCard';
import { QuranProgressCard } from './QuranProgressCard';
import { StatsSection } from './StatsSection';
import { useNextPrayer } from '../hooks/useNextPrayer';

export const HomeSection: React.FC = () => {
  const { settings } = useApp();
  const nextPrayer = useNextPrayer();
  const eidNow = isEidTakbeerTime(settings);

  return (
    <div id="home-dashboard">
      <NextPrayerHero {...nextPrayer} />
      <div className="mx-auto flex max-w-5xl flex-col gap-3.5 px-4 sm:gap-5 sm:px-6">
        <HomeShortcuts />
        {eidNow && <EidTakbeerCard />}
        <div className="grid items-start gap-3.5 sm:gap-5 lg:grid-cols-[3fr_2fr]">
          <DailyCard />
          <div className="flex flex-col gap-3.5 sm:gap-5">
            <KhatmaCard />
            {!settings.khatma && <QuranProgressCard />}
            <StatsSection />
          </div>
        </div>
      </div>
    </div>
  );
};
