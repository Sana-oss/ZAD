import React, { useEffect, useState } from 'react';
import { hadithService } from '../services/HadithService';
import { hadithShareText } from '../services/content/attribution';
import { Hadith } from '../types';
import { useApp } from '../context/AppContext';
import { Heart, Library, Share2 } from 'lucide-react';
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
    <div id="hadith-of-the-day">
      <HadithView hadith={hadith} />

      <div className="mt-4 flex flex-wrap justify-center gap-x-2 border-t border-border-custom/70 pt-3">
        <button onClick={handleShare} className="source-text flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:text-primary">
          <Share2 className="h-4 w-4" />
          {isAr ? 'مشاركة' : 'Share'}
        </button>
        <button onClick={() => toggleFavoriteHadith(hadith.id)} aria-pressed={isFav} className="source-text flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:text-primary">
          <Heart className={`h-4 w-4 ${isFav ? 'fill-current text-red-500' : ''}`} />
          {isAr ? 'المفضلة' : 'Favorite'}
        </button>
        <button onClick={() => setActiveTab('hadith')} className="source-text flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:text-primary">
          <Library className="h-4 w-4" />
          {isAr ? 'كل الأحاديث' : 'All hadiths'}
        </button>
      </div>
    </div>
  );
};
