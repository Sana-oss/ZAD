import React, { useEffect, useRef, useState } from 'react';
import { Play, Square } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ADHAN_SOUND_OPTIONS, ADHAN_TYPES, AdhanSound } from '../data/adhanSounds';
import { adhanAudioService } from '../services/adhanAudioService';
import { AdhanSettings } from '../types';

const DEFAULT_ADHAN: AdhanSettings = { type: 'full_adhan', soundOption: 'makkah', volume: 80 };
const PREVIEW_MS = 30000;

const basicSounds = ADHAN_SOUND_OPTIONS.filter((s) => s.category === 'basic');
const muezzins = ADHAN_SOUND_OPTIONS.filter((s) => s.category === 'muezzin');

/** One choice of a radio group, with a button to listen to it when it has a sound. */
const SoundOption: React.FC<{
  group: string;
  label: string;
  checked: boolean;
  isNew?: boolean;
  onSelect: () => void;
  playing?: boolean;
  onPlay?: () => void;
  id: string;
  isAr: boolean;
}> = ({ group, label, checked, isNew, onSelect, playing, onPlay, id, isAr }) => (
  <div className="flex items-center gap-2">
    <label className="source-text flex flex-1 cursor-pointer items-center gap-3 py-2.5 text-sm text-text-primary">
      <input
        type="radio"
        name={group}
        checked={checked}
        onChange={onSelect}
        className="h-5 w-5 shrink-0 accent-[var(--primary)]"
        id={id}
      />
      <span className={checked ? 'font-bold' : ''}>{label}</span>
      {isNew && (
        <span className="rounded-full bg-accent-gold/15 px-2 text-[11px] font-semibold text-accent-gold">
          {isAr ? 'جديد' : 'New'}
        </span>
      )}
    </label>
    {onPlay && (
      <button
        onClick={onPlay}
        aria-label={`${playing ? (isAr ? 'إيقاف' : 'Stop') : isAr ? 'استمع إلى' : 'Listen to'} ${label}`}
        className="rounded-full p-2.5 text-primary transition-colors hover:bg-primary/10"
      >
        {playing ? <Square className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
      </button>
    )}
  </div>
);

export const AdhanSettingsCard: React.FC = () => {
  const { settings, updateSettings } = useApp();
  const isAr = settings.language === 'ar';
  const adhan = settings.adhanSettings ?? DEFAULT_ADHAN;
  const [playing, setPlaying] = useState<string | null>(null);
  const stopTimer = useRef<number | undefined>(undefined);

  const update = (change: Partial<AdhanSettings>) => updateSettings({ adhanSettings: { ...adhan, ...change } });

  const stop = () => {
    window.clearTimeout(stopTimer.current);
    adhanAudioService.stopSound();
    setPlaying(null);
  };

  useEffect(() => () => window.clearTimeout(stopTimer.current), []);

  const play = (sound: AdhanSound) => {
    stop();
    if (sound.audioUrl) {
      setPlaying(sound.id);
      stopTimer.current = window.setTimeout(() => setPlaying(null), PREVIEW_MS);
      adhanAudioService.setVolume(adhan.volume);
    }
    // Without a file, 'vibration' shakes the phone once; the quiet ones do nothing.
    void adhanAudioService.playSound(sound.id, sound.audioUrl);
  };

  const select = (sound: AdhanSound) => {
    update({ soundOption: sound.id });
    play(sound);
  };

  const byMuezzin = muezzins.some((s) => s.id === adhan.soundOption);
  const option = (sound: AdhanSound, group: string) => (
    <SoundOption
      key={sound.id}
      id={`sound-${sound.id}`}
      group={group}
      label={isAr ? sound.nameAr : sound.nameEn}
      checked={adhan.soundOption === sound.id}
      isNew={sound.isNew}
      onSelect={() => select(sound)}
      playing={playing === sound.id}
      onPlay={sound.audioUrl ? () => (playing === sound.id ? stop() : play(sound)) : undefined}
      isAr={isAr}
    />
  );

  return (
    <section
      className="relative rounded-3xl border border-border-custom bg-surface p-5"
      aria-labelledby="adhan-settings-title"
      id="adhan-settings-card"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      <h2 className="source-text mb-4 font-bold text-text-primary" id="adhan-settings-title">
        {isAr ? 'صوت الأذان' : 'Adhan sound'}
      </h2>

      <div
        className="mb-5 flex rounded-xl bg-surface-muted p-1"
        role="group"
        aria-label={isAr ? 'نوع الأذان' : 'Kind of adhan'}
        id="adhan-type-tabs"
      >
        {ADHAN_TYPES.map((type) => (
          <button
            key={type.id}
            onClick={() => update({ type: type.id })}
            aria-pressed={adhan.type === type.id}
            className={`source-text flex-1 rounded-lg px-2 py-1.5 text-xs transition-colors ${
              adhan.type === type.id
                ? 'bg-surface font-bold text-primary shadow-sm dark:text-white'
                : 'text-text-secondary hover:text-text-primary'
            }`}
            id={`tab-${type.id}`}
          >
            {isAr ? type.labelAr : type.labelEn}
          </button>
        ))}
      </div>

      <label className="source-text mb-3 block text-sm text-text-primary" id="volume-control">
        <span className="mb-1 flex justify-between">
          {isAr ? 'مستوى الصوت' : 'Volume'}
          <span className="font-bold text-primary">{adhan.volume}%</span>
        </span>
        <input
          type="range"
          min="0"
          max="100"
          value={adhan.volume}
          onChange={(e) => {
            const volume = Number(e.target.value);
            adhanAudioService.setVolume(volume);
            update({ volume });
          }}
          className="w-full cursor-pointer accent-[var(--primary)]"
          id="volume-slider"
        />
      </label>

      <fieldset className="border-t border-border-custom/70 pt-3" id="basic-sounds-section">
        <legend className="sr-only">{isAr ? 'طريقة التنبيه' : 'Alert'}</legend>
        <SoundOption
          id="sound-method-muezzin"
          group="adhan-alert"
          label={isAr ? 'أذان بصوت مؤذن' : 'Adhan by a muezzin'}
          checked={byMuezzin}
          onSelect={() => select(muezzins.find((s) => s.id === DEFAULT_ADHAN.soundOption)!)}
          isAr={isAr}
        />
        {byMuezzin && (
          <fieldset className="mb-2 ms-2 border-s-2 border-border-custom ps-4" id="muezzin-sounds-section">
            <legend className="sr-only">{isAr ? 'المؤذن' : 'Muezzin'}</legend>
            {muezzins.map((sound) => option(sound, 'adhan-muezzin'))}
          </fieldset>
        )}
        {basicSounds.map((sound) => option(sound, 'adhan-alert'))}
      </fieldset>

      <p className="source-text mt-3 text-xs text-text-secondary">
        {isAr
          ? 'سيتم تشغيل الأذان المختار عند حلول وقت الصلاة ما دام التطبيق مفتوحاً'
          : 'The chosen adhan plays at prayer time while the app is open'}
      </p>
    </section>
  );
};
