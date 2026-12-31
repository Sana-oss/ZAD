import React from 'react';
import { useApp } from '../../context/AppContext';
import { QuranTextKind } from '../../types';
import { QuranTextState } from '../../hooks/useQuranText';
import { SourcedContent } from './SourcedContent';

interface QuranTextProps {
  kind: QuranTextKind;
  source: QuranTextState;
  sura: number;
  aya: number;
}

/** Published translation or tafsir of one verse: complete, with its notes and source. */
export const QuranText: React.FC<QuranTextProps> = ({ kind, source, sura, aya }) => {
  const { settings } = useApp();
  const isAr = settings.language === 'ar';

  if (source.status === 'idle' || source.status === 'loading') {
    return (
      <div className="flex items-center justify-center py-4" role="status">
        <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-primary" />
      </div>
    );
  }

  const entry = source.getEntry(sura, aya);
  if (!entry) {
    return (
      <p className="source-text text-start text-xs text-text-secondary" dir={isAr ? 'rtl' : 'ltr'}>
        {isAr ? 'تعذّر تحميل النص. حاول مرة أخرى.' : 'The text could not be loaded. Please try again.'}
      </p>
    );
  }

  const rtl = entry.direction === 'rtl';
  return (
    <SourcedContent
      attribution={entry.attribution}
      report={{ type: kind, reference: `${sura}:${aya}`, language: entry.language }}
    >
      {entry.text ? (
        <div dir={entry.direction} lang={entry.language} className={rtl ? 'source-text text-right' : 'font-sans text-left'}>
          <p
            className={`whitespace-pre-line text-sm leading-relaxed ${
              kind === 'tafsir' ? 'font-semibold text-text-primary' : 'text-text-secondary'
            }`}
          >
            {entry.text}
          </p>
          {entry.footnotes && (
            <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-text-secondary">{entry.footnotes}</p>
          )}
        </div>
      ) : (
        <p className="source-text text-start text-xs text-text-secondary" dir={isAr ? 'rtl' : 'ltr'}>
          {isAr ? 'لا يوجد نص لهذه الآية في هذا المصدر.' : 'This source has no text for this verse.'}
        </p>
      )}
    </SourcedContent>
  );
};
