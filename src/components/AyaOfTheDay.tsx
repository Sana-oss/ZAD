import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Share2, Copy, Check } from 'lucide-react';
import { getDailyQuote } from '../data/dailyQuotes';
import { quranEncProvider } from '../services/content/QuranEncProvider';
import { sourceLine } from '../services/content/attribution';
import { useQuranText } from '../hooks/useQuranText';
import { QuranText } from './content/QuranText';

export const AyaOfTheDay: React.FC = () => {
  const { settings } = useApp();
  const [copied, setCopied] = useState(false);

  const todayQuote = getDailyQuote();
  const isAr = settings.language === 'ar';
  const translation = useQuranText(
    quranEncProvider.resolveKey('translation', settings.quranTranslation),
    !isAr,
  );
  const surahInfo = isAr ? todayQuote.surahAr : todayQuote.surahEn;

  /** The verse and, in English, its full published translation with the source. */
  const getText = () => {
    const entry = isAr ? null : translation.getEntry(todayQuote.surah, todayQuote.ayah);
    const verse = `"${todayQuote.textAr}" [${surahInfo}]`;
    if (!entry) return verse;
    const { attribution: a } = entry;
    return [
      verse,
      [entry.text, entry.footnotes].filter(Boolean).join('\n\n'),
      `${a.translationName?.en}, version ${a.version}. ${a.publisher?.en}\n${sourceLine(a, 'en')}\n${a.sourceUrl}`,
    ].join('\n\n');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(getText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text', err);
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: 'آية اليوم من زاد',
        text: getText(),
        url: window.location.href,
      }).catch(console.error);
    } else {
      handleCopy();
    }
  };

  return (
    <div id="aya-of-the-day-card">
      <p
        className="quran-text text-[1.75rem] text-text-primary"
        style={{ textAlign: 'center' }}
        id="aya-verse-text"
        dir="rtl"
        lang="ar"
      >
        {todayQuote.textAr}
      </p>
      <p className="source-text mt-2 text-center text-sm text-accent-gold" id="aya-reference">
        {surahInfo}
      </p>

      {!isAr && (
        <div className="mt-4 text-text-primary" id="aya-translation">
          <QuranText kind="translation" source={translation} sura={todayQuote.surah} aya={todayQuote.ayah} />
        </div>
      )}

      <div className="mt-4 flex justify-center gap-4 border-t border-border-custom/70 pt-3" id="aya-actions">
        <button onClick={handleShare} className="source-text flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:text-primary" id="btn-share-aya">
          <Share2 className="h-4 w-4" />
          {isAr ? 'مشاركة' : 'Share'}
        </button>
        <button onClick={handleCopy} className="source-text flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:text-primary" id="btn-copy-aya">
          {copied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
          {copied ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ' : 'Copy'}
        </button>
      </div>
    </div>
  );
};
