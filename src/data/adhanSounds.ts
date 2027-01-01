import type { AdhanSettings } from '../types';

export interface Muezzin {
  id: string;
  nameAr: string;
  nameEn: string;
}

/**
 * The recordings are public/sounds/<id>.mp3 for the website and res/raw/<id>.mp3
 * for the Android app (its notifications, and the page through SoundFiles.java), each with its two parts:
 * <id>_takbeer and <id>_call.
 */
export const MUEZZINS: Muezzin[] = [
  { id: 'makkah', nameAr: 'أذان مكة المكرمة', nameEn: 'Adhan of Makkah' },
  { id: 'madinah', nameAr: 'أذان المدينة المنورة', nameEn: 'Adhan of Madinah' },
  { id: 'alaqsa', nameAr: 'أذان المسجد الأقصى', nameEn: 'Adhan of Al-Aqsa Mosque' },
  { id: 'mishari_alafasy', nameAr: 'مشاري راشد العفاسي', nameEn: 'Mishary Rashid Alafasy' },
  { id: 'yasser_aldawsari', nameAr: 'ياسر الدوسري', nameEn: 'Yasser Al-Dosari' },
  { id: 'islam_subhi', nameAr: 'إسلام صبحي', nameEn: 'Islam Sobhi' },
  { id: 'ahmad_alkurdi', nameAr: 'أحمد الكردي', nameEn: 'Ahmad Al-Kurdi' },
];

/**
 * The adhan of Fajr, with "as-salatu khayrun mina-n-nawm", which the recordings
 * above do not have. Full and call only: its takbeers are those of any adhan.
 */
export const FAJR_ADHAN = 'fajr';

export const ADHAN_TYPES = [
  { id: 'full_adhan', labelAr: 'أذان كامل', labelEn: 'Full adhan', noteAr: 'الأذان من أوله إلى آخره', noteEn: 'From beginning to end' },
  { id: 'call', labelAr: 'نداء فقط', labelEn: 'Call only', noteAr: '«حي على الصلاة» و«حي على الفلاح»', noteEn: '“Hayya ʿala-s-salah” and “hayya ʿala-l-falah”' },
  { id: 'takbeer', labelAr: 'تكبير', labelEn: 'Takbeer', noteAr: 'التكبيرات الأربع في أول الأذان', noteEn: 'The four takbeers that open the adhan' },
] as const;

/** Alerts without a muezzin. 'phone' is the notification sound of the phone, in the app only. */
export const QUIET_ALERTS = [
  { id: 'phone', nameAr: 'صوت إشعار الهاتف', nameEn: 'Notification sound of the phone' },
  { id: 'vibration', nameAr: 'اهتزاز فقط', nameEn: 'Vibration only' },
  { id: 'silent', nameAr: 'إشعار صامت', nameEn: 'Silent notification' },
] as const;

export const DEFAULT_ADHAN: AdhanSettings = { type: 'full_adhan', soundOption: 'makkah', volume: 80 };

/** The saved choice, with the names that older versions used. */
export const adhanChoice = (saved?: AdhanSettings): AdhanSettings => {
  const adhan = { ...DEFAULT_ADHAN, ...saved };
  const soundOption = { none: 'silent', default: 'makkah' }[adhan.soundOption] ?? adhan.soundOption;
  const known = soundOption === FAJR_ADHAN || [...MUEZZINS, ...QUIET_ALERTS].some((s) => s.id === soundOption);
  return { ...adhan, soundOption: known ? soundOption : DEFAULT_ADHAN.soundOption };
};

/** Name of the recording without its extension, or null for an alert without a muezzin. */
export const adhanFile = ({ soundOption, type }: AdhanSettings): string | null =>
  soundOption === FAJR_ADHAN || MUEZZINS.some((m) => m.id === soundOption) ? soundOption + (type === 'full_adhan' ? '' : `_${type}`) : null;

/** What the saved choice means at Fajr. */
export const fajrChoice = (saved?: AdhanSettings): AdhanSettings => {
  const adhan = adhanChoice(saved);
  const own = adhanFile(adhan) !== null && adhan.type !== 'takbeer' && !adhan.sameAtFajr;
  return own ? { ...adhan, soundOption: FAJR_ADHAN } : adhan;
};
