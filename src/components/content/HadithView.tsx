import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Hadith } from '../../types';
import { SourcedContent } from './SourcedContent';

const Heading: React.FC<React.PropsWithChildren> = ({ children }) => (
  <h4 className="source-text mb-2 text-sm font-bold text-primary">{children}</h4>
);

/**
 * A hadith as HadeethEnc publishes it: text, grade and takhrij, and the full
 * explanation behind one button. Nothing is ever cut or added.
 */
export const HadithView: React.FC<{ hadith: Hadith; large?: boolean }> = ({ hadith, large = false }) => {
  const { settings } = useApp();
  const [open, setOpen] = useState(false);
  // Labels follow the interface, texts follow the language of the hadith.
  const isAr = settings.language === 'ar';
  const { text, original, language, words, reference } = hadith;
  const rtl = language === 'ar';
  const dir = rtl ? 'rtl' : 'ltr';
  const body = `whitespace-pre-line text-base leading-loose text-text-primary ${rtl ? 'source-text text-right' : 'text-left'}`;

  return (
    <SourcedContent
      attribution={hadith.attribution}
      report={{ type: 'hadith', reference: hadith.id, language }}
    >
      <div className="flex flex-col gap-5" dir={isAr ? 'rtl' : 'ltr'}>
        <p
          className={`source-text whitespace-pre-line text-right font-semibold leading-loose text-text-primary ${large ? 'text-2xl' : 'text-xl'}`}
          dir="rtl"
          lang="ar"
        >
          {original.hadeeth}
        </p>
        {!rtl && (
          <p
            className={`whitespace-pre-line border-l-4 border-primary/30 py-1 pl-4 text-left font-serif leading-relaxed text-text-secondary ${large ? 'text-lg' : 'text-base'}`}
            dir="ltr"
            lang={language}
          >
            {text.hadeeth}
          </p>
        )}

        <div className="flex flex-wrap gap-2 text-xs font-bold" dir={dir}>
          {text.grade && (
            <span className="source-text whitespace-pre-line rounded-2xl border border-primary/30 bg-primary/10 px-3 py-1 text-primary">
              {text.grade}
            </span>
          )}
          {text.takhrij && (
            <span className="source-text whitespace-pre-line rounded-2xl border border-border-custom bg-background px-3 py-1 text-text-secondary">
              {text.takhrij}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="source-text inline-flex items-center gap-2 self-start rounded-full bg-primary/10 px-4 py-2 text-sm font-bold text-primary hover:bg-primary/15"
        >
          {open
            ? isAr ? 'إخفاء الشرح' : 'Hide explanation'
            : isAr ? 'عرض الشرح' : 'Show explanation'}
          <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>

        {open && (
          <div className="flex flex-col gap-6 border-t border-border-custom pt-5" data-hadith-explanation>
            <section dir={dir}>
              <Heading>{isAr ? 'الشرح' : 'Explanation'}</Heading>
              <p className={body} lang={language}>{text.explanation}</p>
            </section>
            {text.hints.length > 0 && (
              <section dir={dir}>
                <Heading>{isAr ? 'من فوائد الحديث' : 'Benefits from the hadith'}</Heading>
                <ul className={`${body} list-disc space-y-2 ps-5 marker:text-primary`} lang={language}>
                  {text.hints.map((hint, i) => <li key={i}>{hint}</li>)}
                </ul>
              </section>
            )}
            {/* The source publishes these two in Arabic only. */}
            {rtl && words.length > 0 && (
              <section dir="rtl" lang="ar">
                <Heading>معاني الكلمات</Heading>
                <dl className={`${body} space-y-2`}>
                  {words.map((w, i) => (
                    <div key={i}>
                      <dt className="inline font-bold text-primary">{w.word}</dt>
                      {': '}
                      <dd className="inline">{w.meaning}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
            {rtl && reference && (
              <section dir="rtl" lang="ar">
                <Heading>المراجع</Heading>
                <p className={`${body} !text-sm`}>{reference}</p>
              </section>
            )}
          </div>
        )}
      </div>
    </SourcedContent>
  );
};
