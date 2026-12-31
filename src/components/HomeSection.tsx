import React from 'react';
import { DailyCard } from './DailyCard';
import { HomeShortcuts } from './HomeShortcuts';
import { NextPrayerHero } from './NextPrayerHero';
import { QuranProgressCard } from './QuranProgressCard';
import { StatsSection } from './StatsSection';

export const HomeSection: React.FC = () => (
  <div id="home-dashboard">
    <NextPrayerHero />
    <div className="mx-auto flex max-w-5xl flex-col gap-3.5 px-4 sm:gap-5 sm:px-6">
      <HomeShortcuts />
      <div className="grid items-start gap-3.5 sm:gap-5 lg:grid-cols-[3fr_2fr]">
        <DailyCard />
        <div className="flex flex-col gap-3.5 sm:gap-5">
          <QuranProgressCard />
          <StatsSection />
        </div>
      </div>
    </div>
  </div>
);
