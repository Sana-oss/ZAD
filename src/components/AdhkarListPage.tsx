import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { usePageTurn } from '../hooks/usePageTurn';
import { DHIKR_LIST, CATEGORIES } from '../data/adhkar';
import { Category, Dhikr, DhikrCategory } from '../types';
import { DhikrSource } from './content/DhikrSource';
import { TasbihCounter } from './tasbih/TasbihCounter';
import { dhikrAttribution, sourceLine } from '../services/content/attribution';
import {
  Copy,
  Check,
  Heart,
  LayoutGrid,
  Share2,
  RotateCcw,
  Sun,
  Moon,
  Bed,
  Compass,
  Home,
  DoorOpen,
  UtensilsCrossed,
  Smile,
  Droplets,
  HeartPulse,
  Shield,
  Plane,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  CircleDashed,
} from 'lucide-react';
import { arabicCountNoun } from '../utils/arabicPlural';

const getCategoryIcon = (iconName: string, className: string = "h-5 w-5") => {
  const cls = className;
  switch (iconName) {
    case 'Sun': return <Sun className={cls} />;
    case 'Moon': return <Moon className={cls} />;
    case 'Bed': return <Bed className={cls} />;
    case 'Compass': return <Compass className={cls} />;
    case 'Home': return <Home className={cls} />;
    case 'DoorOpen': return <DoorOpen className={cls} />;
    case 'UtensilsCrossed': return <UtensilsCrossed className={cls} />;
    case 'Mouth': return <Smile className={cls} />;
    case 'Droplets': return <Droplets className={cls} />;
    case 'HeartPulse': return <HeartPulse className={cls} />;
    case 'Shield': return <Shield className={cls} />;
    case 'Heart': return <Heart className={cls} />;
    case 'Search': return <Sparkles className={cls} />;
    case 'Plane': return <Plane className={cls} />;
    case 'Sparkles': return <Sparkles className={cls} />;
    default: return <Sparkles className={cls} />;
  }
};

