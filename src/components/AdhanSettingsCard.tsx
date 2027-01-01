import React, { useEffect, useState } from 'react';
import { Play, Square } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ADHAN_TYPES, DEFAULT_ADHAN, FAJR_ADHAN, MUEZZINS, QUIET_ALERTS, adhanChoice } from '../data/adhanSounds';
import { adhanAudioService } from '../services/adhanAudioService';
import { isNativePlatform } from '../services/nativeNotificationService';
import type { AdhanSettings } from '../types';
import { Row, Segmented, Switch } from './Controls';

const PlayButton: React.FC<{ label: string; playing?: boolean; onPlay: () => void; isAr: boolean }> = ({
  label,
  playing,
  onPlay,
  isAr,
}) => (
  <button
    onClick={onPlay}
    aria-label={`${playing ? (isAr ? 'إيقاف' : 'Stop') : isAr ? 'استمع إلى' : 'Listen to'} ${label}`}
    className="rounded-full p-2.5 text-primary transition-colors hover:bg-primary/10 dark:text-text-primary"
  >
    {playing ? <Square className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
  </button>
);

/** One choice of a radio group, with a button to listen to it when it has a sound. */
const SoundOption: React.FC<{
  group: string;
  label: string;
  checked: boolean;
  onSelect: () => void;
  playing?: boolean;
  onPlay?: () => void;
  id: string;
  isAr: boolean;
}> = ({ group, label, checked, onSelect, playing, onPlay, id, isAr }) => (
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
    </label>
    {onPlay && <PlayButton label={label} playing={playing} onPlay={onPlay} isAr={isAr} />}
  </div>
);

export const AdhanSettingsCard: React.FC = () => {
  const { settings, updateSettings } = useApp();
  const isAr = settings.language === 'ar';
  const isNative = isNativePlatform();
  const adhan = adhanChoice(settings.adhanSettings);
  const byMuezzin = MUEZZINS.some((m) => m.id === adhan.soundOption);
  const type = ADHAN_TYPES.find((t) => t.id === adhan.type)!;
  const fajr = isAr ? 'أذان خاص بالفجر' : 'Adhan of Fajr';
  const [playing, setPlaying] = useState<string | null>(null);

  const stop = () => {
    adhanAudioService.stop();
    setPlaying(null);
  };
  useEffect(() => () => adhanAudioService.stop(), []);

  const play = async (choice: AdhanSettings) => {
    setPlaying(choice.soundOption);
    const began = await adhanAudioService.play(choice, () => setPlaying(null));
    if (!began) setPlaying(null);
  };

  /** Saves the choice and lets it be heard. */
  const choose = (change: Partial<AdhanSettings>) => {
    const next = { ...adhan, ...change };
    updateSettings({ adhanSettings: next });
    stop();
    if (MUEZZINS.some((m) => m.id === next.soundOption)) void play(next);
    else void adhanAudioService.play(next); // 'vibration' shakes the phone once
  };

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

      {byMuezzin && (
        <div className="mb-4">
          <Segmented
            id="adhan-type-tabs"
            label={isAr ? 'نوع الأذان' : 'Kind of adhan'}
            options={ADHAN_TYPES.map((t) => ({ value: t.id, label: isAr ? t.labelAr : t.labelEn }))}
            value={adhan.type}
            onChange={(id) => choose({ type: id })}
          />
          <p className="source-text mt-2 text-xs text-text-secondary" id="adhan-type-note">
            {isAr ? type.noteAr : type.noteEn}
          </p>
        </div>
      )}

      {/* Notifications ring at the volume of the phone; this one is for the page. */}
      {!isNative && byMuezzin && (
        <label className="source-text mb-3 block text-sm text-text-primary" id="volume-control">
          <span className="mb-1 flex justify-between">
            {isAr ? 'مستوى الصوت' : 'Volume'}
            <span className="font-bold text-primary dark:text-text-primary">{adhan.volume}%</span>
          </span>
          <input
            type="range"
            min="0"
            max="100"
            value={adhan.volume}
            onChange={(e) => {
              const volume = Number(e.target.value);
              adhanAudioService.setVolume(volume);
              updateSettings({ adhanSettings: { ...adhan, volume } });
            }}
            className="w-full cursor-pointer accent-[var(--primary)]"
            id="volume-slider"
          />
        </label>
      )}

      <fieldset className="border-t border-border-custom/70 pt-3" id="basic-sounds-section">
        <legend className="sr-only">{isAr ? 'طريقة التنبيه' : 'Alert'}</legend>
        <SoundOption
          id="sound-method-muezzin"
          group="adhan-alert"
          label={isAr ? 'أذان بصوت مؤذن' : 'Adhan by a muezzin'}
          checked={byMuezzin}
          onSelect={() => choose({ soundOption: DEFAULT_ADHAN.soundOption })}
          isAr={isAr}
        />
        {byMuezzin && (
          <fieldset className="mb-2 ms-2 border-s-2 border-border-custom ps-4" id="muezzin-sounds-section">
            <legend className="sr-only">{isAr ? 'المؤذن' : 'Muezzin'}</legend>
            {MUEZZINS.map((m) => (
              <SoundOption
                key={m.id}
                id={`sound-${m.id}`}
                group="adhan-muezzin"
                label={isAr ? m.nameAr : m.nameEn}
                checked={adhan.soundOption === m.id}
                onSelect={() => choose({ soundOption: m.id })}
                playing={playing === m.id}
                onPlay={() => (playing === m.id ? stop() : void play({ ...adhan, soundOption: m.id }))}
                isAr={isAr}
              />
            ))}
          </fieldset>
        )}
        {QUIET_ALERTS.filter((a) => isNative || a.id !== 'phone').map((a) => (
          <SoundOption
            key={a.id}
            id={`sound-${a.id}`}
            group="adhan-alert"
            label={isAr ? a.nameAr : a.nameEn}
            checked={adhan.soundOption === a.id}
            onSelect={() => choose({ soundOption: a.id })}
            isAr={isAr}
          />
        ))}
      </fieldset>

      {byMuezzin && adhan.type !== 'takbeer' && (
        <div className="mt-2 border-t border-border-custom/70 pt-1" id="fajr-adhan">
          <Row
            title={fajr}
            note={
              isAr
                ? 'فيه «الصلاة خير من النوم»، وهو تسجيل من الدوحة بصوت مؤذن آخر'
                : 'With “as-salatu khayrun mina-n-nawm”, recorded in Doha by another muezzin'
            }
          >
            <div className="flex shrink-0 items-center gap-1">
              <PlayButton
                label={fajr}
                playing={playing === FAJR_ADHAN}
                onPlay={() => (playing === FAJR_ADHAN ? stop() : void play({ ...adhan, soundOption: FAJR_ADHAN }))}
                isAr={isAr}
              />
              <Switch
                id="switch-fajr-adhan"
                label={fajr}
                on={!adhan.sameAtFajr}
                onChange={(on) => updateSettings({ adhanSettings: { ...adhan, sameAtFajr: !on } })}
              />
            </div>
          </Row>
        </div>
      )}

      <p className="source-text mt-3 text-xs text-text-secondary">
        {isNative
          ? isAr
            ? 'يصلك هذا التنبيه عند دخول الوقت ولو كان التطبيق مغلقًا، بمستوى صوت الإشعارات في هاتفك.'
            : 'This alert arrives at prayer time even with the app closed, at the notification volume of the phone.'
          : isAr
            ? 'سيتم تشغيل الأذان المختار عند حلول وقت الصلاة ما دام التطبيق مفتوحاً'
            : 'The chosen adhan plays at prayer time while the app is open'}
      </p>
    </section>
  );
};
