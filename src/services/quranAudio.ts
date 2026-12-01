/**
 * Verse-by-verse Quran audio lives on EveryAyah. The reciter directories are
 * fixed by that provider and were previously copy-pasted into every service
 * and into the player, which made it easy for one of them to drift.
 *
 * Keep all EveryAyah URL building here.
 */
export type QuranReciter = 'alafasy' | 'abdulbasit' | 'husary';

const EVERYAYAH_BASE = 'https://everyayah.com/data';

const RECITER_DIRS: Record<QuranReciter, string> = {
  alafasy: 'Alafasy_128kbps',
  abdulbasit: 'Abdul_Basit_Murattal_192kbps',
  husary: 'Husary_128kbps',
};

const pad3 = (value: number): string => String(value).padStart(3, '0');

/** e.g. everyAyahVerseUrl(2, 255) -> .../Alafasy_128kbps/002255.mp3 */
export const everyAyahVerseUrl = (
  surah: number,
  verse: number,
  reciter: QuranReciter = 'alafasy'
): string => `${EVERYAYAH_BASE}/${RECITER_DIRS[reciter]}/${pad3(surah)}${pad3(verse)}.mp3`;
