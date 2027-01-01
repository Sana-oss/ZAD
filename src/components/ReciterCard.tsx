import React, { useEffect } from 'react';
import { Play, Square } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useClip } from '../hooks/useClip';
import { everyAyahVerseUrl } from '../services/quranAudio';
import { Card } from './Controls';
import { ReciterSelect } from './ReciterSelect';

/** Chooses the reciter, with the first verse of al-Fatiha after the basmala to hear them. */
export const ReciterCard: React.FC = () => {
  const { settings, reciter } = useApp();
  const isAr = settings.language === 'ar';
  const { state, play, stop } = useClip();
  useEffect(() => stop, [reciter]); // eslint-disable-line react-hooks/exhaustive-deps

  const playing = state === 'playing';
  return (
    <Card title={isAr ? 'قارئ القرآن' : 'Quran reciter'} id="settings-reciter-card">
      <div className="flex items-center gap-2">
        <ReciterSelect id="select-reciter-settings" className="flex-1" />
        <button
          onClick={playing ? stop : () => play(everyAyahVerseUrl(1, 2, reciter))}
          className="rounded-full p-2.5 text-primary transition-colors hover:bg-primary/10 dark:text-text-primary"
          aria-label={playing ? (isAr ? 'إيقاف' : 'Stop') : isAr ? 'استمع إلى القارئ' : 'Listen to the reciter'}
          id="btn-reciter-sample"
        >
          {playing ? <Square className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current" />}
        </button>
      </div>
      <p className="source-text mt-2 text-xs text-text-secondary" role={state === 'failed' ? 'alert' : undefined}>
        {state === 'failed'
          ? isAr ? 'تعذّر تشغيل التلاوة. تحقق من الاتصال بالإنترنت.' : 'The recitation could not be played. Check the connection.'
          : isAr ? 'التلاوات من EveryAyah.com، ويحتاج الاستماع إلى الإنترنت.' : 'Recitations from EveryAyah.com. Listening needs the internet.'}
      </p>
    </Card>
  );
};
