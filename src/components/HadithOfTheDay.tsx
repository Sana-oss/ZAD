import React, { useEffect, useState } from 'react';
import { hadithService } from '../services/HadithService';
import { hadithShareText } from '../services/content/attribution';
import { Hadith } from '../types';
import { useApp } from '../context/AppContext';
import { ArrowLeft, ArrowRight, Heart, Share2, Sparkles } from 'lucide-react';
import { HadithView } from './content/HadithView';

export const HadithOfTheDay: React.FC = () => {
  const [hadith, setHadith] = useState<Hadith | null>(null);
  const { settings, toggleFavoriteHadith, isFavoriteHadith, setActiveTab } = useApp();
  const isAr = settings.language === 'ar';

  useEffect(() => {
    let active = true;
    hadithService.getHadithOfTheDay(settings.language).then(
      (h) => active && setHadith(h),
      (err) => console.error('Could not load the hadith of the day:', err)
    );
    return () => {
      active = false;
    };
  }, [settings.language]);

  if (!hadith) return null;

  const isFav = isFavoriteHadith(hadith.id);

  const handleShare = async () => {
    const text = hadithShareText(hadith);
    if (navigator.share) {
      try {
        await navigator.share({ title: isAr ? 'حديث اليوم' : 'Hadith of the Day', text });
      } catch (err) {
        console.error('Error sharing', err);
      }
    } else {
      navigator.clipboard.writeText(text);
    }
  };

  return (
    <div
      className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/15 via-surface to-background border border-primary/20 p-6 sm:p-8 shadow-sm hover:shadow-md transition-shadow"
      id="hadith-of-the-day"
    >
      {/* Decorative background element */}
      <div className="absolute top-0 right-0 -mt-4 -mr-4 w-32 h-32 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex items-center justify-between mb-6 relative z-10">
        <div className="flex items-center gap-2 text-primary font-bold">
          <Sparkles className="w-5 h-5 animate-pulse" />
          <span className="text-sm tracking-wide">
            {isAr ? 'حديث اليوم' : 'Hadith of the Day'}
          </span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleShare}
            className="p-2 text-primary/70 hover:text-primary hover:bg-primary/10 rounded-full transition-all active:scale-90"
            title={isAr ? 'مشاركة' : 'Share'}
          >
            <Share2 className="w-5 h-5" />
          </button>
          <button
            onClick={() => toggleFavoriteHadith(hadith.id)}
            className={`p-2 rounded-full transition-all duration-300 active:scale-90 ${isFav ? 'text-red-500 bg-red-500/10' : 'text-primary/70 hover:text-red-500 hover:bg-red-500/10'}`}
            title={isAr ? 'المفضلة' : 'Favorite'}
          >
            <Heart className={`w-5 h-5 ${isFav ? 'fill-current transform scale-110' : ''} transition-transform`} />
          </button>
        </div>
      </div>

      <div className="relative z-10">
        <HadithView hadith={hadith} />
      </div>

      <div className="mt-6 flex justify-end border-t border-primary/10 pt-4 relative z-10">
        <button
          onClick={() => setActiveTab('hadith')}
          className="arabic-text flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
        >
          {isAr ? 'تصفح كل الأحاديث' : 'View all Hadiths'}
          {isAr ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
};
