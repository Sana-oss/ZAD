import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Copy, Heart, Loader, Search, Share2, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePageTurn } from '../hooks/usePageTurn';
import { BOOK_FACETS, GRADE_FACETS, hadithService, HadithTag } from '../services/HadithService';
import { hadithShareText } from '../services/content/attribution';
import { Hadith } from '../types';
import { Segmented } from './Controls';
import { HadithView } from './content/HadithView';
import { QuotesPanel } from './QuotesPanel';

/** The hadith last read in the full list, to open there again. */
const LAST_READ_KEY = 'zad_last_hadith';

const NO_FILTERS = { book: '', grade: '', tag: '' };

const Field: React.FC<React.PropsWithChildren<{ label: string }>> = ({ label, children }) => (
  <label className="source-text flex flex-col gap-1.5 text-sm font-semibold text-text-primary">
    {label}
    {children}
  </label>
);

const SELECT = 'w-full rounded-xl border border-border-custom bg-surface px-3 py-2.5 text-sm font-normal text-text-primary';
const ACTION =
  'rounded-full p-2.5 text-text-secondary transition-colors hover:bg-surface-muted hover:text-primary active-press';
const TURN =
  'pointer-events-auto source-text flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl text-sm font-semibold shadow-lg transition-colors active-press disabled:opacity-40';

