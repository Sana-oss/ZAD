import React, { useEffect, useState } from 'react';
import { Lightbulb } from 'lucide-react';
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
    <div
      className="group relative flex flex-col overflow-hidden rounded-3xl border border-border-custom shadow-sm sm:flex-row"
      id="daily-tip-card"
    >
      {/* Teal icon band */}
      <div className="relative flex items-center justify-center bg-[#005c55] px-4 py-5 sm:w-28 sm:shrink-0">
        <div className="pointer-events-none absolute -left-8 -top-8 h-24 w-24 rounded-full bg-white/10 blur-2xl" />
        <Lightbulb className="relative h-10 w-10 text-accent-gold drop-shadow" />
      </div>

      {/* Content side */}
      <div className="relative flex min-w-0 flex-1 flex-col justify-center bg-surface p-5 text-start" dir={isAr ? 'rtl' : 'ltr'}>
        <span className="source-text mb-2 text-xs font-bold tracking-wide text-amber-700">
          {isAr ? 'فائدة اليوم' : 'Benefit of the Day'}
        </span>
        <SourcedContent
          attribution={hadith.attribution}
          report={{ type: 'hadith', reference: hadith.id, language: hadith.language }}
        >
          <p className="source-text whitespace-pre-line text-sm leading-relaxed text-text-primary" dir={dir} lang={hadith.language}>
            {benefit}
          </p>
          <p className="source-text mt-2 text-xs leading-relaxed text-text-secondary" dir={dir} lang={hadith.language}>
            {isAr ? 'من حديث: ' : 'From the hadith: '}{hadith.text.title}
          </p>
          <HadithEvidence key={hadith.id} hadithId={hadith.id} />
        </SourcedContent>
      </div>
    </div>
  );
};
