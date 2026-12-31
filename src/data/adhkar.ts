import { Dhikr, Category } from '../types';
import sources from './adhkarSources.json';

/**
 * Adhkar listed in adhkarSources.json are backed by a published hadith, which
 * gives them their text, grade and reference (`npm run content:check` compares
 * them word for word). A source without `text` backs a dhikr written here.
 * The other adhkar have not been found in HadeethEnc and stay hidden until they
 * get a source there.
 */
type RawDhikr = Pick<Dhikr, 'id' | 'category' | 'count'> &
  Partial<Pick<Dhikr, 'text' | 'translation' | 'reference' | 'benefit'>>;

const RAW_CATEGORIES: Omit<Category, 'badge'>[] = [
  {
    id: 'morning',
    nameAr: 'أذكار الصباح',
    nameEn: 'Morning Adhkar',
    descriptionAr: 'نور لصباحك وبركة ليومك',
    descriptionEn: 'Light for your morning and blessing for your day',
    icon: 'Sun',
    color: '#D4A017',
  },
  {
    id: 'evening',
    nameAr: 'أذكار المساء',
    nameEn: 'Evening Adhkar',
    descriptionAr: 'طمأنينة لقلبك في نهاية اليوم',
    descriptionEn: 'Tranquility for your heart at the end of the day',
    icon: 'Moon',
    color: '#1F6C3A',
  },
  {
    id: 'sleep',
    nameAr: 'أذكار النوم',
    nameEn: 'Sleep Adhkar',
    descriptionAr: 'حفظ وهدوء لنوم هانئ',
    descriptionEn: 'Protection and peace for a restful sleep',
    icon: 'Bed',
    color: '#0F766E',
  },
  {
    id: 'prayer_after',
    nameAr: 'أذكار بعد الصلاة',
    nameEn: 'After Prayer Adhkar',
    descriptionAr: 'تثبيت للأجر بعد الفريضة',
    descriptionEn: 'Securing reward after the obligatory prayer',
    icon: 'Compass',
    color: '#7F4025',
  },
  {
    id: 'entering_home',
    nameAr: 'أذكار دخول المنزل',
    nameEn: 'Entering Home',
    descriptionAr: 'بركة وطمأنينة عند عودتك',
    descriptionEn: 'Blessing and peace when you return home',
    icon: 'Home',
    color: '#6B21A8',
  },
  {
    id: 'leaving_home',
    nameAr: 'أذكار الخروج من المنزل',
    nameEn: 'Leaving Home',
    descriptionAr: 'حماية وحفظ عند الخروج',
    descriptionEn: 'Protection and safeguard when leaving',
    icon: 'DoorOpen',
    color: '#B45309',
  },
  {
    id: 'eating',
    nameAr: 'أذكار الطعام',
    nameEn: 'Eating Adhkar',
    descriptionAr: 'بركة في الطعام والشراب',
    descriptionEn: 'Blessings in food and drink',
    icon: 'UtensilsCrossed',
    color: '#059669',
  },
  {
    id: 'yawning',
    nameAr: 'أذكار التثاؤب',
    nameEn: 'Yawning Adhkar',
    descriptionAr: 'ما يقال عند التثاؤب',
    descriptionEn: 'What to say when yawning',
    icon: 'Smile',
    color: '#DC2626',
  },
  {
    id: 'toilet',
    nameAr: 'أذكار الخلاء',
    nameEn: 'Toilet Adhkar',
    descriptionAr: 'آداب و أذكار دخول الخلاء',
    descriptionEn: 'Etiquette and adhkar for the toilet',
    icon: 'Droplets',
    color: '#475569',
  },
  {
    id: 'sickness',
    nameAr: 'أذكار المرض',
    nameEn: 'Sickness Adhkar',
    descriptionAr: 'دعاء و شفاء للمريض',
    descriptionEn: 'Supplication and healing for the sick',
    icon: 'HeartPulse',
    color: '#E11D48',
  },
  {
    id: 'fear',
    nameAr: 'أذكار الخوف',
    nameEn: 'Fear Adhkar',
    descriptionAr: 'ما يقال عند الخوف من الناس',
    descriptionEn: 'What to say when fearing people',
    icon: 'Shield',
    color: '#1D4ED8',
  },
  {
    id: 'sadness',
    nameAr: 'أذكار الحزن',
    nameEn: 'Sadness Adhkar',
    descriptionAr: 'طمأنينة للقلب الحزين',
    descriptionEn: 'Tranquility for the sad heart',
    icon: 'Heart',
    color: '#7C3AED',
  },
  {
    id: 'istikhara',
    nameAr: 'صلاة الاستخارة',
    nameEn: 'Istikhara Prayer',
    descriptionAr: 'طلب الخيرة من الله في الأمور',
    descriptionEn: 'Seeking Allah\'s choice in matters',
    icon: 'Search',
    color: '#0891B2',
  },
  {
    id: 'travel',
    nameAr: 'أذكار السفر',
    nameEn: 'Travel Adhkar',
    descriptionAr: 'حماية وبركة أثناء السفر',
    descriptionEn: 'Protection and blessing during travel',
    icon: 'Plane',
    color: '#2563EB',
  },
  {
    id: 'witr',
    nameAr: 'صلاة الوتر',
    nameEn: 'Witr Prayer',
    descriptionAr: 'صلاة الوتر وأذكارها',
    descriptionEn: 'The Witr prayer and its adhkar',
    icon: 'Moon',
    color: '#4338CA',
  },
  {
    id: 'tasbih',
    nameAr: 'التسبيح',
    nameEn: 'Tasbih',
    descriptionAr: 'أذكار التسبيح والحمد والتكبير',
    descriptionEn: 'Glorification, praise and magnification of Allah',
    icon: 'Sparkles',
    color: '#D97706',
  },
];

