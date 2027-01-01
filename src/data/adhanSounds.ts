export interface AdhanSound {
  id: string;
  nameAr: string;
  nameEn: string;
  category: 'basic' | 'muezzin';
  isNew?: boolean;
  audioUrl?: string;
}

export const ADHAN_SOUND_OPTIONS: AdhanSound[] = [
  {
    id: 'none',
    nameAr: 'بدون صوت',
    nameEn: 'No sound',
    category: 'basic',
  },
  {
    id: 'silent',
    nameAr: 'إخطار صامت',
    nameEn: 'Silent notification',
    category: 'basic',
  },
  {
    id: 'vibration',
    nameAr: 'اهتزاز فقط',
    nameEn: 'Vibration only',
    category: 'basic',
  },
  {
    id: 'default',
    nameAr: 'الصوت الافتراضي',
    nameEn: 'Default sound',
    category: 'basic',
    audioUrl: '/sounds/makkah.mp3',
  },


  {
    id: 'mishari_alafasy',
    nameAr: 'مشاري راشد العفاسي',
    nameEn: 'Mishary Rashid Alafasy',
    category: 'muezzin',
    audioUrl: '/sounds/mishari-alafasy.mp3',
  },
  {
    id: 'madinah',
    nameAr: 'أذان المدينة المنورة',
    nameEn: 'Adhan of Madinah',
    category: 'muezzin',
    audioUrl: '/sounds/madinah.mp3',
  },
  {
    id: 'makkah',
    nameAr: 'أذان مكة المكرمة',
    nameEn: 'Adhan of Makkah',
    category: 'muezzin',
    audioUrl: '/sounds/makkah.mp3',
  },
  {
    id: 'islam_subhi',
    nameAr: 'الشيخ إسلام صبحي',
    nameEn: 'Islam Sobhi',
    category: 'muezzin',
    audioUrl: '/sounds/asalam-subhi.mp3',
    isNew: true,
  },
  {
    id: 'alaqsa',
    nameAr: 'أذان المسجد الأقصى',
    nameEn: 'Adhan of Al-Aqsa Mosque',
    category: 'muezzin',
    audioUrl: '/sounds/alaqsa.mp3',
    isNew: true,
  },
  {
    id: 'ahmad_alkurdi',
    nameAr: 'أحمد الكردي',
    nameEn: 'Ahmad Al-Kurdi',
    category: 'muezzin',
    audioUrl: '/sounds/ahmad-alkurdi.mp3',
    isNew: true,
  },
  {
    id: 'yasser_aldawsari',
    nameAr: 'ياسر الدوسري',
    nameEn: 'Yasser Al-Dosari',
    category: 'muezzin',
    audioUrl: '/sounds/yasir-aldawsari.mp3',
  },
];

export const ADHAN_TYPES = [
  { id: 'takbeer', labelAr: 'التكبير', labelEn: 'Takbeer' },
  { id: 'full_adhan', labelAr: 'الأذان كاملاً', labelEn: 'Full adhan' },
  { id: 'call', labelAr: 'النداء فقط', labelEn: 'Call only' },
] as const;
