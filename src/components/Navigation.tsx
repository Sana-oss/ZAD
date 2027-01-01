import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Sun, Moon, Search, BookOpen, Compass, Settings, Home, Book } from 'lucide-react';
import { ZadMark } from './ZadMark';

export const Navigation: React.FC = () => {
  const { activeTab, setActiveTab, settings, updateSettings, setActiveCategory } = useApp();
  const [profileOpen, setProfileOpen] = useState(false);

  // Reading order: the page is dir="rtl", so the first item sits rightmost.
  const navItems = [
    { id: 'home', labelAr: 'الرئيسية', labelEn: 'Home', icon: Home },
    { id: 'adhkar', labelAr: 'الأذكار', labelEn: 'Adhkar', icon: Book },
    { id: 'quran', labelAr: 'القرآن', labelEn: 'Quran', icon: BookOpen },
    { id: 'prayer', labelAr: 'الصلاة', labelEn: 'Prayer', icon: Compass },
    { id: 'hadith', labelAr: 'الحديث', labelEn: 'Hadith', icon: BookOpen },
    { id: 'settings', labelAr: 'الإعدادات', labelEn: 'Settings', icon: Settings },
  ] as const;

  const isAr = settings.language === 'ar';

  /** Pages without a large title of their own are named in the header. */
  const title = {
    home: isAr ? 'السلام عليكم' : 'As-salamu alaykum',
    prayer: isAr ? 'مواقيت الصلاة' : 'Prayer times',
    adhkar: isAr ? 'الأذكار' : 'Adhkar',
  }[activeTab as string];

  const today = new Date();
  const locale = isAr ? 'ar' : 'en';
  const weekday = today.toLocaleDateString(locale, { weekday: 'long' });
  const hijriDate = today.toLocaleDateString(`${locale}-u-ca-islamic-umalqura-nu-latn`, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const handleTabChange = (tab: typeof activeTab) => {
    setActiveTab(tab);
    setActiveCategory(null); // Reset deep linked category
    // Covers re-tapping the current tab; switching tabs is handled in App.
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {/* Desktop Header */}
      <header className="sticky top-0 z-40 w-full pt-safe bg-hero text-white transition-colors duration-200" id="desktop-header">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          
          {/* Brand and navigation, at the start of the line */}
          <div className="flex items-center gap-8" id="header-right-nav">
            {/* Brand Logo */}
            <button
              onClick={() => handleTabChange('home')}
              className="flex items-center gap-3 group rounded-xl text-start"
              id="brand-logo-btn"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f6efdf] text-[#2f4f37] transition-transform group-hover:scale-105 active:scale-95" id="brand-badge">
                <ZadMark className="h-7 w-7" />
              </div>
              <div className="arabic-text flex flex-col items-start" id="brand-text">
                {title ? (
                  <>
                    <span className="text-base font-bold leading-snug">{title}</span>
                    <span className="text-xs leading-snug text-white/75" id="hijri-date-header">
                      {weekday}{isAr ? '، ' : ', '}{hijriDate}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-base font-bold leading-snug">{isAr ? 'زاد' : 'ZAD'}</span>
                    <span className="text-xs leading-snug text-white/75">زاد المعرفة</span>
                  </>
                )}
              </div>
            </button>

            <nav className="hidden md:flex items-center gap-6" id="desktop-nav" aria-label={isAr ? 'التنقل الرئيسي' : 'Main navigation'}>
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleTabChange(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative py-2 text-sm font-medium transition-colors hover:text-white ${
                      isActive ? 'text-white font-semibold' : 'text-white/75'
                    }`}
                    id={`nav-link-${item.id}`}
                  >
                    {isAr ? item.labelAr : item.labelEn}
                    {isActive && (
                      <span className="absolute bottom-0 left-0 h-0.5 w-full bg-[#d9a02f] rounded-full transition-all" id={`nav-active-bar-${item.id}`} />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Settings, theme and search */}
          <div className="flex items-center gap-1" id="header-left-actions">
            <button
              onClick={() => handleTabChange('settings')}
              aria-current={activeTab === 'settings' ? 'page' : undefined}
              className={`rounded-full p-2.5 transition-all hover:bg-white/10 active:scale-95 ${activeTab === 'settings' ? 'bg-white/15 text-white' : 'text-white/80'}`}
              aria-label={isAr ? 'الإعدادات' : 'Settings'}
              id="btn-profile"
            >
              <Settings className="h-5 w-5" />
            </button>
            
            <button
              onClick={() => {
                updateSettings({ theme: settings.theme === 'light' ? 'dark' : 'light' });
              }}
              className="rounded-full p-2.5 text-white/80 hover:bg-white/10 transition-all active:scale-95"
              aria-label={settings.theme === 'light' ? (isAr ? 'تفعيل الوضع الداكن' : 'Switch to dark mode') : (isAr ? 'تفعيل الوضع الفاتح' : 'Switch to light mode')}
              id="btn-theme-toggle"
            >
              {settings.theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            </button>
            
            <button
              onClick={() => handleTabChange('adhkar')}
              className="rounded-full p-2.5 text-white/80 hover:bg-white/10 transition-all active:scale-95 md:flex hidden"
              aria-label={isAr ? 'البحث في الأذكار' : 'Search adhkar'}
              id="btn-search-trigger"
            >
              <Search className="h-5 w-5" />
            </button>
          </div>

        </div>
      </header>

      {/* Mobile Bottom Navigation: the settings are in the header */}
      <nav className="fixed bottom-0 left-0 z-40 md:hidden flex h-[calc(4rem+var(--zad-inset-bottom))] w-full border-t border-border-custom bg-surface/95 backdrop-blur-md pb-safe" id="mobile-bottom-nav" aria-label={isAr ? 'التنقل الرئيسي' : 'Main navigation'}>
        <div className="flex w-full items-center justify-around px-2">
          {navItems.filter((item) => item.id !== 'settings').map((item) => {
            const isActive = activeTab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => handleTabChange(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 py-1 px-3 transition-colors ${
                  isActive ? 'text-primary' : 'text-text-secondary'
                }`}
                id={`mobile-nav-btn-${item.id}`}
              >
                <Icon className={`h-5 w-5 transition-transform ${isActive ? 'scale-110' : ''}`} />
                <span className="text-[11px] font-medium arabic-text">
                  {isAr ? item.labelAr : item.labelEn}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