export const HadithSection: React.FC = () => {
  const { settings, toggleFavoriteHadith, isFavoriteHadith, openHadithId, setOpenHadithId } = useApp();
  const isAr = settings.language === 'ar';
  const [view, setView] = useState<'all' | 'favorites' | 'quotes'>('all');
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState(NO_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [tags, setTags] = useState<HadithTag[]>([]);
  /** Null until the first list has loaded. */
  const [hadiths, setHadiths] = useState<Hadith[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [index, setIndex] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [openHadith, setOpenHadith] = useState<Hadith | null>(null);

  const filterCount = Object.values(filters).filter(Boolean).length;
  const isFullList = view === 'all' && !query.trim() && filterCount === 0;
  const listKey = JSON.stringify([view, query, filters, settings.language]);
  const loadedKey = useRef('');

  useEffect(() => {
    let active = true;
    setOpenHadith(null);
    if (openHadithId) {
      setView('all');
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
    if (view === 'quotes') return;
    let active = true;
    const load = async () => {
      setFailed(false);
      try {
        const found = await hadithService.searchAndFilter({ query, ...filters }, settings.language);
        if (!active) return;
        const list = view === 'favorites' ? found.filter((h) => isFavoriteHadith(h.id)) : found;
        setHadiths(list);
        if (loadedKey.current !== listKey) {
          loadedKey.current = listKey;
          const lastRead = isFullList ? localStorage.getItem(LAST_READ_KEY) : null;
          setIndex(Math.max(0, list.findIndex((h) => h.id === lastRead)));
        } else {
          // A favourite was removed: stay in place, inside the list.
          setIndex((i) => Math.min(i, Math.max(0, list.length - 1)));
        }
      } catch (err) {
        console.error('Could not load hadiths:', err);
        if (active) setFailed(true);
      }
    };
    const timer = setTimeout(load, query ? 150 : 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
    // Favourites only change the list in the favourites view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listKey, attempt, view === 'favorites' && settings.favoriteHadiths]);

  const total = view === 'quotes' ? 0 : hadiths?.length ?? 0;
  const turnTo = useCallback(
    (to: number) => {
      if (!hadiths || to < 0 || to >= total) return;
      setIndex(to);
      if (isFullList) {
        try {
          localStorage.setItem(LAST_READ_KEY, hadiths[to].id);
        } catch {
          // Storage full or blocked: the list opens at its start next time.
        }
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    [hadiths, total, isFullList]
  );
  const next = useCallback(() => turnTo(index + 1), [turnTo, index]);
  const previous = useCallback(() => turnTo(index - 1), [turnTo, index]);
  const { touchHandlers, cardStyle } = usePageTurn(next, previous, isAr);

  const handleCopy = async (hadith: Hadith) => {
    try {
      await navigator.clipboard.writeText(hadithShareText(hadith));
      setCopiedId(hadith.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error('Error copying', err);
    }
  };

  const handleShare = async (hadith: Hadith) => {
    if (!navigator.share) return handleCopy(hadith);
    try {
      await navigator.share({ title: isAr ? 'حديث شريف' : 'Hadith', text: hadithShareText(hadith) });
    } catch (err) {
      console.error('Error sharing', err);
    }
  };

  const clearFilters = () => {
    setQuery('');
    setFilters(NO_FILTERS);
  };

  const hadith = hadiths?.[index];
  const Previous = isAr ? ChevronRight : ChevronLeft;
  const Next = isAr ? ChevronLeft : ChevronRight;
  const message = 'source-text flex flex-col items-center gap-3 rounded-3xl border border-border-custom bg-surface p-10 text-center text-sm text-text-secondary';

  return (
    <div id="hadith-root" dir={isAr ? 'rtl' : 'ltr'}>
      <section className="hero-field rounded-b-[2rem] pb-14 pt-3 text-white">
        <div className="mx-auto flex max-w-3xl flex-col gap-3 px-4 sm:px-6">
          <div className="grid grid-cols-3 gap-2" role="group" aria-label={isAr ? 'العرض' : 'View'} id="hadith-views">
            {(
              [
                ['all', isAr ? 'كل الأحاديث' : 'All hadiths'],
                ['favorites', isAr ? 'المفضلة' : 'Favorites'],
                ['quotes', isAr ? 'الاقتباسات' : 'Quotes'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setView(id)}
                aria-pressed={view === id}
                className={`source-text h-10 rounded-xl px-2 text-xs font-semibold transition-colors active-press ${
                  view === id ? 'bg-[#f6efdf] text-[#2f4f37]' : 'bg-white/10 hover:bg-white/20'
                }`}
                id={`hadith-view-${id}`}
              >
                {label}
              </button>
            ))}
          </div>

          {view !== 'quotes' && (
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/70" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={isAr ? 'ابحث في الأحاديث' : 'Search the hadiths'}
                  aria-label={isAr ? 'ابحث في الأحاديث' : 'Search the hadiths'}
                  className="source-text h-11 w-full rounded-xl bg-white/10 pe-10 ps-10 text-sm text-white placeholder:text-white/70 [&::-webkit-search-cancel-button]:hidden"
                  id="hadith-search"
                />
                {query && (
                  <button
                    onClick={() => setQuery('')}
                    aria-label={isAr ? 'مسح البحث' : 'Clear the search'}
                    className="absolute end-1 top-1/2 -translate-y-1/2 rounded-full p-2 text-white/80 hover:bg-white/10"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <button
                onClick={() => setFiltersOpen((v) => !v)}
                aria-expanded={filtersOpen}
                aria-label={
                  (isAr ? 'تصفية الأحاديث' : 'Filter the hadiths') + (filterCount ? ` (${filterCount})` : '')
                }
                className={`relative grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-colors active-press ${
                  filtersOpen ? 'bg-[#f6efdf] text-[#2f4f37]' : 'bg-white/10 hover:bg-white/20'
                }`}
                id="btn-hadith-filters"
              >
                <SlidersHorizontal className="h-5 w-5" />
                {filterCount > 0 && (
                  <span className="absolute -end-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-[#d9a02f] text-[11px] font-bold text-[#1f2a22]">
                    {filterCount}
                  </span>
                )}
              </button>
            </div>
          )}
        </div>
      </section>

      <div className="relative mx-auto -mt-8 flex max-w-3xl flex-col gap-3.5 px-4 sm:px-6">
        {view === 'quotes' ? (
          <QuotesPanel />
        ) : (
          <>
            {filtersOpen && (
              <section
                className="flex flex-col gap-4 rounded-3xl border border-border-custom bg-surface p-5"
                aria-label={isAr ? 'تصفية الأحاديث' : 'Filter the hadiths'}
                id="hadith-filters"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={isAr ? 'الموضوع' : 'Topic'}>
                    <select
                      value={filters.tag}
                      onChange={(e) => setFilters({ ...filters, tag: e.target.value })}
                      className={SELECT}
                      id="filter-tag"
                    >
                      <option value="">{isAr ? 'جميع المواضيع' : 'All topics'}</option>
                      {tags.map((t) => (
                        <option key={t.id} value={t.id}>{t.title}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label={isAr ? 'الكتاب' : 'Book'}>
                    <select
                      value={filters.book}
                      onChange={(e) => setFilters({ ...filters, book: e.target.value })}
                      className={SELECT}
                      id="filter-book"
                    >
                      <option value="">{isAr ? 'جميع الكتب' : 'All books'}</option>
                      {BOOK_FACETS.map((b) => (
                        <option key={b.id} value={b.id}>{b.label[settings.language]}</option>
                      ))}
                    </select>
                  </Field>
                </div>
                <div>
                  <p className="source-text mb-1.5 text-sm font-semibold text-text-primary">
                    {isAr ? 'درجة الحديث' : 'Grade'}
                  </p>
                  <Segmented
                    id="filter-grade"
                    label={isAr ? 'درجة الحديث' : 'Grade'}
                    options={[
                      { value: '', label: isAr ? 'الكل' : 'All' },
                      ...GRADE_FACETS.map((g) => ({ value: g.id, label: g.label[settings.language] })),
                    ]}
                    value={filters.grade}
                    onChange={(grade) => setFilters({ ...filters, grade })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <p className="source-text text-sm text-text-secondary" role="status" id="hadith-count">
                    {hadiths && (isAr ? `عدد الأحاديث: ${total}` : `Hadiths found: ${total}`)}
                  </p>
                  {filterCount > 0 && (
                    <button onClick={clearFilters} className="source-text text-sm font-semibold text-primary hover:underline">
                      {isAr ? 'مسح التصفية' : 'Clear the filters'}
                    </button>
                  )}
                </div>
              </section>
            )}

            {openHadith && (
              <section
                className="rounded-3xl border-2 border-accent-gold/40 bg-surface p-5 sm:p-8"
                aria-label={isAr ? 'حديث التذكير' : 'Hadith of the reminder'}
                id="reminder-hadith"
              >
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="source-text text-sm font-bold text-accent-gold">
                    {isAr ? 'حديث التذكير' : 'Hadith of the reminder'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setOpenHadithId(null)}
                    aria-label={isAr ? 'إغلاق' : 'Close'}
                    className={`${ACTION} -me-2`}
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <HadithView hadith={openHadith} />
              </section>
            )}

            {failed ? (
              <div className={message} role="alert">
                <p>
                  {isAr
                    ? 'تعذّر تحميل الأحاديث. تحقق من الاتصال ثم أعد المحاولة.'
                    : 'The hadiths could not be loaded. Check your connection and try again.'}
                </p>
                <button
                  onClick={() => setAttempt((n) => n + 1)}
                  className="rounded-xl bg-primary px-5 py-2.5 font-semibold text-white active-press"
                >
                  {isAr ? 'إعادة المحاولة' : 'Try again'}
                </button>
              </div>
            ) : !hadiths ? (
              <div className={message} role="status" aria-label={isAr ? 'جارٍ التحميل' : 'Loading'}>
                <Loader className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : !hadith ? (
              <div className={message}>
                {view === 'favorites' && !query && filterCount === 0 ? (
                  <p>
                    {isAr
                      ? 'لا توجد أحاديث في المفضلة. اضغط القلب على أي حديث لحفظه هنا.'
                      : 'No favorites yet. Tap the heart on any hadith to keep it here.'}
                  </p>
                ) : (
                  <>
                    <p>{isAr ? 'لا توجد أحاديث تطابق بحثك.' : 'No hadiths match your search.'}</p>
                    <button onClick={clearFilters} className="font-semibold text-primary hover:underline">
                      {isAr ? 'مسح البحث والتصفية' : 'Clear the search and filters'}
                    </button>
                  </>
                )}
              </div>
            ) : (
              <article
                key={hadith.id}
                className="rounded-3xl border border-border-custom bg-surface p-5 sm:p-8"
                style={cardStyle}
                {...touchHandlers}
                id="hadith-card"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold text-text-secondary" dir="ltr" id="hadith-position">
                    {index + 1} / {total}
                  </span>
                  <div className="-me-2 flex">
                    <button onClick={() => handleCopy(hadith)} className={ACTION} aria-label={isAr ? 'نسخ' : 'Copy'}>
                      {copiedId === hadith.id ? <Check className="h-5 w-5 text-primary" /> : <Copy className="h-5 w-5" />}
                    </button>
                    <button
                      onClick={() => toggleFavoriteHadith(hadith.id)}
                      className={ACTION}
                      aria-label={isAr ? 'المفضلة' : 'Favorite'}
                      aria-pressed={isFavoriteHadith(hadith.id)}
                      id="btn-favorite-hadith"
                    >
                      <Heart className={`h-5 w-5 ${isFavoriteHadith(hadith.id) ? 'fill-red-500 text-red-500' : ''}`} />
                    </button>
                    <button onClick={() => handleShare(hadith)} className={ACTION} aria-label={isAr ? 'مشاركة' : 'Share'}>
                      <Share2 className="h-5 w-5" />
                    </button>
                  </div>
                </div>
                <HadithView hadith={hadith} large />
              </article>
            )}
          </>
        )}
      </div>

      {view !== 'quotes' && !failed && hadith && total > 1 && (
        <div className="pointer-events-none sticky bottom-[calc(4rem+var(--zad-inset-bottom))] z-20 bg-gradient-to-t from-[var(--background)] from-60% to-transparent pb-3 pt-8 md:bottom-0">
          <div className="mx-auto flex max-w-sm gap-3 px-4">
            <button
              onClick={previous}
              disabled={index === 0}
              className={`${TURN} border border-border-custom bg-surface text-text-primary`}
              id="btn-previous-hadith"
            >
              <Previous className="h-4 w-4" aria-hidden="true" />
              {isAr ? 'السابق' : 'Previous'}
            </button>
            <button
              onClick={next}
              disabled={index === total - 1}
              className={`${TURN} bg-primary text-white`}
              id="btn-next-hadith"
            >
              {isAr ? 'التالي' : 'Next'}
              <Next className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
