import { LocalizedText } from '../types';

/** What the header calls each page; the home page greets instead. */
export const PAGE_TITLES: Record<string, LocalizedText> = {
  home: { ar: 'زاد', en: 'ZAD' },
  adhkar: { ar: 'الأذكار', en: 'Adhkar' },
  quran: { ar: 'القرآن الكريم', en: 'Quran' },
  prayer: { ar: 'مواقيت الصلاة', en: 'Prayer times' },
  hadith: { ar: 'الحديث الشريف', en: 'Hadith' },
  settings: { ar: 'الإعدادات', en: 'Settings' },
  sources: { ar: 'مصادر المحتوى', en: 'Content sources' },
};
