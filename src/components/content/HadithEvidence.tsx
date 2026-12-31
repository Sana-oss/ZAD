import React, { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { hadithService } from '../../services/HadithService';
import { Hadith } from '../../types';
import { HadithView } from './HadithView';

/** A button that opens the whole hadith, with its explanation and source, in place. */
export const HadithEvidence: React.FC<{ hadithId: string }> = ({ hadithId }) => {
  const { settings } = useApp();
  const isAr = settings.language === 'ar';
  const [open, setOpen] = useState(false);
  const [hadith, setHadith] = useState<Hadith | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setHadith(null);
    setFailed(false);
    hadithService.getById(hadithId, settings.language).then(
      (h) => {
        if (!active) return;
        setHadith(h);
        setFailed(!h);
      },
      (err) => {
        console.error(`Could not load hadith ${hadithId}:`, err);
        if (active) setFailed(true);
      }
    );
    return () => {
      active = false;
    };
  }, [open, hadithId, settings.language]);

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="text-start">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="source-text inline-flex items-center gap-1.5 py-2 text-xs font-bold text-primary hover:underline"
      >
        {open
          ? isAr ? 'إخفاء الحديث' : 'Hide the hadith'
          : isAr ? 'عرض الحديث وشرحه' : 'Show the hadith and its explanation'}
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div className="mt-2 rounded-2xl bg-surface-muted/40 p-4">
          {hadith ? (
            <HadithView hadith={hadith} />
          ) : (
            <p className="source-text text-xs text-text-secondary" role="status">
              {failed
                ? isAr ? 'تعذّر تحميل الحديث. حاول مرة أخرى.' : 'The hadith could not be loaded. Please try again.'
                : isAr ? 'جارٍ التحميل…' : 'Loading…'}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
