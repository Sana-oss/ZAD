import React from 'react';
import { useApp } from '../../context/AppContext';
import { dhikrAttribution } from '../../services/content/attribution';
import { Dhikr } from '../../types';
import { HadithEvidence } from './HadithEvidence';
import { SourceCredit } from './SourcedContent';

/** The reference of a dhikr and its source: a hadith to open, or its place in Hisn al-Muslim. */
export const DhikrSource: React.FC<{ dhikr: Dhikr }> = ({ dhikr }) => {
  const { settings } = useApp();
  const isAr = settings.language === 'ar';
  const { source, reference } = dhikr;

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="text-start">
      {source.kind === 'hisn' && (
        <p className="source-text mb-1 text-xs text-text-secondary" dir="rtl" lang="ar">
          {source.chapter}
        </p>
      )}
      <p className="source-text whitespace-pre-line text-xs font-bold leading-relaxed text-text-secondary" dir="rtl" lang="ar">
        {reference}
      </p>
      {source.kind === 'hadith' && (
        <>
          {!source.verbatim && (
            <p className="source-text text-[11px] text-text-secondary">
              {isAr
                ? 'الحديث أصل هذا الذكر، وصيغته هنا ليست نقلًا حرفيًا منه.'
                : 'This dhikr is based on the hadith; the wording here is not a word-for-word quote.'}
            </p>
          )}
          <HadithEvidence key={source.hadithId} hadithId={source.hadithId} />
        </>
      )}
      {source.kind === 'hisn' && (
        <p className="source-text mt-1 text-[11px] text-text-secondary">
          {isAr ? 'رقم الذكر في الكتاب' : 'Number in the book'}: <bdi>{source.item}</bdi>
        </p>
      )}
      <SourceCredit
        attribution={dhikrAttribution(dhikr)}
        report={
          source.kind === 'hadith'
            ? { type: 'hadith', reference: source.hadithId, language: 'ar' }
            : { type: 'dhikr', reference: String(source.item), language: 'ar' }
        }
      />
    </div>
  );
};
