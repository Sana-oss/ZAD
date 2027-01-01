import React, { useState } from 'react';
import { Play, Square } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useClip } from '../hooks/useClip';
import { Segmented } from './Controls';

const VERSIONS = [
  { value: 'eid_takbeer_once', ar: 'التكبير', en: 'Takbeer' },
  { value: 'eid_takbeer', ar: 'التسجيل كاملًا', en: 'Full recording' },
] as const;

type Version = (typeof VERSIONS)[number]['value'];
const url = (version: Version) => `${import.meta.env.BASE_URL}sounds/${version}.mp3`;

/** The takbeer of the two Eids, repeated until stopped. */
export const EidTakbeerCard: React.FC = () => {
  const isAr = useApp().settings.language === 'ar';
  const { state, play, stop } = useClip();
  const [version, setVersion] = useState<Version>('eid_takbeer_once');
  const playing = state === 'playing';

  return (
    <section
      className="scroll-mt-24 rounded-3xl border border-border-custom bg-surface p-5"
      aria-labelledby="eid-takbeer-title"
      id="eid-takbeer-card"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="source-text font-bold text-text-primary" id="eid-takbeer-title">
            {isAr ? 'تكبيرات العيد' : 'Eid takbeer'}
          </h2>
          <p className="source-text mt-1 text-xs text-text-secondary" role={state === 'failed' ? 'alert' : undefined}>
            {state === 'failed'
              ? isAr ? 'تعذّر التشغيل. تحقق من الاتصال بالإنترنت.' : 'It could not be played. Check the connection.'
              : isAr ? 'بصوت الشيخ علي ملا، وتتكرر حتى توقفها' : 'By Sheikh Ali Mulla, repeated until you stop it'}
          </p>
        </div>
        <button
          onClick={playing ? stop : () => play(url(version), true)}
          className="shrink-0 rounded-full bg-primary p-3.5 text-white transition-opacity hover:opacity-90"
          aria-label={playing ? (isAr ? 'إيقاف التكبيرات' : 'Stop the takbeer') : isAr ? 'تشغيل التكبيرات' : 'Play the takbeer'}
          id="btn-eid-takbeer"
        >
          {playing ? <Square className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current" />}
        </button>
      </div>
      <Segmented
        id="eid-takbeer-version"
        label={isAr ? 'تكبيرات العيد' : 'Eid takbeer'}
        options={VERSIONS.map((v) => ({ value: v.value, label: isAr ? v.ar : v.en }))}
        value={version}
        onChange={(next) => {
          setVersion(next);
          if (playing) play(url(next), true);
        }}
      />
    </section>
  );
};
