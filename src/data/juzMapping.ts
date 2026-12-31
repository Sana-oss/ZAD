export interface JuzInfo {
  juzNumber: number;
  startSurah: number;
  startVerse: number;
  endSurah: number;
  endVerse: number;
  nameAr: string;
  surahNameAr: string;
}

export const JUZ_INFO: JuzInfo[] = [
  { juzNumber: 1, startSurah: 1, startVerse: 1, endSurah: 2, endVerse: 141, nameAr: 'الجزء الأول', surahNameAr: 'الفاتحة — البقرة' },
  { juzNumber: 2, startSurah: 2, startVerse: 142, endSurah: 2, endVerse: 252, nameAr: 'الجزء الثاني', surahNameAr: 'البقرة' },
  { juzNumber: 3, startSurah: 2, startVerse: 253, endSurah: 3, endVerse: 92, nameAr: 'الجزء الثالث', surahNameAr: 'البقرة — آل عمران' },
  { juzNumber: 4, startSurah: 3, startVerse: 93, endSurah: 4, endVerse: 23, nameAr: 'الجزء الرابع', surahNameAr: 'آل عمران — النساء' },
  { juzNumber: 5, startSurah: 4, startVerse: 24, endSurah: 4, endVerse: 147, nameAr: 'الجزء الخامس', surahNameAr: 'النساء' },
  { juzNumber: 6, startSurah: 4, startVerse: 148, endSurah: 5, endVerse: 81, nameAr: 'الجزء السادس', surahNameAr: 'النساء — المائدة' },
  { juzNumber: 7, startSurah: 5, startVerse: 82, endSurah: 6, endVerse: 110, nameAr: 'الجزء السابع', surahNameAr: 'المائدة — الأنعام' },
  { juzNumber: 8, startSurah: 6, startVerse: 111, endSurah: 7, endVerse: 87, nameAr: 'الجزء الثامن', surahNameAr: 'الأنعام — الأعراف' },
  { juzNumber: 9, startSurah: 7, startVerse: 88, endSurah: 8, endVerse: 40, nameAr: 'الجزء التاسع', surahNameAr: 'الأعراف — الأنفال' },
  { juzNumber: 10, startSurah: 8, startVerse: 41, endSurah: 9, endVerse: 92, nameAr: 'الجزء العاشر', surahNameAr: 'الأنفال — التوبة' },
  { juzNumber: 11, startSurah: 9, startVerse: 93, endSurah: 11, endVerse: 5, nameAr: 'الجزء الحادي عشر', surahNameAr: 'التوبة — هود' },
  { juzNumber: 12, startSurah: 11, startVerse: 6, endSurah: 12, endVerse: 52, nameAr: 'الجزء الثاني عشر', surahNameAr: 'هود — يوسف' },
  { juzNumber: 13, startSurah: 12, startVerse: 53, endSurah: 14, endVerse: 52, nameAr: 'الجزء الثالث عشر', surahNameAr: 'يوسف — إبراهيم' },
  { juzNumber: 14, startSurah: 15, startVerse: 1, endSurah: 16, endVerse: 128, nameAr: 'الجزء الرابع عشر', surahNameAr: 'الحجر — النحل' },
  { juzNumber: 15, startSurah: 17, startVerse: 1, endSurah: 18, endVerse: 74, nameAr: 'الجزء الخامس عشر', surahNameAr: 'الإسراء — الكهف' },
  { juzNumber: 16, startSurah: 18, startVerse: 75, endSurah: 20, endVerse: 135, nameAr: 'الجزء السادس عشر', surahNameAr: 'الكهف — طه' },
  { juzNumber: 17, startSurah: 21, startVerse: 1, endSurah: 22, endVerse: 78, nameAr: 'الجزء السابع عشر', surahNameAr: 'الأنبياء — الحج' },
  { juzNumber: 18, startSurah: 23, startVerse: 1, endSurah: 25, endVerse: 20, nameAr: 'الجزء الثامن عشر', surahNameAr: 'المؤمنون — الفرقان' },
  { juzNumber: 19, startSurah: 25, startVerse: 21, endSurah: 27, endVerse: 55, nameAr: 'الجزء التاسع عشر', surahNameAr: 'الفرقان — النمل' },
  { juzNumber: 20, startSurah: 27, startVerse: 56, endSurah: 29, endVerse: 45, nameAr: 'الجزء العشرون', surahNameAr: 'النمل — العنكبوت' },
  { juzNumber: 21, startSurah: 29, startVerse: 46, endSurah: 33, endVerse: 30, nameAr: 'الجزء الحادي والعشرون', surahNameAr: 'العنكبوت — الأحزاب' },
  { juzNumber: 22, startSurah: 33, startVerse: 31, endSurah: 36, endVerse: 27, nameAr: 'الجزء الثاني والعشرون', surahNameAr: 'الأحزاب — يس' },
  { juzNumber: 23, startSurah: 36, startVerse: 28, endSurah: 39, endVerse: 31, nameAr: 'الجزء الثالث والعشرون', surahNameAr: 'يس — الزمر' },
  { juzNumber: 24, startSurah: 39, startVerse: 32, endSurah: 41, endVerse: 46, nameAr: 'الجزء الرابع والعشرون', surahNameAr: 'الزمر — فصلت' },
  { juzNumber: 25, startSurah: 41, startVerse: 47, endSurah: 45, endVerse: 37, nameAr: 'الجزء الخامس والعشرون', surahNameAr: 'فصلت — الجاثية' },
  { juzNumber: 26, startSurah: 46, startVerse: 1, endSurah: 51, endVerse: 30, nameAr: 'الجزء السادس والعشرون', surahNameAr: 'الأحقاف — الذاريات' },
  { juzNumber: 27, startSurah: 51, startVerse: 31, endSurah: 57, endVerse: 29, nameAr: 'الجزء السابع والعشرون', surahNameAr: 'الذاريات — الحديد' },
  { juzNumber: 28, startSurah: 58, startVerse: 1, endSurah: 66, endVerse: 12, nameAr: 'الجزء الثامن والعشرون', surahNameAr: 'المجادلة — التحريم' },
  { juzNumber: 29, startSurah: 67, startVerse: 1, endSurah: 77, endVerse: 50, nameAr: 'الجزء التاسع والعشرون', surahNameAr: 'الملك — المرسلات' },
  { juzNumber: 30, startSurah: 78, startVerse: 1, endSurah: 114, endVerse: 6, nameAr: 'الجزء الثلاثون', surahNameAr: 'النبأ — الناس' },
];

export const TOTAL_PAGES = 604;
