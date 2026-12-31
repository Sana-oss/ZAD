import React, { useEffect, useState, useCallback } from 'react';
import { BOOK_FACETS, GRADE_FACETS, hadithService, HadithTag } from '../services/HadithService';
import { hadithShareText } from '../services/content/attribution';
import { Hadith } from '../types';
import { useApp } from '../context/AppContext';
import { BookOpen, Search, Filter, X, Heart, Share2, Copy, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { HadithView } from './content/HadithView';

export const HadithSection: React.FC = () => {
  const [hadiths, setHadiths] = useState<Hadith[]>([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [failed, setFailed] = useState(false);
  const [viewMode, setViewMode] = useState<'all' | 'favorites'>('all');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  // Filter states
  const [selectedBook, setSelectedBook] = useState<string>('');
  const [selectedGrade, setSelectedGrade] = useState<string>('');
  const [selectedTag, setSelectedTag] = useState<string>('');
  const [tags, setTags] = useState<HadithTag[]>([]);
  
  const { settings, toggleFavoriteHadith, isFavoriteHadith, openHadithId, setOpenHadithId } = useApp();
  const [openHadith, setOpenHadith] = useState<Hadith | null>(null);
  const isAr = settings.language === 'ar';

  useEffect(() => {
    let active = true;
    setOpenHadith(null);
    if (openHadithId) {
      hadithService.getById(openHadithId, settings.language).then(
        (h) => active && setOpenHadith(h),
        (err) => console.error(`Could not load hadith ${openHadithId}:`, err)
      );
    }
    return () => {
      active = false;
    };
  }, [openHadithId, settings.language]);

  useEffect(() => {
    hadithService.getTags(settings.language).then(setTags, () => setTags([]));
  }, [settings.language]);

  useEffect(() => {
    let active = true;
    const loadHadiths = async () => {
      setLoading(true);
      setFailed(false);
      try {
        const filtered = await hadithService.searchAndFilter(
          { query: searchQuery, book: selectedBook, grade: selectedGrade, tag: selectedTag },
          settings.language
        );
        if (!active) return;
        setHadiths(viewMode === 'favorites' ? filtered.filter((h) => isFavoriteHadith(h.id)) : filtered);
      } catch (err) {
        console.error('Could not load hadiths:', err);
        if (active) setFailed(true);
      } finally {
        if (active) setLoading(false);
      }
    };

    const timer = setTimeout(loadHadiths, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
    // Favourites only change the list in the favourites view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, selectedBook, selectedGrade, selectedTag, viewMode, settings.language, viewMode === 'favorites' && settings.favoriteHadiths]);

  // Reset currentIndex whenever filters, viewMode, or search change
  useEffect(() => {
    setCurrentIndex(0);
  }, [searchQuery, selectedBook, selectedGrade, selectedTag, viewMode, settings.language]);

  // Removing the last favourite in the list must not leave an empty card.
  useEffect(() => {
    setCurrentIndex((i) => Math.min(i, Math.max(0, hadiths.length - 1)));
  }, [hadiths.length]);

  // Keyboard navigation (Left/Right arrows)
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (hadiths.length === 0) return;
    if (e.key === 'ArrowLeft') {
      setCurrentIndex(prev => (prev + 1) % hadiths.length);
    } else if (e.key === 'ArrowRight') {
      setCurrentIndex(prev => (prev - 1 + hadiths.length) % hadiths.length);
    }
  }, [hadiths.length]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const handleShare = async (hadith: Hadith) => {
    const text = hadithShareText(hadith);
    if (navigator.share) {
      try {
        await navigator.share({
          title: isAr ? 'حديث شريف' : 'Hadith',
          text: text,
        });
      } catch (err) {
        console.error('Error sharing', err);
      }
    } else {
      navigator.clipboard.writeText(text);
    }
  };

  const handleCopy = async (hadith: Hadith) => {
    const text = hadithShareText(hadith);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(hadith.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error('Error copying', err);
    }
  };

  const activeHadith = hadiths[currentIndex];

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 relative overflow-hidden" id="hadith-root">
      
      {/* Header & Actions */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <div className="text-center md:text-start">
          <h1 className="arabic-text text-3xl font-black text-text-primary mb-2 flex items-center justify-center md:justify-start gap-3">
            <BookOpen className="h-8 w-8 text-primary" />
            {isAr ? 'الحديث الشريف' : 'Hadith Collection'}
          </h1>
          <p className="arabic-text text-sm text-text-secondary max-w-2xl mx-auto md:mx-0">
            {isAr ? 'أحاديث نبوية مع شروحها من موسوعة HadeethEnc.com' : 'Prophetic hadiths with explanations from HadeethEnc.com'}
          </p>
        </div>
        
        <button 
          onClick={() => setDrawerOpen(true)}
          className="flex items-center gap-2 bg-surface border border-border-custom px-4 py-2 rounded-xl shadow-sm hover:border-primary/50 transition-colors text-text-primary"
        >
          <Search className="w-4 h-4" />
          <span className="font-semibold">{isAr ? 'بحث وتصفية' : 'Search & Filter'}</span>
          <Filter className="w-4 h-4 ml-1" />
        </button>
      </div>

      {openHadith && (
        <section
          className="mb-8 rounded-3xl border border-primary/30 bg-surface p-6 shadow-sm"
          aria-label={isAr ? 'حديث التذكير' : 'Hadith of the reminder'}
          id="reminder-hadith"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="arabic-text text-sm font-bold text-primary">{isAr ? 'حديث التذكير' : 'Hadith of the reminder'}</h2>
            <button
              type="button"
              onClick={() => setOpenHadithId(null)}
              aria-label={isAr ? 'إغلاق' : 'Close'}
              className="p-2 text-text-secondary hover:text-primary"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <HadithView hadith={openHadith} />
        </section>
      )}

      {/* View Mode Segmented Controls */}
      <div className="flex justify-center mb-6">
        <div className="bg-surface border border-border-custom p-1 rounded-2xl flex gap-1">
          <button
            onClick={() => setViewMode('all')}
            className={`px-6 py-2 rounded-xl text-sm font-bold transition-all duration-200 ${
              viewMode === 'all'
                ? 'bg-primary text-white shadow-sm'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {isAr ? 'كل الأحاديث' : 'All Hadiths'}
          </button>
          <button
            onClick={() => setViewMode('favorites')}
            className={`px-6 py-2 rounded-xl text-sm font-bold transition-all duration-200 flex items-center gap-1.5 ${
              viewMode === 'favorites'
                ? 'bg-primary text-white shadow-sm'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <Heart className={`w-4 h-4 ${viewMode === 'favorites' ? 'fill-current' : ''}`} />
            {isAr ? 'المفضلة' : 'Favorites'}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-col gap-6">
        {loading ? (
           <div className="flex justify-center py-12">
             <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary" />
           </div>
        ) : failed ? (
          <p className="arabic-text text-center py-12 text-text-secondary font-medium" role="alert">
            {isAr ? 'تعذّر تحميل الأحاديث. تحقق من الاتصال ثم أعد فتح الصفحة.' : 'The hadiths could not be loaded. Check your connection and reopen this page.'}
          </p>
        ) : hadiths.length === 0 ? (
          <div className="text-center py-12 bg-surface rounded-3xl border border-border-custom shadow-sm flex flex-col items-center gap-3">
            {viewMode === 'favorites' ? (
              <>
                <Heart className="w-10 h-10 text-red-400 opacity-60 animate-pulse" />
                <p className="text-text-secondary font-medium">
                  {isAr ? 'لا توجد أحاديث في المفضلة بعد.' : 'No favorite Hadiths yet.'}
                </p>
                <p className="text-xs text-text-secondary max-w-xs opacity-75">
                  {isAr 
                    ? 'اضغط على أيقونة القلب على أي حديث لحفظه هنا.'
                    : 'Tap the heart icon on any Hadith to save it here.'}
                </p>
              </>
            ) : (
              <>
                <Search className="w-10 h-10 text-text-secondary opacity-50" />
                <p className="text-text-secondary font-medium">{isAr ? 'لم يتم العثور على أحاديث تطابق بحثك.' : 'No hadiths found matching your criteria.'}</p>
                <button 
                  onClick={() => { setSearchQuery(''); setSelectedBook(''); setSelectedTag(''); setSelectedGrade(''); }}
                  className="mt-2 text-primary hover:underline font-medium text-sm"
                >
                  {isAr ? 'مسح الفلاتر' : 'Clear Filters'}
                </button>
              </>
            )}
          </div>
        ) : (
          <>
            {/* Navigation Bar */}
            <div className="flex items-center justify-between gap-4 bg-surface border border-border-custom rounded-2xl p-3 shadow-sm">
              {/* Previous Button (RTL: points right) */}
              <button
                onClick={() => setCurrentIndex(prev => (prev + 1) % hadiths.length)}
                disabled={hadiths.length <= 1}
                className="flex items-center gap-1 px-4 py-2 rounded-xl bg-primary/5 text-primary hover:bg-primary/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed font-bold text-sm"
                title={isAr ? 'التالي' : 'Next'}
              >
                <ChevronRight className="h-5 w-5" />
                <span className="hidden sm:inline">{isAr ? 'التالي' : 'Next'}</span>
              </button>

              {/* Counter Badge */}
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-text-primary font-mono">
                  {isAr ? `[${currentIndex + 1} / ${hadiths.length}]` : `[${currentIndex + 1} / ${hadiths.length}]`}
                </span>
              </div>

              {/* Next Button (RTL: points left) */}
              <button
                onClick={() => setCurrentIndex(prev => (prev - 1 + hadiths.length) % hadiths.length)}
                disabled={hadiths.length <= 1}
                className="flex items-center gap-1 px-4 py-2 rounded-xl bg-primary/5 text-primary hover:bg-primary/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed font-bold text-sm"
                title={isAr ? 'السابق' : 'Previous'}
              >
                <span className="hidden sm:inline">{isAr ? 'السابق' : 'Previous'}</span>
                <ChevronLeft className="h-5 w-5" />
              </button>
            </div>

            {/* Single Active Hadith Card */}
            {activeHadith && (
              <div key={activeHadith.id} className="bg-surface rounded-3xl shadow-sm border border-border-custom transition-all duration-300 relative overflow-hidden flex flex-col">
                
                <div className="px-6 sm:px-8 py-6">
                  <HadithView hadith={activeHadith} large />
                </div>

                <div className="flex justify-end px-6 sm:px-8 pt-4 pb-6 border-t border-border-custom">
                  {/* Action Toolbar */}
                  <div className="flex items-center gap-2">
                    {/* Copy */}
                    <button 
                      onClick={() => handleCopy(activeHadith)}
                      className="p-2 text-text-secondary hover:text-primary hover:bg-primary/10 rounded-full transition-colors"
                      title={isAr ? 'نسخ' : 'Copy'}
                    >
                      {copiedId === activeHadith.id ? <Check className="w-5 h-5 text-emerald-500" /> : <Copy className="w-5 h-5" />}
                    </button>
                    {/* Share */}
                    <button 
                      onClick={() => handleShare(activeHadith)}
                      className="p-2 text-text-secondary hover:text-primary hover:bg-primary/10 rounded-full transition-colors"
                      title={isAr ? 'مشاركة' : 'Share'}
                    >
                      <Share2 className="w-5 h-5" />
                    </button>
                    {/* Favorite */}
                    <button 
                      onClick={() => toggleFavoriteHadith(activeHadith.id)}
                      className={`p-2 rounded-full transition-all duration-300 active:scale-90 ${isFavoriteHadith(activeHadith.id) ? 'text-red-500 bg-red-50 dark:bg-red-950/30' : 'text-text-secondary hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30'}`}
                      title={isAr ? 'المفضلة' : 'Favorite'}
                    >
                      <Heart className={`w-5 h-5 transition-transform ${isFavoriteHadith(activeHadith.id) ? 'fill-current transform scale-110' : ''}`} />
                    </button>
                  </div>
                </div>

              </div>
            )}

            {/* Keyboard hint */}
            <div className="text-center text-xs text-text-secondary/70">
              {isAr ? 'استخدم الأسهم ← → للتنقل بين الأحاديث' : 'Use ← → arrow keys to navigate'}
            </div>
          </>
        )}
      </div>

      {/* Overlay */}
      {drawerOpen && (
        <div 
          className="fixed inset-0 bg-black/40 z-40 transition-opacity"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      {/* Search & Filter Drawer */}
      <div 
        className={`fixed top-0 ${isAr ? 'left-0' : 'right-0'} h-full w-full sm:w-80 bg-surface shadow-2xl z-50 status-strip pt-safe pb-safe transform transition-transform duration-300 ease-in-out border-${isAr ? 'r' : 'l'} border-border-custom flex flex-col ${
          drawerOpen ? 'translate-x-0' : (isAr ? '-translate-x-full' : 'translate-x-full')
        }`}
      >
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-border-custom">
          <h2 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <Filter className="w-5 h-5 text-primary" />
            {isAr ? 'بحث وتصفية' : 'Search & Filter'}
          </h2>
          <button 
            onClick={() => setDrawerOpen(false)}
            className="p-2 rounded-full hover:bg-border-custom text-text-secondary transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col gap-6">
          {/* Text Search */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-text-secondary">{isAr ? 'كلمة البحث' : 'Keyword Search'}</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isAr ? 'ابحث في الأحاديث...' : 'Search hadiths...'}
                className="w-full bg-background border border-border-custom rounded-xl py-3 pl-10 pr-4 text-text-primary focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
              />
            </div>
          </div>

          {/* Book Filter */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-text-secondary">{isAr ? 'الكتاب' : 'Book'}</label>
            <select 
              value={selectedBook}
              onChange={(e) => setSelectedBook(e.target.value)}
              className="w-full bg-background border border-border-custom rounded-xl p-3 text-text-primary focus:outline-none focus:border-primary appearance-none"
            >
              <option value="">{isAr ? 'جميع الكتب' : 'All Books'}</option>
              {BOOK_FACETS.map(b => (
                <option key={b.id} value={b.id}>{b.label[settings.language]}</option>
              ))}
            </select>
          </div>

          {/* Topic Filter */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-text-secondary">{isAr ? 'الموضوع' : 'Topic'}</label>
            <select 
              value={selectedTag}
              onChange={(e) => setSelectedTag(e.target.value)}
              className="w-full bg-background border border-border-custom rounded-xl p-3 text-text-primary focus:outline-none focus:border-primary appearance-none"
            >
              <option value="">{isAr ? 'جميع المواضيع' : 'All Topics'}</option>
              {tags.map(t => (
                <option key={t.id} value={t.id}>{t.title}</option>
              ))}
            </select>
          </div>

          {/* Grade Filter */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-text-secondary">{isAr ? 'درجة الحديث' : 'Authenticity Grade'}</label>
            <div className="grid grid-cols-2 gap-2">
              <button 
                onClick={() => setSelectedGrade('')}
                className={`py-2 px-3 rounded-lg border text-sm font-medium transition-colors ${selectedGrade === '' ? 'bg-primary text-white border-primary' : 'bg-background text-text-secondary border-border-custom hover:border-primary/50'}`}
              >
                {isAr ? 'الكل' : 'All'}
              </button>
              {GRADE_FACETS.map(g => (
                <button 
                  key={g.id}
                  onClick={() => setSelectedGrade(g.id)}
                  className={`py-2 px-3 rounded-lg border text-sm font-medium transition-colors ${selectedGrade === g.id ? 'bg-primary text-white border-primary' : 'bg-background text-text-secondary border-border-custom hover:border-primary/50'}`}
                >
                  {g.label[settings.language]}
                </button>
              ))}
            </div>
          </div>
        </div>
        
        <div className="p-4 sm:p-6 border-t border-border-custom bg-background mt-auto">
          <button 
            onClick={() => setDrawerOpen(false)}
            className="w-full bg-primary text-white font-bold rounded-xl py-3 shadow-md hover:bg-primary-hover transition-colors"
          >
            {isAr ? 'تطبيق الفلاتر' : 'Apply Filters'}
          </button>
        </div>
      </div>
    </div>
  );
};