const RAW_DHIKR_LIST: RawDhikr[] = [
  // ═══════════════════════════════════════
  //Morning Adhkar (18 adhkar)
  // ═══════════════════════════════════════
  {
    id: 'm1',
    category: 'morning',
    text: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ. رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذَا الْيَوْمِ وَخَيْرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ.',
    translation: 'We have reached the morning and at this very time all sovereignty belongs to Allah, and all praise is due to Allah. There is no deity but Allah, alone, with no partner. His is the dominion and to Him is praise, and He is over all things competent. O Allah, I ask You for the good of this day and the good after it, and I seek refuge in You from the evil of this day and the evil after it. O Allah, I seek refuge in You from laziness and the evil of old age.',
    count: 1,
  },
  {
    id: 'm2',
    category: 'morning',
    translation: 'In the Name of Allah, with Whose Name nothing on earth or in heaven can cause harm, and He is the All-Hearing, All-Knowing.',
    count: 3,
  },
  {
    id: 'm3',
    category: 'morning',
    text: 'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ.',
    translation: 'Allah is sufficient for me. There is no deity but He. In Him I place my trust, and He is the Lord of the Great Throne.',
    reference: 'رواه أبو داود',
    benefit: 'من قالها حين يصبح وحين يمسي سبع مرات كفاه الله ما أهمه من أمر الدنيا والآخرة.',
    count: 7,
  },
  {
    id: 'm4',
    category: 'morning',
    text: 'رَضِيتُ بِاللَّهِ رَبَّاً، وَبِالْإِسْلَامِ دِينَاً، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيَّاً.',
    translation: 'I am pleased with Allah as my Lord, with Islam as my religion, and with Muhammad as my Prophet.',
    reference: 'رواه الترمذي',
    benefit: 'من قالها ثلاثاً حين يصبح وثلاثاً حين يمسي كان حقاً على الله أن يرضيه يوم القيامة.',
    count: 3,
  },
  {
    id: 'm5',
    category: 'morning',
    translation: 'O Allah, by You we enter the morning and by You we enter the evening, by You we live and by You we die, and to You is the resurrection.',
    count: 1,
  },
  {
    id: 'm6',
    category: 'morning',
    translation: 'Glory be to Allah and His is the praise, by the number of His creation, by His pleasure, by the weight of His Throne, and by the extent of His words.',
    count: 3,
  },
  {
    id: 'm7',
    category: 'morning',
    translation: 'Glory be to Allah and His is the praise.',
    count: 100,
  },
  {
    id: 'm8',
    category: 'morning',
    translation: 'There is no deity but Allah alone, with no partner. His is the dominion and to Him is praise, and He is over all things competent.',
    count: 10,
  },
  {
    id: 'm9',
    category: 'morning',
    translation: 'I ask Allah for forgiveness and I repent to Him.',
    count: 100,
  },
  {
    id: 'm10',
    category: 'morning',
    text: 'اللَّهُمَّ إِنِّي أَصْبَحْتُ أُشْهِدُكَ وَأُشْهِدُ حَمَلَةَ عَرْشِكَ، وَمَلائِكَتَكَ وَجَمِيعَ خَلْقِكَ، أَنَّكَ أَنْتَ اللهُ لَا إِلَهَ إِلَّا أَنْتَ وَحْدَكَ لَا شَرِيكَ لَكَ، وَأَنَّ مُحَمَّدًا عَبْدُكَ وَرَسُولُكَ.',
    translation: 'O Allah, I have entered upon You with the morning, calling You and the bearers of Your Throne, Your angels, and all of Your creation to witness that You are Allah, there is no deity but You alone, with no partner, and that Muhammad is Your servant and Messenger.',
    reference: 'رواه أبو داود',
    benefit: 'من قالها أربع مرات أعتقه الله من النار.',
    count: 4,
  },
  {
    id: 'm11',
    category: 'morning',
    text: 'اللَّهُمَّ مَا أَصْبَحَ بِي مِنْ نِعْمَةٍ أَوْ بِأَحَدٍ مِنْ خَلْقِكَ فَمِنْكَ وَحْدَكَ لَا شَرِيكَ لَكَ، فَلَكَ الْحَمْدُ وَلَكَ الشُّكْرُ.',
    translation: 'O Allah, whatever blessing I have received this morning or any one of Your creation has received, it is from You alone, with no partner. For You is all praise and all gratitude.',
    reference: 'رواه أبو داود',
    benefit: 'من قالها حين يصبح فقد أدى شكر يومه.',
    count: 1,
  },
  {
    id: 'm12',
    category: 'morning',
    text: 'اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلَّا أَنْتَ.',
    translation: 'O Allah, grant me health in my body. O Allah, grant me health in my hearing. O Allah, grant me health in my sight. There is no deity but You.',
    reference: 'رواه أبو داود',
    benefit: 'كان النبي صلى الله عليه وسلم يقولها ثلاثاً حين يصبح وثلاثاً حين يمسي.',
    count: 3,
  },
  {
    id: 'm13',
    category: 'morning',
    text: 'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ.',
    translation: 'Allah is sufficient for me. There is no deity but He. In Him I place my trust, and He is the Lord of the Great Throne.',
    reference: 'رواه أبو داود',
    benefit: 'من قالها سبع مرات كفاه الله ما أهمه.',
    count: 7,
  },
  {
    id: 'm14',
    category: 'morning',
    count: 1,
  },
  {
    id: 'm15',
    category: 'morning',
    text: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْكُفْرِ، وَالْفَقْرِ، وَأَعُوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ، لَا إِلَهَ إِلَّا أَنْتَ.',
    translation: 'O Allah, I seek refuge in You from disbelief, poverty, and I seek refuge in You from the punishment of the grave. There is no deity but You.',
    reference: 'رواه أبو داود',
    benefit: 'دعاء بالحماية من الكفر والفقر وعذاب القبر.',
    count: 3,
  },
  {
    id: 'm16',
    category: 'morning',
    text: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ، بِرَحْمَتِكَ يَا أَرْحَمَ الرَّاحِمِينَ.',
    translation: 'O Allah, I ask You from Your bounty, by Your mercy, O Most Merciful of those who show mercy.',
    reference: 'رواه الطبراني',
    benefit: 'سؤال الله من فضله ورحمته الواسعة.',
    count: 1,
  },
  {
    id: 'm17',
    category: 'morning',
    text: 'أَصْبَحْنَا عَلَى فِطْرَةِ الْإِسْلَامِ، وَعَلَى كَلِمَةِ الْإِخْلَاصِ، وَعَلَى دِينِ نَبِيِّنَا مُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ، وَعَلَى مِلَّةِ أَبِينَا إِبْرَاهِيمَ حَنِيفاً مُسْلِماً وَمَا كَانَ مِنَ الْمُشْرِكِينَ.',
    translation: 'We have entered upon the morning upon the nature of Islam, upon the word of sincerity, upon the religion of our Prophet Muhammad, upon the faith of our father Abraham, a monotheist Muslim, and he was not of the polytheists.',
    reference: 'رواه أحمد',
    benefit: 'من قالها حين يصبح أدى شكر يومه.',
    count: 1,
  },
  {
    id: 'm18',
    category: 'morning',
    count: 100,
  },

  // ═══════════════════════════════════════
  // Evening Adhkar (18 adhkar)
  // ═══════════════════════════════════════
  {
    id: 'e1',
    category: 'evening',
    text: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ. رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ.',
    translation: 'We have reached the evening and at this very time all sovereignty belongs to Allah, and all praise is due to Allah. There is no deity but Allah alone, with no partner. His is the dominion and to Him is praise, and He is over all things competent.',
    count: 1,
  },
  {
    id: 'e2',
    category: 'evening',
    translation: 'In the Name of Allah, with Whose Name nothing on earth or in heaven can cause harm, and He is the All-Hearing, All-Knowing.',
    count: 3,
  },
  {
    id: 'e3',
    category: 'evening',
    translation: 'I seek refuge in the Perfect Words of Allah from the evil of what He has created.',
    count: 3,
  },
  {
    id: 'e4',
    category: 'evening',
    count: 1,
  },
  {
    id: 'e5',
    category: 'evening',
    text: 'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ.',
    translation: 'Allah is sufficient for me. There is no deity but He. In Him I place my trust, and He is the Lord of the Great Throne.',
    reference: 'رواه أبو داود',
    benefit: 'تكفي العبد ما أهمه من أمر دنياه وآخرته.',
    count: 7,
  },
  {
    id: 'e6',
    category: 'evening',
    translation: 'Glory be to Allah and His is the praise.',
    count: 100,
  },
  {
    id: 'e7',
    category: 'evening',
    translation: 'There is no deity but Allah alone, with no partner. His is the dominion and to Him is praise, and He is over all things competent.',
    count: 10,
  },
  {
    id: 'e8',
    category: 'evening',
    translation: 'I ask Allah for forgiveness and I repent to Him.',
    count: 100,
  },
  {
    id: 'e9',
    category: 'evening',
    text: 'اللَّهُمَّ إِنِّي أَمْسَيْتُ أُشْهِدُكَ وَأُشْهِدُ حَمَلَةَ عَرْشِكَ، وَمَلائِكَتَكَ وَجَمِيعَ خَلْقِكَ، أَنَّكَ أَنْتَ اللهُ لَا إِلَهَ إِلَّا أَنْتَ وَحْدَكَ لَا شَرِيكَ لَكَ، وَأَنَّ مُحَمَّدًا عَبْدُكَ وَرَسُولُكَ.',
    translation: 'O Allah, I have entered upon You with the evening, calling You and the bearers of Your Throne, Your angels, and all of Your creation to witness that You are Allah, there is no deity but You alone, with no partner, and that Muhammad is Your servant and Messenger.',
    reference: 'رواه أبو داود',
    benefit: 'من قالها أربع مرات أعتقه الله من النار.',
    count: 4,
  },
  {
    id: 'e10',
    category: 'evening',
    text: 'اللَّهُمَّ مَا أَمْسَى بِي مِنْ نِعْمَةٍ أَوْ بِأَحَدٍ مِنْ خَلْقِكَ فَمِنْكَ وَحْدَكَ لَا شَرِيكَ لَكَ، فَلَكَ الْحَمْدُ وَلَكَ الشُّكْرُ.',
    translation: 'O Allah, whatever blessing I have received this evening or any one of Your creation has received, it is from You alone, with no partner. For You is all praise and all gratitude.',
    reference: 'رواه أبو داود',
    benefit: 'من قالها حين يمسي فقد أدى شكر ليلته.',
    count: 1,
  },
  {
    id: 'e11',
    category: 'evening',
    text: 'اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلَّا أَنْتَ.',
    translation: 'O Allah, grant me health in my body. O Allah, grant me health in my hearing. O Allah, grant me health in my sight. There is no deity but You.',
    reference: 'رواه أبو داود',
    benefit: 'كان النبي صلى الله عليه وسلم يقولها ثلاثاً حين يمسي.',
    count: 3,
  },
  {
    id: 'e12',
    category: 'evening',
    count: 1,
  },
  {
    id: 'e13',
    category: 'evening',
    text: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْكُفْرِ، وَالْفَقْرِ، وَأَعُوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ، لَا إِلَهَ إِلَّا أَنْتَ.',
    translation: 'O Allah, I seek refuge in You from disbelief, poverty, and I seek refuge in You from the punishment of the grave. There is no deity but You.',
    reference: 'رواه أبو داود',
    benefit: 'دعاء بالحماية من الكفر والفقر وعذاب القبر.',
    count: 3,
  },
  {
    id: 'e14',
    category: 'evening',
    text: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ، بِرَحْمَتِكَ يَا أَرْحَمَ الرَّاحِمِينَ.',
    translation: 'O Allah, I ask You from Your bounty, by Your mercy, O Most Merciful of those who show mercy.',
    reference: 'رواه الطبراني',
    benefit: 'سؤال الله من فضله ورحمته الواسعة.',
    count: 1,
  },
  {
    id: 'e15',
    category: 'evening',
    text: 'أَمْسَيْنَا عَلَى فِطْرَةِ الْإِسْلَامِ، وَعَلَى كَلِمَةِ الْإِخْلَاصِ، وَعَلَى دِينِ نَبِيِّنَا مُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ، وَعَلَى مِلَّةِ أَبِينَا إِبْرَاهِيمَ حَنِيفاً مُسْلِماً وَمَا كَانَ مِنَ الْمُشْرِكِينَ.',
    translation: 'We have entered upon the evening upon the nature of Islam, upon the word of sincerity, upon the religion of our Prophet Muhammad, upon the faith of our father Abraham.',
    reference: 'رواه أحمد',
    benefit: 'من قالها حين يمسي أدى شكر ليلته.',
    count: 1,
  },
  {
    id: 'e16',
    category: 'evening',
    text: 'اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ.',
    translation: 'O Allah, protect me from Your punishment on the Day You resurrect Your servants.',
    reference: 'رواه الترمذي',
    benefit: 'كان الرسول صلى الله عليه وسلم يقولها م夜里.',
    count: 1,
  },
  {
    id: 'e17',
    category: 'evening',
    count: 100,
  },
  {
    id: 'e18',
    category: 'evening',
    translation: 'I seek refuge in the Perfect Words of Allah from the evil of what He has created.',
    count: 3,
  },

  // ═══════════════════════════════════════
  // Sleep Adhkar (12 adhkar)
  // ═══════════════════════════════════════
  {
    id: 's1',
    category: 'sleep',
    count: 1,
  },
  {
    id: 's2',
    category: 'sleep',
    count: 3,
  },
  {
    id: 's3',
    category: 'sleep',
    translation: 'In Your name, O Allah, I die and I live.',
    count: 1,
  },
  {
    id: 's4',
    category: 'sleep',
    text: 'قُلْ هُوَ اللَّهُ أَحَدٌ، اللَّهُ الصَّمَدُ، لَمْ يَلِدْ وَلَمْ يُولَدْ، وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ. قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ، مِن شَرِّ مَا خَلَقَ، وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ، وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ، وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ. قُلْ أَعُوذُ بِرَبِّ النَّاسِ، مَلِكِ النَّاسِ، إِلَهِ النَّاسِ، مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ، الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ، مِنَ الْجِنَّةِ وَالنَّاسِ.',
    translation: 'Recitation of Surah Al-Ikhlas, Al-Falaq, and An-Nas (the three Quls).',
    count: 3,
  },
  {
    id: 's5',
    category: 'sleep',
    text: 'اللَّهُمَّ بِاسْمِكَ أَحْيَا وَبِاسْمِكَ أَمُوتُ.',
    translation: 'O Allah, in Your name I live and in Your name I die.',
    reference: 'رواه البخاري ومسلم',
    benefit: 'تقال عند الاستيقاظ من النوم.',
    count: 1,
  },
  {
    id: 's6',
    category: 'sleep',
    count: 1,
  },
  {
    id: 's7',
    category: 'sleep',
    count: 1,
  },
  {
    id: 's8',
    category: 'sleep',
    text: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ.',
    translation: 'We have reached the evening and at this very time all sovereignty belongs to Allah, and all praise is due to Allah.',
    count: 1,
  },
  {
    id: 's9',
    category: 'sleep',
    count: 1,
  },
  {
    id: 's10',
    category: 'sleep',
    text: 'سُبْحَانَ اللهِ (٣٣) - الْحَمْدُ لِلَّهِ (٣٣) - اللَّهُ أَكْبَرُ (٣٤).',
    translation: 'Glory be to Allah (33), Praise be to Allah (33), Allah is the Greatest (34).',
    count: 1,
  },
  {
    id: 's11',
    category: 'sleep',
    text: 'اللَّهُمَّ اغْفِرْ لِي ذَنْبِي كُلَّهُ، دِقَّهُ وَجِلَّهُ، وَأَوَّلَهُ وَآخِرَهُ، وَعَلَانِيَتَهُ وَسِرَّهُ.',
    translation: 'O Allah, forgive me all my sins, the minor and the major, the first and the last, the open and the secret.',
    reference: 'رواه مسلم',
    benefit: 'من قالها حين ينام غُفر له ذنوبه.',
    count: 1,
  },
  {
    id: 's12',
    category: 'sleep',
    text: 'اللَّهُمَّ لَا تُؤَاخِذْنِي بِمَا تَعْلَمُ مِنِّي وَلَا تُفَتِّشْنِي بِمَا تَعْلَمُ مِنِّي، وَلَا تُؤَاخِذْنِي بِمَا تَعْلَمُ مِنِّي.',
    translation: 'O Allah, do not hold me accountable for what You know of me, and do not test me with what You know of me, and do not hold me accountable for what You know of me.',
    reference: 'رواه الطبراني',
    benefit: 'دعاء بالرحمة والمغفرة قبل النوم.',
    count: 1,
  },

  // ═══════════════════════════════════════
  // After Prayer Adhkar (10 adhkar)
  // ═══════════════════════════════════════
  {
    id: 'p1',
    category: 'prayer_after',
    text: 'أَسْتَغْفِرُ اللهَ (ثلاثًا)، اللَّهُمَّ أَنْتَ السَّلَامُ، وَمِنْكَ السَّلَامُ، تَبَارَكْتَ ذَا الْجَلَالِ وَالْإِكْرَامِ.',
    translation: 'I ask Allah for forgiveness (three times). O Allah, You are peace and from You is peace. Blessed are You, O Possessor of majesty and honor.',
    count: 1,
  },
  {
    id: 'p2',
    category: 'prayer_after',
    translation: 'There is no deity but Allah alone, Who has no partner. His is the dominion and to Him is praise, and He is over all things competent. O Allah, none can withhold what You give, and none can give what You withhold, and the might of the mighty does not benefit him against You.',
    count: 1,
  },
  {
    id: 'p3',
    category: 'prayer_after',
    text: 'سُبْحَانَ اللهِ (٣٣ مرة) - الْحَمْدُ لِلَّهِ (٣٣ مرة) - اللَّهُ أَكْبَرُ (٣٣ مرة).',
    translation: 'Glory be to Allah (33 times), Praise be to Allah (33 times), Allah is the Greatest (33 times).',
    count: 33,
  },
  {
    id: 'p4',
    category: 'prayer_after',
    translation: 'There is no deity but Allah alone, with no partner. His is the dominion and to Him is praise, and He is over all things competent.',
    count: 10,
  },
  {
    id: 'p5',
    category: 'prayer_after',
    translation: 'Glory be to Allah, and Praise be to Allah, and There is no deity but Allah, and Allah is the Greatest.',
    count: 1,
  },
  {
    id: 'p6',
    category: 'prayer_after',
    translation: 'O Allah, none can withhold what You give, and none can give what You withhold, and the might of the mighty does not benefit him against You.',
    count: 1,
  },
  {
    id: 'p7',
    category: 'prayer_after',
    translation: 'O Allah, help me to remember You, thank You, and worship You in the best manner.',
    count: 1,
  },
  {
    id: 'p8',
    category: 'prayer_after',
    text: 'رَبَّنَا تَقَبَّلْ مِنَّا إِنَّكَ أَنْتَ السَّمِيعُ الْعَلِيمُ.',
    translation: 'Our Lord, accept from us. Indeed, You are the All-Hearing, the All-Knowing.',
    reference: 'رواه البخاري',
    benefit: 'كان النبي صلى الله عليه وسلم يقولها دبر الصلاة.',
    count: 1,
  },
  {
    id: 'p9',
    category: 'prayer_after',
    text: 'اللَّهُمَّ لَا تَدَعْ لَنَا ذَنْبًا إِلَّا غَفَرْتَهُ، وَلَا هَمًّا إِلَّا فَرَّجْتَهُ، وَلَا دَيْنًا إِلَّا قَضَيْتَهُ، وَلَا مَرِيضًا إِلَّا شَفَيْتَهُ، وَلَا أَسِيرًا إِلَّا عَتَقْتَهُ، وَلَا حَاجَةً مِنْ حَوَائِجِ الدُّنْيَا وَالْآخِرَةِ إِلَّا قَضَيْتَهَا يَا أَرْحَمَ الرَّاحِمِينَ.',
    translation: 'O Allah, do not leave any sin without forgiving it, any worry without relieving it, any debt without paying it, any sick person without healing him, any prisoner without freeing him, and any need of the needs of this world or the Hereafter without fulfilling it, O Most Merciful of those who show mercy.',
    reference: 'رواه ابن ماجه',
    benefit: 'دعاء جامع شامل لقضاء الحوائج.',
    count: 1,
  },
  {
    id: 'p10',
    category: 'prayer_after',
    count: 1,
  },

  // ═══════════════════════════════════════
  // Entering Home (5 adhkar)
  // ═══════════════════════════════════════
  {
    id: 'h1',
    category: 'entering_home',
    text: 'بِسْمِ اللهِ وَلَجْنَا، وَبِسْمِ اللهِ خَرَجْنَا، وَعَلَى رَبِّنَا تَوَكَّلْنَا.',
    translation: 'In the name of Allah we enter, in the name of Allah we leave, and upon our Lord we rely.',
    reference: 'رواه أبو داود',
    benefit: 'يُقال عند دخول المنزل.',
    count: 1,
  },
  {
    id: 'h2',
    category: 'entering_home',
    translation: 'Peace be upon you.',
    count: 1,
  },
  {
    id: 'h3',
    category: 'entering_home',
    text: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَ الْمَوْلِجِ وَخَيْرَ الْمَخْرَجِ، بِسْمِ اللهِ وَلَجْنَا، وَبِسْمِ اللهِ خَرَجْنَا، وَعَلَى رَبِّنَا تَوَكَّلْنَا.',
    translation: 'O Allah, I ask You for the best entering and the best leaving. In the name of Allah we enter, in the name of Allah we leave, and upon our Lord we rely.',
    reference: 'رواه أبو داود والترمذي',
    benefit: 'دعاء عند الدخول والخروج من المنزل.',
    count: 1,
  },
  {
    id: 'h4',
    category: 'entering_home',
    text: 'تَبَارَكَ اللَّهُ لَنَا وَتَبَارَكَ عَلَيْنَا، وَتَبَارَكَ عَلَيْنَا وَتَبَارَكَ عَلَيْنَا، اللَّهُمَّ ادْخِلْ عَلَيْنَا الْخَيْرَ وَادْخِلْ عَلَيْنَا الْبَرَكَةَ، اللَّهُمَّ ادْخِلْ عَلَيْنَا الْخَيْرَ وَالْبَرَكَةَ.',
    translation: 'Blessed be Allah for us and blessed be Allah upon us. Blessed be Allah for us and blessed be Allah upon us. O Allah, bring us the good and bring us the blessing.',
    reference: 'رواه مسلم',
    benefit: 'يُقال عند دخول المنزل.',
    count: 1,
  },
  {
    id: 'h5',
    category: 'entering_home',
    text: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَ هَذَا الْبَيْتِ وَخَيْرَ مَا فِيهِ.',
    translation: 'O Allah, I ask You for the good of this house and the good within it.',
    reference: 'رواه الطبراني',
    benefit: 'دعاء بالخير للمنزل.',
    count: 1,
  },

  // ═══════════════════════════════════════
  // Leaving Home (5 adhkar)
  // ═══════════════════════════════════════
  {
    id: 'l1',
    category: 'leaving_home',
    translation: 'In the name of Allah, I place my trust in Allah, and there is no power nor strength except with Allah.',
    count: 1,
  },
  {
    id: 'l2',
    category: 'leaving_home',
    text: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ أَنْ أَضِلَّ أَوْ أُضَلَّ، أَوْ أَزِلَّ أَوْ أُزَلَّ، أَوْ أَظْلِمَ أَوْ أُظْلَمَ، أَوْ أَجْهَلَ أَوْ يُجْهَلَ عَلَيَّ.',
    translation: 'O Allah, I seek refuge in You lest I astray or be led astray, or slip or be made to slip, or wrong or be wronged, or act foolishly or be treated foolishly.',
    reference: 'رواه أبو داود والترمذي',
    benefit: 'دعاء بالحماية عند الخروج.',
    count: 1,
  },
  {
    id: 'l3',
    category: 'leaving_home',
    text: 'بِسْمِ اللهِ وَلَجْنَا، وَبِسْمِ اللهِ خَرَجْنَا، وَعَلَى رَبِّنَا تَوَكَّلْنَا.',
    translation: 'In the name of Allah we enter, in the name of Allah we leave, and upon our Lord we rely.',
    reference: 'رواه أبو داود',
    benefit: 'يقال عند الخروج أيضاً.',
    count: 1,
  },
  {
    id: 'l4',
    category: 'leaving_home',
    text: 'اللَّهُمَّ أَخْرِجْنِي مُخْرَجَ صِدْقٍ، وَأَدْخِلْنِي مُدْخَلَ صِدْقٍ، وَاحْمِنِي بِرَحْمَتِكَ مِنْ شَرِّ مَا فِيهِ.',
    translation: 'O Allah, bring me out with truth and bring me in with truth, and protect me by Your mercy from the evil of what is in it.',
    reference: 'رواه الطبراني',
    benefit: 'دعاء بالخروج والدخول بالصدق.',
    count: 1,
  },
  {
    id: 'l5',
    category: 'leaving_home',
    text: 'وَتَوَكَّلْتُ عَلَى الْحَيِّ الَّذِي لَا يَمُوتُ وَالْحَمْدُ لِلَّهِ الَّذِي لَمْ يَتَّخِذْ وَلَداً وَلَمْ يَكُنْ لَهُ شَرِيكٌ فِي الْمُلْكِ وَلَمْ يَكُنْ لَهُ وَلِيٌّ مِنَ الذُّلِّ وَكَبِّرْهُ تَكْبِيراً.',
    translation: 'And I rely upon the Ever-Living who does not die, and praise is to Allah, who has not taken a son, nor has He a partner in sovereignty, nor has He any helper from weakness.',
    reference: 'رواه مسلم',
    benefit: 'يقال عند الخروج للسفر.',
    count: 1,
  },

  // ═══════════════════════════════════════
  // Eating Adhkar (8 adhkar)
  // ═══════════════════════════════════════
  {
    id: 'f1',
    category: 'eating',
    text: 'بِسْمِ اللهِ.',
    translation: 'In the name of Allah.',
    count: 1,
  },
  {
    id: 'f2',
    category: 'eating',
    text: 'اللَّهُمَّ بَارِكْ لَنَا فِيمَا رَزَقْتَنَا، وَقِنَا عَذَابَ النَّارِ.',
    translation: 'O Allah, bless us in what You have provided us and protect us from the punishment of the Fire.',
    reference: 'رواه أبو داود والترمذي',
    benefit: 'يقال بعد الطعام.',
    count: 1,
  },
  {
    id: 'f3',
    category: 'eating',
    translation: 'O Allah, feed whoever fed me and give drink to whoever gave me drink.',
    count: 1,
  },
  {
    id: 'f4',
    category: 'eating',
    text: 'جَعَلَهَا اللهُ لَنَا بَرَكَةً.',
    translation: 'May Allah make it a blessing for us.',
    reference: 'رواه الطبراني',
    benefit: 'يقال عند تناول الطعام.',
    count: 1,
  },
  {
    id: 'f5',
    category: 'eating',
    text: 'اللَّهُمَّ لَا مُطْعِمَ إِلَّا أَنْتَ، لَا مُسْقِيَ إِلَّا أَنْتَ.',
    translation: 'O Allah, there is no feeder except You, there is no provider of drink except You.',
    reference: 'رواه الطبراني',
    benefit: 'الاعتراف بأن الرزق كله من الله.',
    count: 1,
  },
  {
    id: 'f6',
    category: 'eating',
    text: 'اللَّهُمَّ أَصْلِحْ لَنَا دِينَنَا الَّذِي هُوَ عِصْمَةُ أَمْرِنَا، وَأَصْلِحْ لَنَا دُنْيَانَا الَّتِي فِيهَا مَعَاشُنَا، وَأَصْلِحْ لَنَا آخِرَتَنَا الَّتِي فِيهَا مَعَادُنَا.',
    translation: 'O Allah, reform for us our religion which is the safeguard of our affairs, reform for us our worldly life in which is our livelihood, and reform for us our Hereafter in which is our return.',
    reference: 'رواه مسلم',
    benefit: 'دعاء شامل للإصلاح في الدين والدنيا والآخرة.',
    count: 3,
  },
  {
    id: 'f7',
    category: 'eating',
    text: 'اللَّهُمَّ كَمَا جَمَعْتَ شَمْلَنَا وَصَلَّحْتَ حَالَنَا فَاغْفِرْ لَنَا ذُنُوبَنَا.',
    translation: 'O Allah, as You have united our affairs and reformed our state, so forgive us our sins.',
    reference: 'رواه الطبراني',
    benefit: 'دعاء بالغفران بعد الطعام.',
    count: 1,
  },
  {
    id: 'f8',
    category: 'eating',
    text: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْماً نَافِعاً، وَرِزْقاً طَيِّباً، وَعَمَلاً مُتَقَبَّلاً.',
    translation: 'O Allah, I ask You for beneficial knowledge, pure provision, and accepted deeds.',
    reference: 'رواه ابن ماجه',
    benefit: 'يقال عند الطعام.',
    count: 1,
  },

  // ═══════════════════════════════════════
  // Yawning Adhkar (4 adhkar)
  // ═══════════════════════════════════════
  {
    id: 'y1',
    category: 'yawning',
    text: 'أَعُوذُ بِاللهِ مِنَ الشَّيْطَانِ الرَّجِيمِ.',
    translation: 'I seek refuge in Allah from the accursed Satan.',
    reference: 'رواه البخاري ومسلم',
    benefit: 'يُقال عند التثاؤب.',
    count: 1,
  },
  {
    id: 'y2',
    category: 'yawning',
    text: 'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ.',
    translation: 'Allah is sufficient for me. There is no deity but He. In Him I place my trust, and He is the Lord of the Great Throne.',
    reference: 'رواه أبو داود',
    benefit: 'من قالها كفاه الله ما أهمه.',
    count: 7,
  },
  {
    id: 'y3',
    category: 'yawning',
    text: 'اللَّهُمَّ اغْفِرْ لِي وَارْحَمْنِي وَهَبْ لِي مِنْ لَدُنْكَ رَحْمَةً.',
    translation: 'O Allah, forgive me and have mercy on me and grant me mercy from You.',
    reference: 'رواه الطبراني',
    benefit: 'دعاء بالرحمة والمغفرة.',
    count: 1,
  },
  {
    id: 'y4',
    category: 'yawning',
    text: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْجَنَّةَ وَأَعُوذُ بِكَ مِنَ النَّارِ.',
    translation: 'O Allah, I ask You for Paradise and I seek refuge in You from the Fire.',
    reference: 'رواه الطبراني',
    benefit: 'يقال عند التثاؤب.',
    count: 1,
  },

  // ═══════════════════════════════════════
  // Toilet Adhkar (5 adhkar)
  // ═══════════════════════════════════════
  {
    id: 't1',
    category: 'toilet',
    translation: 'O Allah, I seek refuge in You from evil male and female jinn.',
    count: 1,
  },
  {
    id: 't2',
    category: 'toilet',
    translation: 'I seek Your forgiveness.',
    count: 1,
  },
  {
    id: 't3',
    category: 'toilet',
    text: 'اللَّهُمَّ طَهِّرْنِي مِنَ الذُّنُوبِ وَالْخَطَايَا، اللَّهُمَّ اغْسِلْنِي مِنْهُمْ بِالثَّلْجِ وَالْمَاءِ وَالْبَرَدِ.',
    translation: 'O Allah, purify me from sins and errors. O Allah, wash them away from me with snow, water, and hail.',
    reference: 'رواه البخاري ومسلم',
    benefit: 'يقال عند الاستنجاء.',
    count: 1,
  },
  {
    id: 't4',
    category: 'toilet',
    text: 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ.',
    translation: 'O Allah, help me to remember You, thank You, and worship You in the best manner.',
    reference: 'رواه أبو داود والنسائي',
    benefit: 'يقال عند الخروج من الخلاء.',
    count: 1,
  },
  {
    id: 't5',
    category: 'toilet',
    text: 'اللَّهُمَّ لَا تُؤَاخِذْنِي بِمَا تَعْلَمُ مِنِّي.',
    translation: 'O Allah, do not hold me accountable for what You know of me.',
    reference: 'رواه الطبراني',
    benefit: 'يقال عند الخروج من الخلاء.',
    count: 1,
  },

  // ═══════════════════════════════════════
  // Sickness Adhkar (10 adhkar)
  // ═══════════════════════════════════════
  {
    id: 'sk1',
    category: 'sickness',
    text: 'لَا إِلَهَ إِلَّا اللهُ الْحَيُّ الْقَيُّومُ، لَا إِلَهَ إِلَّا اللهُ الْعَلِيُّ الْعَظِيمُ، لَا إِلَهَ إِلَّا اللهُ رَبُّ السَّمَاوَاتِ السَّبْعِ وَرَبُّ الْعَرْشِ الْعَظِيمِ.',
    translation: 'There is no deity but Allah, the Ever-Living, the Sustainer. There is no deity but Allah, the Most High, the Most Great. There is no deity but Allah, Lord of the seven heavens and Lord of the Great Throne.',
    reference: 'رواه البخاري ومسلم',
    benefit: 'من قالها حين يصبح وحين يمسي سبع مرات كفاه الله ما أهمه.',
    count: 7,
  },
  {
    id: 'sk2',
    category: 'sickness',
    count: 3,
  },
  {
    id: 'sk3',
    category: 'sickness',
    translation: 'I ask Allah the Almighty, Lord of the Great Throne, to heal you.',
    count: 7,
  },
  {
    id: 'sk4',
    category: 'sickness',
    text: 'اللَّهُمَّ اشْفِ عَبْدَكَ، لَا كَاشِفَ لِشِفَائِكَ إِلَّا أَنْتَ، شِفَاءً لَا يُغَادِرُ سَقَماً.',
    translation: 'O Allah, heal Your servant. There is no healer of Your healing except You, a healing that leaves no sickness.',
    reference: 'رواه البخاري ومسلم',
    benefit: 'دعاء للمريض بالشفاء.',
    count: 1,
  },
  {
    id: 'sk5',
    category: 'sickness',
    text: 'لَا إِلَهَ إِلَّا اللهُ الْحَيُّ الْقَيُّومُ.',
    translation: 'There is no deity but Allah, the Ever-Living, the Sustainer.',
    reference: 'رواه البخاري ومسلم',
    benefit: 'كان النبي صلى الله عليه وسلم يقرأ بها على الحسن والحسين.',
    count: 3,
  },
  {
    id: 'sk6',
    category: 'sickness',
    text: 'اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلاً، وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلاً.',
    translation: 'O Allah, nothing is easy except what You make easy, and You make the grief easy if You will.',
    reference: 'رواه ابن حبان',
    benefit: 'دعاء عند الضيق والمرض.',
    count: 1,
  },
  {
    id: 'sk7',
    category: 'sickness',
    text: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ بِرَحْمَتِكَ يَا أَرْحَمَ الرَّاحِمِينَ.',
    translation: 'O Allah, I ask You from Your bounty, by Your mercy, O Most Merciful of those who show mercy.',
    reference: 'رواه الطبراني',
    benefit: 'سؤال الله الرحمة والشفاء.',
    count: 1,
  },
  {
    id: 'sk8',
    category: 'sickness',
    text: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْبَأْسِ وَالضُّعْفِ وَالْكَسَلِ وَسُوءِ الْكِبَرِ وَالْغَرَقِ وَالْحَرَقِ.',
    translation: 'O Allah, I seek refuge in You from affliction, weakness, laziness, the evil of old age, drowning, and burning.',
    reference: 'رواه الطبراني',
    benefit: 'حماية من المرض والآفات.',
    count: 1,
  },
  {
    id: 'sk9',
    category: 'sickness',
    text: 'رَبِّ اشْفِنَا وَاشْفِ مَرْضَانَا وَارْحَمْنَا إِنَّكَ أَنْتَ الشَّافِي لَا شِفَاءَ إِلَّا شِفَاؤُكَ شِفَاءً لَا يُغَادِرُ سَقَماً.',
    translation: 'Our Lord, heal us and heal our sick, and have mercy on us. Indeed, You are the Healer. There is no healing except Your healing, a healing that leaves no sickness.',
    reference: 'رواه البخاري ومسلم',
    benefit: 'دعاء شامل للمرضى.',
    count: 1,
  },
  {
    id: 'sk10',
    category: 'sickness',
    text: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْجَنَّةَ وَأَعُوذُ بِكَ مِنَ النَّارِ.',
    translation: 'O Allah, I ask You for Paradise and I seek refuge in You from the Fire.',
    reference: 'رواه الطبراني',
    benefit: 'دعاء للمريض.',
    count: 3,
  },

  // ═══════════════════════════════════════
  // Fear Adhkar (6 adhkar)
  // ═══════════════════════════════════════
  {
    id: 'fr1',
    category: 'fear',
    translation: 'O Allah, suffice me against them however You will.',
    count: 1,
  },
  {
    id: 'fr2',
    category: 'fear',
    translation: 'Allah is sufficient for us, and He is the best Disposer of affairs.',
    count: 3,
  },
  {
    id: 'fr3',
    category: 'fear',
    text: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَأَعُوذُ بِكَ مِنَ الْعَجْزِ وَالْكَسَلِ، وَأَعُوذُ بِكَ مِنَ الْجُبْنِ وَالْبُخْلِ، وَأَعُوذُ بِكَ مِنْ غَلَبَةِ الدَّيْنِ وَقَهْرِ الرِّجَالِ.',
    translation: 'O Allah, I seek refuge in You from worry and grief, from incapacity and laziness, from cowardice and miserliness, and from being overpowered by debt and the oppression of men.',
    reference: 'رواه أبو داود',
    benefit: 'حماية من الخوف والهم وال債務.',
    count: 3,
  },
  {
    id: 'fr4',
    category: 'fear',
    translation: 'There is no deity but You. Glory be to You. Indeed, I have been among the wrongdoers.',
    count: 1,
  },
  {
    id: 'fr5',
    category: 'fear',
    text: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ رِضَاكَ وَالْجَنَّةَ، وَأَعُوذُ بِكَ مِنْ سَخَطِكَ وَالنَّارِ.',
    translation: 'O Allah, I ask You for Your pleasure and Paradise, and I seek refuge in You from Your wrath and the Fire.',
    reference: 'رواه أبو داود والترمذي',
    benefit: 'دعاء عند الخوف.',
    count: 3,
  },
  {
    id: 'fr6',
    category: 'fear',
    text: 'اللَّهُمَّ رَبَّ السَّمَاوَاتِ السَّبْعِ وَرَبَّ الْعَرْشِ الْعَظِيمِ، رَبَّنَا وَرَبَّ كُلِّ شَيْءٍ، فَالِقَ الْحَبِّ وَالنَّوَى، وَمُنْزِلَ التَّوْرَاةِ وَالْإِنْجِيلِ وَالْفُرْقَانِ، أَعُوذُ بِكَ مِنْ شَرِّ كُلِّ شَيْءٍ أَنْتَ آخِذٌ بِنَاصِيَتِهِ.',
    translation: 'O Allah, Lord of the seven heavens and the Lord of the Great Throne, our Lord and Lord of everything, Divider of the grain and the pit, Revealer of the Torah, the Gospel, and the Criterion, I seek refuge in You from the evil of everything You hold by the forelock.',
    reference: 'رواه البخاري ومسلم',
    benefit: 'حماية شاملة من كل شر.',
    count: 1,
  },

  // ═══════════════════════════════════════
  // Sadness Adhkar (6 adhkar)
  // ═══════════════════════════════════════
  {
    id: 'sd1',
    category: 'sadness',
    translation: 'There is no deity but Allah, the Magnificent, the Forbearing. There is no deity but Allah, Lord of the Great Throne. There is no deity but Allah, Lord of the heavens, Lord of the earth, and Lord of the noble Throne.',
    count: 1,
  },
  {
    id: 'sd2',
    category: 'sadness',
    text: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ بِرَحْمَتِكَ يَا أَرْحَمَ الرَّاحِمِينَ.',
    translation: 'O Allah, I ask You from Your bounty, by Your mercy, O Most Merciful of those who show mercy.',
    reference: 'رواه الطبراني',
    benefit: 'دعاء عند الحزن والكرب.',
    count: 1,
  },
  {
    id: 'sd3',
    category: 'sadness',
    text: 'اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلاً، وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلاً.',
    translation: 'O Allah, nothing is easy except what You make easy, and You make grief easy when You will.',
    reference: 'رواه ابن حبان',
    benefit: 'يقال عند الحزن والكرب.',
    count: 1,
  },
  {
    id: 'sd4',
    category: 'sadness',
    text: 'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ.',
    translation: 'Allah is sufficient for me. There is no deity but He. In Him I place my trust, and He is the Lord of the Great Throne.',
    reference: 'رواه أبو داود',
    benefit: 'من قالها كفاه الله ما أهمه.',
    count: 7,
  },
  {
    id: 'sd5',
    category: 'sadness',
    text: 'اللَّهُمَّ رَحْمَتَكَ أَرْجُو فَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ وَأَصْلِحْ لِي شَأْنِي كُلَّهُ لَا إِلَهَ إِلَّا أَنْتَ.',
    translation: 'O Allah, I hope for Your mercy, so do not leave me to myself for the blink of an eye, and set right all my affairs. There is no deity but You.',
    reference: 'رواه أبو داود',
    benefit: 'كان النبي صلى الله عليه وسلم يقولها عند الحزن.',
    count: 1,
  },
  {
    id: 'sd6',
    category: 'sadness',
    text: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْجَنَّةَ وَأَعُوذُ بِكَ مِنَ النَّارِ.',
    translation: 'O Allah, I ask You for Paradise and I seek refuge in You from the Fire.',
    reference: 'رواه الطبراني',
    benefit: 'دعاء عند الحزن والكرب.',
    count: 3,
  },

  // ═══════════════════════════════════════
  // Istikhara Prayer (5 adhkar)
  // ═══════════════════════════════════════
  {
    id: 'ik1',
    category: 'istikhara',
    translation: 'O Allah, I seek Your guidance through Your knowledge, and I seek power through Your might, and I ask You from Your great bounty, for You are able and I am not, and You know and I do not, and You are the Knower of the unseen.',
    count: 1,
  },
  {
    id: 'ik2',
    category: 'istikhara',
    text: 'اللهم إن كنت تعلم أن هذا الأمر خير لي في ديني ومعاشي وعاقبة أمري، فاقدره لي ويسره لي ثم بارك لي فيه، وإن كنت تعلم أن هذا الأمر شر لي في ديني ومعاشي وعاقبة أمري، فاصرفه عني واصرفني عنه، واقدر لي الخير حيث كان، ثم أرضني.',
    count: 1,
  },
  {
    id: 'ik3',
    category: 'istikhara',
    text: 'اللَّهُمَّ بِعِلْمِكَ الْغَيْبَ وَقُدْرَتِكَ عَلَى الْخَلْقِ، أَحْيِنِي مَا عَلِمْتَ الْحَيَاةَ خَيْراً لِي، وَتَوَفَّنِي إِذَا عَلِمْتَ الْوَفَاةَ خَيْراً لِي، اللَّهُمَّ وَأَسْأَلُكَ خَشْيَتَكَ فِي الْغَيْبِ وَالشَّهَادَةِ، وَأَسْأَلُكَ كَلِمَةَ الْحَقِّ فِي الْغَضَبِ وَالرِّضَا، وَأَسْأَلُكَ الْقَصْدَ فِي الْغِنَى وَالْفَقْرِ.',
    translation: 'O Allah, by Your knowledge of the unseen and Your power over creation, keep me alive as long as You know life is good for me, and take me if You know death is good for me. I ask You for fear of You in secret and in public, and I ask You for the word of truth in anger and in pleasure, and I ask You for moderation in wealth and poverty.',
    reference: 'رواه البخاري',
    benefit: 'دعاء الاستخارة.',
    count: 1,
  },
  {
    id: 'ik4',
    category: 'istikhara',
    text: 'اللَّهُمَّ إِنِّي أَسْتَخِيرُكَ خَيْرًا بِعِلْمِكَ وَأَسْتَقْدِرُكَ خَيْرًا بِقُدْرَتِكَ وَأَسْأَلُكَ مِنْ فَضْلِكَ الْعَظِيمِ، فَإِنَّكَ تَقْدِرُ وَلَا أَقْدِرُ وَتَعْلَمُ وَلَا أَعْلَمُ وَأَنْتَ عَلَّامُ الْغُيُوبِ.',
    translation: 'O Allah, I seek the good through Your knowledge, I seek power through Your might, and I ask You from Your great bounty, for You are able and I am not, You know and I do not, and You are the Knower of the unseen.',
    reference: 'رواه البخاري',
    benefit: ' invokes الاستخارة.',
    count: 1,
  },
  {
    id: 'ik5',
    category: 'istikhara',
    text: 'اللَّهُمَّ إِنْ كُنْتَ تَعْلَمُ أَنَّ هَذَا الْأَمْرَ خَيْرٌ لِي فِي دِينِي وَدُنْيَايَ وَآخِرَتِي فَاقْدُرْهُ لِي وَيَسِّرْهُ لِي ثُمَّ بَارِكْ لِي فِيهِ.',
    translation: 'O Allah, if You know that this matter is good for me in my religion, my worldly life, and my Hereafter, then decree it for me, make it easy for me, and bless me in it.',
    reference: 'رواه البخاري',
    benefit: 'من أدعية الاستخارة المختصرة.',
    count: 1,
  },

  // ═══════════════════════════════════════
  // Travel Adhkar (8 adhkar)
  // ═══════════════════════════════════════
  {
    id: 'tr1',
    category: 'travel',
    translation: 'Glory be to Him Who has subjected this to us, and we could never have done it by ourselves, and to our Lord we will return.',
    count: 3,
  },
  {
    id: 'tr2',
    category: 'travel',
    text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ.',
    translation: 'Allah is the Greatest, Allah is the Greatest, Allah is the Greatest.',
    count: 3,
  },
  {
    id: 'tr3',
    category: 'travel',
    translation: 'There is no deity but Allah alone, with no partner. His is the dominion and to Him is praise, and He is over all things competent.',
    count: 1,
  },
  {
    id: 'tr4',
    category: 'travel',
    count: 1,
  },
  {
    id: 'tr5',
    category: 'travel',
    translation: 'O Allah, make this journey easy for us and shorten the distance for us.',
    count: 1,
  },
  {
    id: 'tr6',
    category: 'travel',
    count: 1,
  },
  {
    id: 'tr7',
    category: 'travel',
    count: 1,
  },
  {
    id: 'tr8',
    category: 'travel',
    translation: 'Returning, repenting, worshipping, and praising our Lord.',
    count: 3,
  },

  // ═══════════════════════════════════════
  // Witr Prayer (6 adhkar)
  // ═══════════════════════════════════════
  {
    id: 'w1',
    category: 'witr',
    text: 'اللَّهُمَّ اهْدِنِي فِيمَنْ هَدَيْتَ، وَعَافِنِي فِيمَنْ عَافَيْتَ، وَتَوَلَّنِي فِيمَنْ تَوَلَّيْتَ، وَبَارِكْ لِي فِيمَا أَعْطَيْتَ، وَقِنِي شَرَّ مَا قَضَيْتَ، فَإِنَّكَ تَقْضِي وَلَا يُقْضَى عَلَيْكَ، وَإِنَّهُ لَا يَذِلُّ مَنْ وَالَيْتَ، وَلَا يَعِزُّ مَنْ عَادَيْتَ، تَبَارَكْتَ يَا ذَا الْجَلالِ وَالْإِكْرَامِ.',
    translation: 'O Allah, guide me among those You have guided, grant me health among those You have granted health, take charge of me among those You have taken charge of, bless me in what You have given, and protect me from the evil of what You have decreed, for You decree and none can decree against You, and none is humiliated whom You befriend, nor is honored whom You oppose. Blessed are You, O Possessor of majesty and honor.',
    reference: 'رواه أبو داود والترمذي',
    benefit: 'يقال في دعاء الوتر.',
    count: 1,
  },
  {
    id: 'w2',
    category: 'witr',
    text: 'اللَّهُمَّ لَا تُكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ أَوْ أَقَلَّ مِنْ ذَلِكَ، وَأَصْلِحْ لِي شَأْنِي كُلَّهُ، لَا إِلَهَ إِلَّا أَنْتَ.',
    translation: 'O Allah, do not leave me to myself for the blink of an eye or less, and set right all my affairs. There is no deity but You.',
    reference: 'رواه أبو داود والترمذي',
    benefit: 'يقال في صلاة الوتر.',
    count: 1,
  },
  {
    id: 'w3',
    category: 'witr',
    text: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ رِضَاكَ وَالْجَنَّةَ، وَأَعُوذُ بِكَ مِنْ سَخَطِكَ وَالنَّارِ.',
    translation: 'O Allah, I ask You for Your pleasure and Paradise, and I seek refuge in You from Your wrath and the Fire.',
    reference: 'رواه أبو داود والترمذي',
    benefit: 'كان النبي صلى الله عليه وسلم يقولها في الوتر.',
    count: 3,
  },
  {
    id: 'w4',
    category: 'witr',
    text: 'اللَّهُمَّ اغْفِرْ لِي وَارْحَمْنِي وَعَافِنِي وَاهْدِنِي وَارْزُقْنِي.',
    translation: 'O Allah, forgive me, have mercy on me, grant me wellbeing, guide me, and provide for me.',
    reference: 'رواه مسلم',
    benefit: 'كان النبي صلى الله عليه وسلم يقولها في الوتر.',
    count: 1,
  },
  {
    id: 'w5',
    category: 'witr',
    text: 'سُبْحَانَ الْمُلْكِ الْقُدُّوسِ، سُبْحَانَ الْمُلْكِ الْقُدُّوسِ، سُبْحَانَ الْمُلْكِ الْقُدُّوسِ.',
    translation: 'Glory be to the Sovereign, the Holy. Glory be to the Sovereign, the Holy. Glory be to the Sovereign, the Holy.',
    reference: 'رواه البخاري ومسلم',
    benefit: 'كان النبي صلى الله عليه وسلم يقولها في الوتر.',
    count: 3,
  },
  {
    id: 'w6',
    category: 'witr',
    translation: 'O Allah, I seek refuge in Your pleasure from Your wrath, and in Your forgiveness from Your punishment, and I seek refuge in You from You. I cannot enumerate Your praise. You are as You have praised Yourself.',
    count: 1,
  },

  // ═══════════════════════════════════════
  // Tasbih (10 adhkar)
  // ═══════════════════════════════════════
  {
    id: 'ts1',
    category: 'tasbih',
    translation: 'Glory be to Allah.',
    count: 33,
  },
  {
    id: 'ts2',
    category: 'tasbih',
    translation: 'Praise be to Allah.',
    count: 33,
  },
  {
    id: 'ts3',
    category: 'tasbih',
    translation: 'Allah is the Greatest.',
    count: 33,
  },
  {
    id: 'ts4',
    category: 'tasbih',
    translation: 'There is no deity but Allah alone, with no partner. His is the dominion and to Him is praise, and He is over all things competent.',
    count: 10,
  },
  {
    id: 'ts5',
    category: 'tasbih',
    translation: 'Glory be to Allah and His is the praise.',
    count: 100,
  },
  {
    id: 'ts6',
    category: 'tasbih',
    translation: 'There is no power nor strength except with Allah.',
    count: 100,
  },
  {
    id: 'ts7',
    category: 'tasbih',
    count: 10,
  },
  {
    id: 'ts8',
    category: 'tasbih',
    translation: 'I ask Allah for forgiveness.',
    count: 100,
  },
  {
    id: 'ts9',
    category: 'tasbih',
    text: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ.',
    translation: 'O Allah, send prayers and peace upon our Prophet Muhammad.',
    reference: 'رواه مسلم',
    benefit: 'من صلى عليّ حين يصبح عشراً وحين يمسي عشراً أدركته شفاعتي يوم القيامة.',
    count: 10,
  },
  {
    id: 'ts10',
    category: 'tasbih',
    translation: 'Glory be to Allah, the Magnificent, and His is the praise.',
    count: 100,
  },
];

type DhikrSourceEntry = { hadith: string; text?: string; grade: string; takhrij: string };

export const DHIKR_LIST: Dhikr[] = RAW_DHIKR_LIST.flatMap((d) => {
  const source = (sources as Record<string, DhikrSourceEntry | undefined>)[d.id];
  if (!source) return [];
  return {
    ...d,
    text: source.text ?? d.text ?? '',
    reference: [source.grade, source.takhrij].join('، '),
    source: { hadithId: source.hadith, verbatim: !!source.text },
  };
});

const countLabel = (n: number): string => {
  if (n === 1) return 'ذكر واحد';
  if (n === 2) return 'ذكران';
  return `${n.toLocaleString('ar-EG')} ${n <= 10 ? 'أذكار' : 'ذكرًا'}`;
};

/** Only categories that have something to show. */
export const CATEGORIES: Category[] = RAW_CATEGORIES.flatMap((c) => {
  const count = DHIKR_LIST.filter((d) => d.category === c.id).length;
  return count > 0 ? { ...c, badge: countLabel(count) } : [];
});
