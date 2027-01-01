import React, { useEffect, useRef, useState } from 'react';
import { Download, Heart, Loader, Search, Share2, Shuffle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { quoteService, Quote, getScriptureType } from '../services/quoteService';
import { hadithShareText } from '../services/content/attribution';
import {
  premiumQuoteImageService,
  TextDoesNotFitError,
  QuoteImageFormat,
} from '../services/premiumQuoteImageService';
import { Segmented } from './Controls';
import { SourcedContent } from './content/SourcedContent';

const FORMATS: { id: QuoteImageFormat; labelEn: string; labelAr: string }[] = [
  { id: 'instagram', labelEn: 'Instagram', labelAr: 'إنستغرام' },
  { id: 'pinterest', labelEn: 'Pinterest', labelAr: 'بينتريست' },
  { id: 'twitter', labelEn: 'Twitter / X', labelAr: 'تويتر' },
];

type QuoteKind = 'hadith' | 'general';

const MAX_RESULTS = 15;

/** Short hadiths and general quotes, shared as an image. */
export const QuotesPanel: React.FC = () => {
  const { settings } = useApp();
  const isAr = settings.language === 'ar';

  const [kind, setKind] = useState<QuoteKind>('hadith');
  const [currentQuote, setCurrentQuote] = useState<Quote | null>(null);
  const [failed, setFailed] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [format, setFormat] = useState<QuoteImageFormat>('instagram');
  const [favorites, setFavorites] = useState<string[]>(() => quoteService.getFavorites());
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  /** Null while the list is closed. */
  const [results, setResults] = useState<Quote[] | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const loadSeq = useRef(0);

  // A hadith is shown in the interface language, so a switch loads another.
  useEffect(() => {
    void loadRandomQuote();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.language, kind]);

  // The list opens for a search, or to show the favourites.
  useEffect(() => {
    const query = searchQuery.trim();
    if (!query && !favoritesOnly) {
      setResults(null);
      return;
    }
    let active = true;
    const timer = setTimeout(
      async () => {
        try {
          const found = query
            ? await quoteService.searchQuotes(query, settings.language)
            : await quoteService.getLocalQuotes(settings.language);
          if (!active) return;
          setResults(
            found
              .filter((q) =>
                favoritesOnly ? favorites.includes(q.id) : (getScriptureType(q) === 'hadith') === (kind === 'hadith')
              )
              .slice(0, favoritesOnly ? undefined : MAX_RESULTS)
          );
        } catch (err) {
          console.error('Search error:', err);
        }
      },
      query ? 400 : 0
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery, favoritesOnly, favorites, kind, settings.language]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  };

  const loadRandomQuote = async () => {
    const seq = ++loadSeq.current;
    setCurrentQuote(null);
    setFailed(false);
    try {
      // Fills the local collection once a day; only the general quotes need it.
      if (kind === 'general') await quoteService.refreshRemotePool();
      const quote =
        kind === 'hadith'
          ? await quoteService.getRandomHadith(settings.language)
          : await quoteService.getRandomQuote(settings.language);
      if (seq === loadSeq.current) setCurrentQuote(quote);
    } catch (err) {
      console.error('Could not load a quote:', err);
      if (seq === loadSeq.current) setFailed(true);
    }
  };

  const handleSelectQuote = (quote: Quote) => {
    loadSeq.current++; // A quote still loading must not replace this one.
    setFailed(false);
    setCurrentQuote(quote);
    setSearchQuery('');
    setFavoritesOnly(false);
  };

  const buildImage = async (): Promise<Blob> => {
    if (!currentQuote) throw new Error('No quote selected');
    return premiumQuoteImageService.generatePremiumImage(
      currentQuote,
      format,
      settings.language
    );
  };

  /** A text too long for the image is shared as text, whole and with its source. */
  const shareAsText = async (quote: Quote) => {
    const text = quote.hadith ? hadithShareText(quote.hadith) : quote.text;
    if (navigator.share) {
      await navigator.share({ text });
    } else {
      await navigator.clipboard.writeText(text);
    }
    showToast(
      isAr ? 'النص أطول من الصورة، فتمت مشاركته نصًا كاملًا' : 'Too long for an image, so the full text was shared'
    );
  };

  const handleDownloadImage = async () => {
    if (!currentQuote || isGeneratingImage) return;
    setIsGeneratingImage(true);
    try {
      const blob = await buildImage();
      premiumQuoteImageService.downloadImage(blob, `zad-quote-${currentQuote.id}.png`);
      showToast(isAr ? 'تم تحميل الصورة' : 'Image downloaded');
    } catch (err) {
      if (err instanceof TextDoesNotFitError) {
        showToast(isAr ? 'النص أطول من هذه الصيغة. اختر صيغة أخرى أو شاركه نصًا.' : 'Too long for this format. Pick another one or share it as text.');
      } else {
        console.error('Error generating image:', err);
        showToast(isAr ? 'خطأ في إنشاء الصورة' : 'Error generating image');
      }
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleShareImage = async () => {
    if (!currentQuote || isGeneratingImage) return;
    setIsGeneratingImage(true);
    try {
      const blob = await buildImage();
      const file = new File([blob], `zad-quote-${currentQuote.id}.png`, {
        type: 'image/png',
      });
      const nav = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };
      const shareData: ShareData = {
        title: isAr ? 'اقتباس من زاد' : 'A quote from ZAD',
        text: currentQuote.hadith ? hadithShareText(currentQuote.hadith) : currentQuote.text,
        files: [file],
      };
      if (nav.share && (!nav.canShare || nav.canShare(shareData))) {
        await nav.share(shareData);
      } else {
        const copied = await premiumQuoteImageService.copyToClipboard(blob);
        showToast(
          copied
            ? isAr
              ? 'تم نسخ الصورة إلى الحافظة'
              : 'Image copied to clipboard'
            : isAr
              ? 'تعذر نسخ الصورة'
              : 'Copy failed'
        );
      }
    } catch (err) {
      if (err instanceof TextDoesNotFitError) {
        await shareAsText(currentQuote).catch((e) => console.error('Share error:', e));
      } else if (
        // User cancelled the native share sheet — not an error worth surfacing.
        !(err instanceof DOMException && err.name === 'AbortError')
      ) {
        console.error('Share error:', err);
      }
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleToggleFavorite = () => {
    if (!currentQuote) return;
    const updated = favorites.includes(currentQuote.id)
      ? favorites.filter((id) => id !== currentQuote.id)
      : [...favorites, currentQuote.id];
    setFavorites(updated);
    quoteService.setFavorites(updated);
  };

  const isFavorited = currentQuote ? favorites.includes(currentQuote.id) : false;
  const hadith = currentQuote?.hadith;
  const secondary =
    'source-text flex items-center justify-center gap-2 rounded-xl bg-surface-muted px-4 py-3 text-sm font-semibold text-primary transition-colors hover:bg-primary/10 active-press disabled:opacity-50 dark:text-text-primary';
  const imageIcon = (Icon: typeof Download) =>
    isGeneratingImage ? <Loader className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />;

  return (
    <div className="flex flex-col gap-3.5" id="quotes-panel">
      <section
        className="flex flex-col gap-3 rounded-3xl border border-border-custom bg-surface p-4"
        aria-label={isAr ? 'اختيار اقتباس' : 'Choose a quote'}
      >
        <div className="flex gap-2">
          <div className="flex-1">
            <Segmented
              id="quote-kind"
              label={isAr ? 'نوع الاقتباس' : 'Kind of quote'}
              options={[
                { value: 'hadith', label: isAr ? 'أحاديث قصيرة' : 'Short hadiths' },
                { value: 'general', label: isAr ? 'عامة (إنجليزية)' : 'General' },
              ]}
              value={kind}
              onChange={(value) => setKind(value)}
            />
          </div>
          <button
            onClick={() => setFavoritesOnly((v) => !v)}
            aria-pressed={favoritesOnly}
            aria-label={isAr ? 'الاقتباسات المفضلة' : 'Favorite quotes'}
            className={`grid w-10 shrink-0 place-items-center rounded-xl transition-colors active-press ${
              favoritesOnly ? 'bg-primary text-white' : 'bg-surface-muted text-text-secondary hover:text-primary'
            }`}
            id="btn-favorite-quotes"
          >
            <Heart className={`h-4 w-4 ${favoritesOnly ? 'fill-current' : ''}`} />
          </button>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isAr ? 'ابحث عن اقتباس' : 'Search the quotes'}
            aria-label={isAr ? 'ابحث عن اقتباس' : 'Search the quotes'}
            className="source-text h-11 w-full rounded-xl border border-border-custom bg-surface pe-3 ps-10 text-sm text-text-primary placeholder:text-text-secondary"
            id="quotes-search"
          />
        </div>

        {results &&
          (results.length > 0 ? (
            <ul className="max-h-80 divide-y divide-border-custom/60 overflow-y-auto" id="quote-results">
              {results.map((result) => (
                <li key={result.id}>
                  <button
                    onClick={() => handleSelectQuote(result)}
                    className="w-full rounded-xl px-2 py-3 text-start transition-colors hover:bg-surface-muted"
                  >
                    {/* A hadith is listed by its published title, never by a cut text. */}
                    <span className="source-text block text-sm text-text-primary" dir="auto">
                      {result.hadith ? result.hadith.text.title : result.text}
                    </span>
                    {result.author && (
                      <span className="mt-0.5 block text-xs text-text-secondary" dir="auto">{result.author}</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="source-text px-2 text-sm text-text-secondary" role="status">
              {favoritesOnly && !searchQuery
                ? isAr ? 'لا توجد اقتباسات في المفضلة.' : 'No favorite quotes yet.'
                : isAr ? 'لا توجد نتائج مطابقة.' : 'No matching quotes.'}
            </p>
          ))}
      </section>

      {failed ? (
        <div
          className="source-text flex flex-col items-center gap-3 rounded-3xl border border-border-custom bg-surface p-10 text-center text-sm text-text-secondary"
          role="alert"
        >
          <p>{isAr ? 'تعذّر تحميل الاقتباس.' : 'The quote could not be loaded.'}</p>
          <button onClick={loadRandomQuote} className="rounded-xl bg-primary px-5 py-2.5 font-semibold text-white active-press">
            {isAr ? 'إعادة المحاولة' : 'Try again'}
          </button>
        </div>
      ) : !currentQuote ? (
        <div
          className="grid min-h-60 place-items-center rounded-3xl border border-border-custom bg-surface"
          role="status"
          aria-label={isAr ? 'جارٍ التحميل' : 'Loading'}
        >
          <Loader className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : (
        <article className="rounded-3xl border border-border-custom bg-surface p-5 sm:p-8" id="quote-card">
          <div className="-me-2 -mt-1 flex justify-end">
            <button
              onClick={handleToggleFavorite}
              className="rounded-full p-2.5 text-text-secondary transition-colors hover:bg-surface-muted hover:text-primary active-press"
              aria-label={isAr ? 'المفضلة' : 'Favorite'}
              aria-pressed={isFavorited}
            >
              <Heart className={`h-5 w-5 ${isFavorited ? 'fill-red-500 text-red-500' : ''}`} />
            </button>
          </div>

          {hadith ? (
            <SourcedContent
              attribution={hadith.attribution}
              report={{ type: 'hadith', reference: hadith.id, language: hadith.language }}
            >
              <p
                className="source-text whitespace-pre-line text-center text-xl font-semibold leading-loose text-text-primary sm:text-2xl sm:leading-loose"
                dir={hadith.language === 'ar' ? 'rtl' : 'ltr'}
                lang={hadith.language}
              >
                {currentQuote.text}
              </p>
              <p className="source-text mt-4 whitespace-pre-line text-center text-sm text-accent-gold" dir="auto">
                {[hadith.text.grade, hadith.text.takhrij].filter(Boolean).join(' · ')}
              </p>
            </SourcedContent>
          ) : (
            <div className="text-center" dir="ltr" lang="en">
              <p className="text-xl font-semibold leading-relaxed text-text-primary sm:text-2xl">{currentQuote.text}</p>
              <p className="mt-4 text-sm text-accent-gold">
                {[currentQuote.author, currentQuote.source].filter(Boolean).join(' · ')}
              </p>
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3 border-t border-border-custom/70 pt-4">
            <p className="source-text text-sm font-semibold text-text-primary">{isAr ? 'مقاس الصورة' : 'Image size'}</p>
            <Segmented
              id="quote-format"
              label={isAr ? 'مقاس الصورة' : 'Image size'}
              options={FORMATS.map((f) => ({ value: f.id, label: isAr ? f.labelAr : f.labelEn }))}
              value={format}
              onChange={(value) => setFormat(value)}
            />
            <button
              onClick={handleShareImage}
              disabled={isGeneratingImage}
              className="source-text flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-hover active-press disabled:opacity-50"
              id="btn-share-quote"
            >
              {imageIcon(Share2)}
              {isAr ? 'مشاركة كصورة' : 'Share as an image'}
            </button>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={handleDownloadImage} disabled={isGeneratingImage} className={secondary} id="btn-download-quote">
                {imageIcon(Download)}
                {isAr ? 'حفظ' : 'Save'}
              </button>
              <button onClick={loadRandomQuote} className={secondary} id="btn-new-quote">
                <Shuffle className="h-4 w-4" />
                {isAr ? 'آخر' : 'Another'}
              </button>
            </div>
          </div>
        </article>
      )}

      {toast && (
        <div className="fixed inset-x-4 bottom-[calc(6rem+var(--zad-inset-bottom))] z-50 flex justify-center animate-fade-in-up" role="status">
          <p className="source-text rounded-2xl bg-text-primary px-5 py-3 text-center text-sm font-semibold text-[var(--background)] shadow-2xl">
            {toast}
          </p>
        </div>
      )}
    </div>
  );
};
