import React from 'react';
import { useApp } from '../context/AppContext';
import { RECITERS, RECITER_STYLES } from '../services/quranAudio';

/** The reciter of the Quran, by style of recitation. */
export const ReciterSelect: React.FC<{ id: string; className?: string }> = ({ id, className = '' }) => {
  const { settings, reciter, setReciter } = useApp();
  const isAr = settings.language === 'ar';
  return (
    <select
      value={reciter}
      onChange={(e) => setReciter(e.target.value)}
      aria-label={isAr ? 'القارئ' : 'Reciter'}
      className={`source-text min-w-0 cursor-pointer rounded-xl border border-border-custom bg-surface px-3 py-2 text-sm font-semibold text-text-primary focus:border-primary focus:outline-none ${className}`}
      id={id}
    >
      {RECITER_STYLES.map((style) => (
        <optgroup key={style.id} label={isAr ? style.labelAr : style.labelEn}>
          {RECITERS.filter((r) => r.style === style.id).map((r) => (
            <option key={r.id} value={r.id}>
              {isAr ? r.nameAr : r.nameEn}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
};
