import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { hadithService } from '../services/HadithService';
import { Hadith } from '../types';
import { HadithEvidence } from './content/HadithEvidence';
import { SourcedContent } from './content/SourcedContent';

/** One published benefit of a hadith per day, with the hadith it comes from. */
export const BenefitOfTheDay: React.FC = () => {
  const { settings } = useApp();
  const isAr = settings.language === 'ar';
  const [daily, setDaily] = useState<{ hadith: Hadith; benefit: string } | null>(null);

  useEffect(() => {
    let active = true;
    hadithService.getBenefitOfTheDay(settings.language).then(
      (d) => active && setDaily(d),
      (err) => console.error('Could not load the benefit of the day:', err)
    );
    return () => {
      active = false;
    };
  }, [settings.language]);

  if (!daily) return null;
  const { hadith, benefit } = daily;
  const dir = hadith.language === 'ar' ? 'rtl' : 'ltr';

  return (
    <div className="text-start" id="daily-tip-card">
      <SourcedContent
        attribution={hadith.attribution}
        report={{ type: 'hadith', reference: hadith.id, language: hadith.language }}
      >
        <p className="source-text whitespace-pre-line text-base leading-loose text-text-primary" dir={dir} lang={hadith.language}>
          {benefit}
        </p>
        <p className="source-text mt-2 text-xs leading-relaxed text-text-secondary" dir={dir} lang={hadith.language}>
          {isAr ? 'من حديث: ' : 'From the hadith: '}{hadith.text.title}
        </p>
        <HadithEvidence key={hadith.id} hadithId={hadith.id} />
      </SourcedContent>
    </div>
  );
};
