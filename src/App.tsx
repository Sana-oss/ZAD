/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useLayoutEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navigation } from './components/Navigation';
import { HomeSection } from './components/HomeSection';
import { AdhkarListPage } from './components/AdhkarListPage';
import { QuranSection } from './components/QuranSection';
import { HadithSection } from './components/HadithSection';
import { PremiumQuotesSection } from './components/PremiumQuotesSection';
import { PrayerSection } from './components/PrayerSection';
import { SettingsSection } from './components/SettingsSection';
import { ContentSources } from './components/content/ContentSources';
import { Footer } from './components/Footer';
import { AudioPlayer } from './components/AudioPlayer';
import { useAdhanScheduler } from './hooks/useAdhanScheduler';
import { useNativePrayerNotifications } from './hooks/useNativePrayerNotifications';

/** Pages that show their title in the header instead of a heading of their own. */
const PAGE_TITLES: Partial<Record<string, Record<'ar' | 'en', string>>> = {
  home: { ar: 'زاد', en: 'ZAD' },
  prayer: { ar: 'مواقيت الصلاة', en: 'Prayer times' },
  adhkar: { ar: 'الأذكار', en: 'Adhkar' },
};

const AppContent: React.FC = () => {
  const { activeTab, settings } = useApp();
  useAdhanScheduler();
  useNativePrayerNotifications();

  // Every tab opens at its top. Instant and before paint: a smooth scroll gets
  // cut short when the new tab's height differs. Runs ahead of the sections'
  // own effects, so "continue reading" can still scroll to its verse.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeTab]);

  const renderActiveSection = () => {
    switch (activeTab) {
      case 'home':
        return <HomeSection />;
      case 'adhkar':
        return <AdhkarListPage />;
      case 'quran':
        return <QuranSection />;
      case 'hadith':
        return (
          <>
            <HadithSection />
            <PremiumQuotesSection embedded />
          </>
        );
      case 'prayer':
        return <PrayerSection />;
      case 'settings':
        return <SettingsSection />;
      case 'sources':
        return <ContentSources />;
      default:
        return <HomeSection />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between pb-[calc(4rem+var(--zad-inset-bottom))] md:pb-0 transition-colors duration-200" id="app-shell">
      <div>
        <Navigation />
        <main className="relative flex-grow overflow-x-clip" id="main-content">
          {PAGE_TITLES[activeTab] && <h1 className="sr-only">{PAGE_TITLES[activeTab]![settings.language]}</h1>}
          {renderActiveSection()}
        </main>
      </div>
      <Footer />
      <AudioPlayer />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