export const AdhkarListPage: React.FC = () => {
  const {
    settings,
    dhikrCounts,
    incrementDhikrCount,
    setDhikrCounts,
    markCategoryCompleted,
    toggleFavorite,
    isFavorite,
    activeCategory,
  } = useApp();

  const isAr = settings.language === 'ar';

  // Local state
  const [selectedTab, setSelectedTab] = useState<DhikrCategory | 'counter'>(
    activeCategory || 'morning'
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  const tabsRef = useRef<HTMLDivElement>(null);

  // Get adhkar for the selected category
  const categoryDhikr = DHIKR_LIST.filter((d) => d.category === selectedTab);
  const currentDhikr = categoryDhikr[currentIndex];
  const totalInCategory = categoryDhikr.length;

  // Progress: how many dhikr in this category are completed
  const completedCount = categoryDhikr.filter(
    (d) => (dhikrCounts[d.id] || 0) >= d.count
  ).length;
  const progressPercent = totalInCategory > 0 ? (completedCount / totalInCategory) * 100 : 0;

  // Reset index when category changes
  useEffect(() => {
    setCurrentIndex(0);
  }, [selectedTab]);

  // A long dhikr is left scrolled down: start the next one at its top.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [selectedTab, currentIndex]);

  // Scroll active tab into view
  useEffect(() => {
    if (tabsRef.current) {
      const activeTab = tabsRef.current.querySelector(`[data-tab="${selectedTab}"]`);
      if (activeTab) {
        activeTab.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }
  }, [selectedTab]);

  const getShareText = (d: Dhikr) => {
    const a = dhikrAttribution(d);
    const book = a.translationName ? `${a.translationName[settings.language]}\n` : '';
    return `${d.text}\n\n[${d.reference}]\n${book}${sourceLine(a, settings.language)}\n${a.sourceUrl}`;
  };

  const handleCopy = async (d: Dhikr) => {
    try {
      await navigator.clipboard.writeText(getShareText(d));
      setCopiedId(d.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error(err);
    }
  };

  const handleShare = (d: Dhikr) => {
    if (navigator.share) {
      navigator.share({
        title: isAr ? 'ذكر من زاد' : 'Dhikr from ZAD',
        text: getShareText(d),
      }).catch(console.error);
    }
  };

  const handleResetCategory = () => {
    if (
      window.confirm(
        isAr
          ? 'هل تود إعادة ضبط جميع العدادات لهذه الفئة؟'
          : 'Reset all counts for this category?'
      )
    ) {
      setDhikrCounts((prev) => {
        const copy = { ...prev };
        categoryDhikr.forEach((d) => {
          delete copy[d.id];
        });
        return copy;
      });
    }
  };

  const goToNext = useCallback(() => {
    if (currentIndex < totalInCategory - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  }, [currentIndex, totalInCategory]);

  const goToPrev = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  }, [currentIndex]);

  const incrementAndCheck = useCallback(() => {
    if (!currentDhikr) return;
    const count = dhikrCounts[currentDhikr.id] || 0;
    // A tap on a finished dhikr moves on, it does not count again.
    if (count >= currentDhikr.count) {
      goToNext();
      return;
    }
    incrementDhikrCount(currentDhikr.id, currentDhikr.count);
    if (count + 1 < currentDhikr.count) return;

    const allDone = categoryDhikr.every(
      (d) => d.id === currentDhikr.id || (dhikrCounts[d.id] || 0) >= d.count
    );
    if (allDone) markCategoryCompleted(currentDhikr.category);
    if (currentIndex < totalInCategory - 1) {
      // Unless the reader has moved on meanwhile.
      setTimeout(() => setCurrentIndex((index) => (index === currentIndex ? index + 1 : index)), 400);
    }
  }, [currentDhikr, dhikrCounts, categoryDhikr, currentIndex, totalInCategory, goToNext, incrementDhikrCount, markCategoryCompleted]);

  const { touchHandlers, cardStyle } = usePageTurn(goToNext, goToPrev, isAr);

  // Count with the keyboard
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      // A focused button or link handles its own key.
      if ((e.target as HTMLElement).closest('button, a, input, select')) return;
      e.preventDefault();
      incrementAndCheck();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [incrementAndCheck]);

  const isCounter = selectedTab === 'counter';
  const category = CATEGORIES.find((c) => c.id === selectedTab);
  // Every category has a dhikr; the free counter is none of them.
  if (!isCounter && (!currentDhikr || !category)) return null;

  const currentCount = dhikrCounts[currentDhikr?.id] || 0;
  const isCompleted = !!currentDhikr && currentCount >= currentDhikr.count;
  const remaining = currentDhikr ? Math.max(0, currentDhikr.count - currentCount) : 0;
  const isFav = !!currentDhikr && isFavorite(currentDhikr.id);

  const categoryName = (c: Category) => (isAr ? c.nameAr : c.nameEn);
  const isCategoryDone = (id: DhikrCategory) =>
    DHIKR_LIST.every((d) => d.category !== id || (dhikrCounts[d.id] || 0) >= d.count);
  const chooseCategory = (id: DhikrCategory | 'counter') => {
    setSelectedTab(id);
    setShowAll(false);
  };
  const counterName = isAr ? 'المسبحة' : 'Counter';
  const Previous = isAr ? ChevronRight : ChevronLeft;
  const Next = isAr ? ChevronLeft : ChevronRight;
  const arrow =
    'grid h-12 w-12 place-items-center rounded-full border border-border-custom bg-surface text-text-primary transition-colors hover:border-primary/40 active-press disabled:opacity-40';

  return (
    <div id="adhkar-page" dir={isAr ? 'rtl' : 'ltr'}>
      <section className="hero-field rounded-b-[2rem] pb-14 pt-3 text-white">
        <div className="mx-auto max-w-3xl">
          <div className="flex gap-2 px-4 sm:px-6">
            <button
              onClick={() => setShowAll((v) => !v)}
              aria-expanded={showAll}
              aria-label={isAr ? 'كل الأقسام' : 'All sections'}
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-colors active-press ${
                showAll ? 'bg-[#f6efdf] text-[#2f4f37]' : 'bg-white/10 hover:bg-white/20'
              }`}
              id="btn-all-categories"
            >
              <LayoutGrid className="h-5 w-5" />
            </button>
            <div ref={tabsRef} className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
              <button
                data-tab="counter"
                onClick={() => chooseCategory('counter')}
                aria-pressed={isCounter}
                className={`source-text flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold transition-colors active-press ${
                  isCounter ? 'bg-[#f6efdf] text-[#2f4f37]' : 'bg-white/10 hover:bg-white/20'
                }`}
              >
                <CircleDashed className="h-4 w-4" />
                {counterName}
              </button>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  data-tab={cat.id}
                  onClick={() => chooseCategory(cat.id)}
                  aria-pressed={selectedTab === cat.id}
                  className={`source-text flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold transition-colors active-press ${
                    selectedTab === cat.id ? 'bg-[#f6efdf] text-[#2f4f37]' : 'bg-white/10 hover:bg-white/20'
                  }`}
                >
                  {getCategoryIcon(cat.icon, 'h-4 w-4')}
                  {categoryName(cat)}
                  {isCategoryDone(cat.id) && <Check className="h-3.5 w-3.5" aria-label={isAr ? 'اكتملت' : 'Completed'} />}
                </button>
              ))}
            </div>
          </div>

          {showAll ? (
            <div className="grid grid-cols-3 gap-2 px-4 pt-4 sm:grid-cols-4 sm:px-6" id="all-categories">
              <button
                onClick={() => chooseCategory('counter')}
                className={`source-text flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl p-2 text-center text-xs font-semibold leading-snug transition-colors active-press ${
                  isCounter ? 'bg-[#f6efdf] text-[#2f4f37]' : 'bg-white/10 hover:bg-white/20'
                }`}
              >
                <CircleDashed className="h-5 w-5" />
                {counterName}
              </button>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => chooseCategory(cat.id)}
                  className={`source-text relative flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl p-2 text-center text-xs font-semibold leading-snug transition-colors active-press ${
                    selectedTab === cat.id ? 'bg-[#f6efdf] text-[#2f4f37]' : 'bg-white/10 hover:bg-white/20'
                  }`}
                >
                  {getCategoryIcon(cat.icon, 'h-5 w-5')}
                  {categoryName(cat)}
                  {isCategoryDone(cat.id) && (
                    <Check className="absolute end-2 top-2 h-3.5 w-3.5" aria-label={isAr ? 'اكتملت' : 'Completed'} />
                  )}
                </button>
              ))}
            </div>
          ) : isCounter || !category ? (
            <h2 className="source-text px-5 pt-3 text-2xl font-bold sm:px-6">{counterName}</h2>
          ) : (
            <div className="px-5 pt-4 sm:px-6">
              <div className="flex items-center justify-between gap-4">
                <div className="source-text">
                  <h2 className="text-2xl font-bold">{categoryName(category)}</h2>
                  <p className="text-xs text-white/80" id="adhkar-progress">
                    {completedCount === totalInCategory
                      ? isAr ? 'اكتملت، تقبّل الله' : 'Completed, may Allah accept it'
                      : isAr ? `${completedCount} من ${totalInCategory} مكتمل` : `${completedCount} of ${totalInCategory} completed`}
                  </p>
                </div>
                {categoryDhikr.some((d) => dhikrCounts[d.id]) && (
                  <button
                    onClick={handleResetCategory}
                    className="rounded-full p-2.5 text-white/80 transition-colors hover:bg-white/10 active-press"
                    aria-label={isAr ? 'إعادة ضبط العدادات' : 'Reset the counts'}
                  >
                    <RotateCcw className="h-5 w-5" />
                  </button>
                )}
              </div>
              <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/15">
                <div className="h-full rounded-full bg-[#d9a02f] transition-all duration-500" style={{ width: `${progressPercent}%` }} />
              </div>
            </div>
          )}
        </div>
      </section>

      {!showAll && isCounter && <TasbihCounter />}

      {!showAll && !isCounter && (
        <>
          <div
            className="relative mx-auto -mt-8 max-w-3xl px-4 sm:px-6"
            {...touchHandlers}
          >
            <article
              className="rounded-3xl border border-border-custom bg-surface p-5 sm:p-8"
              style={cardStyle}
              id="dhikr-card"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold text-text-secondary" dir="ltr">
                  {currentIndex + 1} / {totalInCategory}
                </span>
                <div className="-me-2 flex">
                  <button onClick={() => handleCopy(currentDhikr)} className="rounded-full p-2.5 text-text-secondary transition-colors hover:bg-surface-muted hover:text-primary active-press" aria-label={isAr ? 'نسخ' : 'Copy'}>
                    {copiedId === currentDhikr.id ? <Check className="h-5 w-5 text-primary" /> : <Copy className="h-5 w-5" />}
                  </button>
                  <button
                    onClick={() => toggleFavorite(currentDhikr.id)}
                    className="rounded-full p-2.5 text-text-secondary transition-colors hover:bg-surface-muted hover:text-primary active-press"
                    aria-label={isAr ? 'المفضلة' : 'Favorite'}
                    aria-pressed={isFav}
                  >
                    <Heart className={`h-5 w-5 ${isFav ? 'fill-red-500 text-red-500' : ''}`} />
                  </button>
                  <button onClick={() => handleShare(currentDhikr)} className="rounded-full p-2.5 text-text-secondary transition-colors hover:bg-surface-muted hover:text-primary active-press" aria-label={isAr ? 'مشاركة' : 'Share'}>
                    <Share2 className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <p className="arabic-text select-text text-xl font-semibold leading-loose text-text-primary sm:text-2xl sm:leading-loose" lang="ar">
                {currentDhikr.text}
              </p>
              {!isAr && currentDhikr.translation && (
                <p className="mt-3 text-sm leading-relaxed text-text-secondary" dir="ltr" lang="en">
                  {currentDhikr.translation}
                </p>
              )}
              {currentDhikr.benefit && (
                <p className="arabic-text mt-4 rounded-2xl bg-surface-muted px-4 py-2 text-sm text-text-primary">{currentDhikr.benefit}</p>
              )}
              <div className="mt-5 border-t border-border-custom/70 pt-4">
                <DhikrSource key={currentDhikr.id} dhikr={currentDhikr} />
              </div>
            </article>
          </div>

          {/* The counter stays under the thumb, however long the dhikr is. */}
          <div className="pointer-events-none sticky bottom-[calc(4rem+var(--zad-inset-bottom))] z-20 bg-gradient-to-t from-[var(--background)] from-60% to-transparent pb-3 pt-8 md:bottom-0">
            <div className="pointer-events-auto mx-auto flex max-w-sm items-center justify-between px-8">
              <button onClick={goToPrev} disabled={currentIndex === 0} className={arrow} aria-label={isAr ? 'الذكر السابق' : 'Previous dhikr'}>
                <Previous className="h-5 w-5" />
              </button>
              <button
                onClick={incrementAndCheck}
                aria-label={
                  isCompleted
                    ? (isAr ? 'اكتمل الذكر' : 'Dhikr completed')
                    : (isAr
                        ? `عدّ الذكر، المتبقي ${remaining} ${arabicCountNoun(remaining, 'مرة', 'مرات')}`
                        : `Count dhikr, ${remaining} remaining`)
                }
                className={`source-text grid h-20 w-20 place-content-center rounded-full text-center shadow-lg transition-transform active:scale-95 ${
                  isCompleted ? 'border-2 border-primary bg-surface text-primary' : 'bg-primary text-white'
                }`}
                id="btn-count"
              >
                {isCompleted ? (
                  <Check className="h-8 w-8" />
                ) : (
                  <>
                    <span className="text-3xl font-bold leading-none">{remaining}</span>
                    <span className="text-[11px] leading-tight">
                      {isAr ? arabicCountNoun(remaining, 'مرة', 'مرات') : remaining === 1 ? 'time' : 'times'}
                    </span>
                  </>
                )}
              </button>
              <button
                onClick={goToNext}
                disabled={currentIndex === totalInCategory - 1}
                className={arrow}
                aria-label={isAr ? 'الذكر التالي' : 'Next dhikr'}
              >
                <Next className="h-5 w-5" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
