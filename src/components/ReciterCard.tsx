import React, { useEffect, useRef, useState } from 'react';
import { Play, Square } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { everyAyahVerseUrl } from '../services/quranAudio';
import { Card } from './Controls';
import { ReciterSelect } from './ReciterSelect';

/** Chooses the reciter, with the first verse of al-Fatiha after the basmala to hear them. */
export const ReciterCard: React.FC = () => {
  const { settings, reciter, setAudioPlaying, setPlayingAudio } = useApp();
  const isAr = settings.language === 'ar';
  const audio = useRef<HTMLAudioElement | null>(null);
  const [state, setState] = useState<'idle' | 'playing' | 'failed'>('idle');

  const stop = () => {
    audio.current?.pause();
    audio.current = null;
    setState('idle');
  };
  // Another reciter, or leaving the page.
  useEffect(() => stop, [reciter]);

  const play = () => {
    setPlayingAudio(null);
    setAudioPlaying(false);
    const sample = new Audio(everyAyahVerseUrl(1, 2, reciter));
    audio.current = sample;
    setState('playing');
    sample.onended = stop;
    sample.play().catch(() => {
      if (audio.current === sample) setState('failed');
    });
  };

  const playing = state === 'playing';
  return (
    <Card title={isAr ? 'قارئ القرآن' : 'Quran reciter'} id="settings-reciter-card">
      <div className="flex items-center gap-2">
        <ReciterSelect id="select-reciter-settings" className="flex-1" />
        <button
          onClick={playing ? stop : play}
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
