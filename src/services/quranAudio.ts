/**
 * Verse-by-verse Quran audio lives on EveryAyah. The reciter directories are
 * fixed by that provider, see https://everyayah.com/data/recitations.js
 *
 * Keep all EveryAyah URL building here.
 */
export type ReciterStyle = 'murattal' | 'mujawwad' | 'muallim';

export interface Reciter {
  id: string;
  nameAr: string;
  nameEn: string;
  style: ReciterStyle;
  dir: string;
}

const EVERYAYAH_BASE = 'https://everyayah.com/data';

const reciter = (id: string, nameAr: string, nameEn: string, dir: string, style: ReciterStyle = 'murattal'): Reciter => ({
  id, nameAr, nameEn, style, dir,
});

/** All recite Hafs from Asim, the reading of the mushaf in the app. The first is the default. */
export const RECITERS: Reciter[] = [
  reciter('alafasy', 'مشاري راشد العفاسي', 'Mishary Alafasy', 'Alafasy_128kbps'),
  reciter('abdulbasit', 'عبد الباسط عبد الصمد', 'Abdul Basit Abdus-Samad', 'Abdul_Basit_Murattal_192kbps'),
  reciter('husary', 'محمود خليل الحصري', 'Mahmoud Khalil Al-Husary', 'Husary_128kbps'),
  reciter('minshawi', 'محمد صديق المنشاوي', 'Muhammad Siddiq Al-Minshawi', 'Minshawy_Murattal_128kbps'),
  reciter('sudais', 'عبد الرحمن السديس', 'Abdurrahman As-Sudais', 'Abdurrahmaan_As-Sudais_192kbps'),
  reciter('shuraym', 'سعود الشريم', 'Saud Ash-Shuraym', 'Saood_ash-Shuraym_128kbps'),
  reciter('muaiqly', 'ماهر المعيقلي', 'Maher Al-Muaiqly', 'MaherAlMuaiqly128kbps'),
  reciter('dosari', 'ياسر الدوسري', 'Yasser Al-Dosari', 'Yasser_Ad-Dussary_128kbps'),
  reciter('juhany', 'عبد الله عواد الجهني', 'Abdullah Awad Al-Juhany', 'Abdullaah_3awwaad_Al-Juhaynee_128kbps'),
  reciter('ghamdi', 'سعد الغامدي', 'Saad Al-Ghamdi', 'Ghamadi_40kbps'),
  reciter('ajmy', 'أحمد بن علي العجمي', 'Ahmed Al-Ajmy', 'ahmed_ibn_ali_al_ajamy_128kbps'),
  reciter('shatri', 'أبو بكر الشاطري', 'Abu Bakr Ash-Shatri', 'Abu_Bakr_Ash-Shaatree_128kbps'),
  reciter('qatami', 'ناصر القطامي', 'Nasser Al-Qatami', 'Nasser_Alqatami_128kbps'),
  reciter('rifai', 'هاني الرفاعي', 'Hani Ar-Rifai', 'Hani_Rifai_192kbps'),
  reciter('abbad', 'فارس عباد', 'Fares Abbad', 'Fares_Abbad_64kbps'),
  reciter('ayyoub', 'محمد أيوب', 'Muhammad Ayyoub', 'Muhammad_Ayyoub_128kbps'),
  reciter('hudhaify', 'علي الحذيفي', 'Ali Al-Hudhaify', 'Hudhaify_128kbps'),
  reciter('jaber', 'علي جابر', 'Ali Jaber', 'Ali_Jaber_64kbps'),
  reciter('budair', 'صلاح البدير', 'Salah Al-Budair', 'Salah_Al_Budair_128kbps'),
  reciter('abdulbasit_mujawwad', 'عبد الباسط عبد الصمد (مجوّد)', 'Abdul Basit Abdus-Samad (mujawwad)', 'Abdul_Basit_Mujawwad_128kbps', 'mujawwad'),
  reciter('minshawi_mujawwad', 'محمد صديق المنشاوي (مجوّد)', 'Muhammad Siddiq Al-Minshawi (mujawwad)', 'Minshawy_Mujawwad_192kbps', 'mujawwad'),
  reciter('husary_mujawwad', 'محمود خليل الحصري (مجوّد)', 'Mahmoud Khalil Al-Husary (mujawwad)', 'Husary_128kbps_Mujawwad', 'mujawwad'),
  reciter('husary_muallim', 'محمود خليل الحصري (معلّم)', 'Mahmoud Khalil Al-Husary (teaching)', 'Husary_Muallim_128kbps', 'muallim'),
  reciter('sowaid', 'أيمن سويد', 'Ayman Sowaid', 'Ayman_Sowaid_64kbps', 'muallim'),
];

export const RECITER_STYLES: { id: ReciterStyle; labelAr: string; labelEn: string }[] = [
  { id: 'murattal', labelAr: 'مرتّل', labelEn: 'Murattal' },
  { id: 'mujawwad', labelAr: 'مجوّد', labelEn: 'Mujawwad' },
  { id: 'muallim', labelAr: 'معلّم، للحفظ والتعلّم', labelEn: 'Teaching' },
];

const pad3 = (value: number): string => String(value).padStart(3, '0');

/** e.g. everyAyahVerseUrl(2, 255) -> .../Alafasy_128kbps/002255.mp3 */
export const everyAyahVerseUrl = (surah: number, verse: number, reciterId?: string): string => {
  const { dir } = RECITERS.find((r) => r.id === reciterId) ?? RECITERS[0];
  return `${EVERYAYAH_BASE}/${dir}/${pad3(surah)}${pad3(verse)}.mp3`;
};
