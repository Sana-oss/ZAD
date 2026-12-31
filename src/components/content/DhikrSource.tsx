import React from 'react';
import { useApp } from '../../context/AppContext';
import { hadithAttribution } from '../../services/content/HadeethEncProvider';
import { Dhikr } from '../../types';
import { HadithEvidence } from './HadithEvidence';
import { SourceCredit } from './SourcedContent';

/** Where a dhikr comes from, or a plain statement that this is not verified. */
export const DhikrSource: React.FC<{ dhikr: Dhikr }> = ({ dhikr }) => {
  const { settings } = useApp();
  const isAr = settings.language === 'ar';
  const { source, reference } = dhikr;

  if (!source) {
    return (
      <div dir={isAr ? 'rtl' : 'ltr'} className="source-text text-start text-[11px] leading-relaxed text-text-secondary">
        {reference && <p dir="rtl">{reference}</p>}
        <p className="font-bold text-amber-700 dark:text-amber-400" data-unverified>
          {isAr
            ? 'غير موثّق: لم نجد هذا الذكر في HadeethEnc.com، ولم يُراجع نصه ولا تخريجه.'
            : 'Not verified: we did not find this dhikr in HadeethEnc.com, and its text and reference have not been checked.'}
        </p>
      </div>
    );
  }

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="text-start">
      <p className="source-text whitespace-pre-line text-xs font-bold text-text-secondary" dir="rtl" lang="ar">
        {reference}
      </p>
      {!source.verbatim && (
        <p className="source-text text-[11px] text-text-secondary">
          {isAr
            ? 'الحديث أصل هذا الذكر، وصيغته هنا ليست نقلًا حرفيًا منه.'
            : 'This dhikr is based on the hadith; the wording here is not a word-for-word quote.'}
        </p>
      )}
      <HadithEvidence key={source.hadithId} hadithId={source.hadithId} />
      <SourceCredit
        attribution={hadithAttribution(source.hadithId, 'ar')}
        report={{ type: 'hadith', reference: source.hadithId, language: 'ar' }}
      />
    </div>
  );
};
