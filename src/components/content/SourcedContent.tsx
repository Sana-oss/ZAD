import React from 'react';
import { ExternalLink, Flag } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Attribution } from '../../types';
import { hasSource, reportErrorUrl, ReportSubject, sourceLine } from '../../services/content/attribution';

interface SourceCreditProps {
  attribution: Attribution;
  report: ReportSubject;
}

/** Name, version, publisher and source of a published text, with "Report an error". */
export const SourceCredit: React.FC<SourceCreditProps> = ({ attribution: a, report }) => {
  const { settings } = useApp();
  const ui = settings.language;
  const isAr = ui === 'ar';

  return (
    <div
      className="mt-3 flex flex-col gap-1 border-t border-border-custom/40 pt-2 text-start text-[11px] leading-relaxed text-text-secondary arabic-text"
      dir={isAr ? 'rtl' : 'ltr'}
      data-source-credit
    >
      {(a.translationName || a.version) && (
        <p>
          {a.translationName && <span className="font-bold">{a.translationName[ui]} </span>}
          {a.version && (
            <span>
              {isAr ? 'الإصدار' : 'version'} <bdi dir="ltr">{a.version}</bdi>
            </span>
          )}
        </p>
      )}
      {a.publisher && <p>{a.publisher[ui]}</p>}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <a
          href={a.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 py-1 font-bold text-primary hover:underline"
        >
          {sourceLine(a, ui)}
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
        <a
          href={reportErrorUrl(a, report)}
          className="inline-flex items-center gap-1 py-1 hover:text-primary hover:underline"
        >
          <Flag className="h-3 w-3" aria-hidden="true" />
          {isAr ? 'الإبلاغ عن خطأ' : 'Report an error'}
        </a>
      </div>
    </div>
  );
};

/**
 * The only way published texts are rendered: the content and its source credit
 * come together, and nothing is shown when the source is missing.
 */
export const SourcedContent: React.FC<React.PropsWithChildren<SourceCreditProps>> = ({
  attribution,
  report,
  children,
}) => {
  if (!hasSource(attribution)) {
    console.error('Refusing to show a text without its source', report);
    return null;
  }
  return (
    <>
      {children}
      <SourceCredit attribution={attribution} report={report} />
    </>
  );
};
