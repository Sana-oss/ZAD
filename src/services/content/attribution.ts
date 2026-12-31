import { Attribution, Dhikr, Hadith } from '../../types';
import { hadithAttribution } from './HadeethEncProvider';
import { contentManifest } from './manifest';

type UiLanguage = 'ar' | 'en';

export const REPORT_EMAIL = 'admin@islamhouse.com';

/** What an error report is about. `reference` is "2:255" or a hadith id. */
export interface ReportSubject {
  type: 'translation' | 'tafsir' | 'hadith' | 'dhikr';
  reference: string;
  language: string;
}

export const HISN_ATTRIBUTION: Attribution = {
  sourceName: 'IslamHouse.com',
  sourceUrl: contentManifest.hisn.sourceUrl,
  translationName: {
    ar: 'حصن المسلم من أذكار الكتاب والسنة',
    en: 'Hisn al-Muslim (Fortress of the Muslim)',
  },
  publisher: { ar: 'سعيد بن علي بن وهف القحطاني', en: 'Saʿid bin ʿAli bin Wahf al-Qahtani' },
  fetchedAt: contentManifest.hisn.fetchedAt,
};

export const dhikrAttribution = ({ source }: Dhikr): Attribution =>
  source.kind === 'hadith' ? hadithAttribution(source.hadithId, 'ar') : HISN_ATTRIBUTION;

/** A text may only be shown with a complete source. */
export const hasSource = (a?: Attribution | null): a is Attribution =>
  !!a && !!a.sourceName && !!a.sourceUrl && !!a.fetchedAt;

export const sourceLine = (a: Attribution, ui: UiLanguage): string =>
  `${ui === 'ar' ? 'المصدر' : 'Source'}: ${a.sourceName}`;

/** Text form of a hadith for copying and sharing: complete, with its source. */
export function hadithShareText(hadith: Hadith): string {
  const { text, original, language, attribution } = hadith;
  return [
    ...(language === 'ar' ? [] : [original.hadeeth]),
    text.hadeeth,
    [text.grade, text.takhrij].filter(Boolean).map((s) => `[${s}]`).join(' '),
    `${sourceLine(attribution, language)}\n${attribution.sourceUrl}`,
  ].join('\n\n');
}

export function reportErrorUrl(a: Attribution, subject: ReportSubject): string {
  const name = a.translationName?.en ?? a.sourceName;
  const label = { translation: 'Surah:Ayah', tafsir: 'Surah:Ayah', hadith: 'Hadith id', dhikr: 'Dhikr no.' }[subject.type];
  const body = [
    `Source: ${a.sourceName}`,
    ...(a.translationName ? [`Text: ${a.translationName.en}`] : []),
    `${label}: ${subject.reference}`,
    `Language: ${subject.language}`,
    `Version: ${a.version ?? '-'}`,
    `Link: ${a.sourceUrl}`,
    '',
    'Error / الخطأ:',
    '',
  ].join('\r\n');
  const title = `Error report: ${name} ${subject.reference}`;
  return `mailto:${REPORT_EMAIL}?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
}
