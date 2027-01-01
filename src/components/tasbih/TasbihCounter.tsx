import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { RotateCcw, SlidersHorizontal, Undo2, Vibrate, VibrateOff } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DHIKR_LIST } from '../../data/adhkar';
import { adhkarDay } from '../../services/adhkarDay';
import { dhikrAttribution, sourceLine } from '../../services/content/attribution';
import { add, countOf, endsRound, readTasbih, reset, roundOf, totalToday } from '../../services/tasbih';
import { arabicCountNoun } from '../../utils/arabicPlural';
import { DhikrSource } from '../content/DhikrSource';
import { Beads } from './Beads';
import { TasbihChoice } from './TasbihChoice';

const KEY = 'zad_tasbih';
const PUBLISHED = DHIKR_LIST.filter((d) => d.category === 'tasbih');
const TOOL =
  'grid h-11 w-11 shrink-0 max-[359px]:w-9 place-items-center rounded-full text-text-secondary transition-colors hover:bg-surface-muted active-press disabled:opacity-35';

const load = () => {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    // Storage blocked: count without it.
  }
  return readTasbih(saved, PUBLISHED.map((d) => d.id));
};

/** Counts any dhikr to any number. The whole area below the dhikr counts, so it needs no looking. */
export const TasbihCounter: React.FC = () => {
  const isAr = useApp().settings.language === 'ar';
  const [tasbih, setTasbih] = useState(load);
  const [choosing, setChoosing] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(tasbih));
    } catch {
      // Storage full or blocked: the count still works until the app is closed.
    }
  }, [tasbih]);

  // The list of adhkar is long: come back to the dhikr and its count.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [choosing]);

  const today = adhkarDay();
  const count = countOf(tasbih);
  const { inRound, rounds } = roundOf(tasbih, count);
  const total = totalToday(tasbih, today);
  const published = PUBLISHED.find((d) => d.id === tasbih.chosen);
  const text = published?.text ?? tasbih.own.find((d) => d.id === tasbih.chosen)?.text;
  const canVibrate = typeof navigator.vibrate === 'function';

  const tell = () => {
    if (tasbih.vibrate && canVibrate) navigator.vibrate(endsRound(tasbih, count + 1) ? 350 : 25);
    setTasbih((t) => add(t, 1, adhkarDay()));
  };

  // Count with the keyboard, wherever the focus is.
  const latest = useRef(tell);
  latest.current = tell;
  useEffect(() => {
    if (choosing) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== ' ' && e.key !== 'Enter') || e.repeat) return;
      if ((e.target as HTMLElement).closest('button, a, input, select, textarea')) return;
      e.preventDefault();
      latest.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [choosing]);

  const askReset = () => {
    const question = isAr ? 'هل تعيد العدّاد إلى الصفر؟ يبقى مجموع اليوم كما هو.' : "Set the counter to zero? Today's total stays.";
    if (window.confirm(question)) setTasbih(reset);
  };

  const times = (n: number) => (isAr ? `${n} ${arabicCountNoun(n, 'مرة', 'مرات')}` : `${n}`);
  const roundsLabel = isAr
    ? rounds === 1 ? 'دورة كاملة' : rounds === 2 ? 'دورتان كاملتان' : `${rounds} ${arabicCountNoun(rounds, 'دورة', 'دورات')}`
    : `${rounds} ${rounds === 1 ? 'round' : 'rounds'}`;

  return (
    <div className="source-text mx-auto max-w-3xl px-4 sm:px-6" id="tasbih-counter">
      <div className="relative -mt-8 rounded-3xl border border-border-custom bg-surface p-5">
        <p
          className={`text-center font-semibold leading-loose text-text-primary ${text && text.length > 90 ? 'text-base' : 'text-2xl'}`}
          dir="auto"
          lang={published ? 'ar' : undefined}
          id="tasbih-text"
        >
          {text}
        </p>
        {!isAr && published?.translation && (
          <p className="text-center text-sm text-text-secondary" dir="ltr" lang="en">{published.translation}</p>
        )}
        {published && (
          <p className="text-center text-xs text-text-secondary">{sourceLine(dhikrAttribution(published), isAr ? 'ar' : 'en')}</p>
        )}
        <div className="mt-3 flex items-center border-t border-border-custom/70 pt-2">
          <button
            onClick={() => setChoosing((v) => !v)}
            aria-expanded={choosing}
            className="me-auto flex items-center gap-2 whitespace-nowrap rounded-xl bg-surface-muted px-3.5 py-2 text-sm font-semibold text-primary active-press dark:text-text-primary"
            id="btn-tasbih-choose"
          >
            <SlidersHorizontal className="h-4 w-4 shrink-0 max-[359px]:hidden" />
            {choosing ? (isAr ? 'العودة إلى العدّ' : 'Back to counting') : isAr ? 'الذكر والعدد' : 'Dhikr and target'}
          </button>
          {!choosing && (
            <>
              {canVibrate && (
                <button
                  onClick={() => setTasbih((t) => ({ ...t, vibrate: !t.vibrate }))}
                  className={TOOL}
                  aria-label={isAr ? 'الاهتزاز' : 'Vibration'}
                  aria-pressed={tasbih.vibrate}
                  id="btn-tasbih-vibrate"
                >
                  {tasbih.vibrate ? <Vibrate className="h-5 w-5" /> : <VibrateOff className="h-5 w-5" />}
                </button>
              )}
              <button
                onClick={() => setTasbih((t) => add(t, -1, adhkarDay()))}
                disabled={count === 0}
                className={TOOL}
                aria-label={isAr ? 'تراجع عن آخر ضغطة' : 'Take back the last count'}
                id="btn-tasbih-undo"
              >
                <Undo2 className="h-5 w-5" />
              </button>
              <button
                onClick={askReset}
                disabled={count === 0}
                className={TOOL}
                aria-label={isAr ? 'تصفير العدّاد' : 'Set to zero'}
                id="btn-tasbih-reset"
              >
                <RotateCcw className="h-5 w-5" />
              </button>
            </>
          )}
        </div>
      </div>

      {choosing ? (
        <TasbihChoice tasbih={tasbih} published={PUBLISHED} onChange={setTasbih} onDone={() => setChoosing(false)} />
      ) : (
        <>
          <button
            onClick={tell}
            className="group flex min-h-[max(19rem,calc(100dvh-27rem))] w-full touch-manipulation select-none flex-col items-center justify-center gap-4 py-5 [-webkit-tap-highlight-color:transparent]"
            aria-label={
              isAr
                ? `عدّ. ${tasbih.target ? `${inRound} من ${tasbih.target}` : times(inRound)}`
                : `Count. ${inRound}${tasbih.target ? ` of ${tasbih.target}` : ''}`
            }
            id="btn-tasbih-count"
          >
            <span className="relative grid h-60 w-60 place-content-center rounded-full transition-transform duration-75 group-active:scale-[.97]">
              <Beads count={inRound} target={tasbih.target} />
              <span className={`font-bold leading-none text-text-primary ${inRound > 9999 ? 'text-5xl' : 'text-7xl'}`} id="tasbih-count">
                {inRound}
              </span>
              <span className="mt-2 text-sm text-text-secondary">
                {tasbih.target ? (isAr ? `من ${tasbih.target}` : `of ${tasbih.target}`) : isAr ? 'عدّ مفتوح' : 'No target'}
              </span>
            </span>
            <span className="min-h-6 text-sm text-text-secondary" id="tasbih-total">
              {total === 0 && rounds === 0
                ? isAr ? 'اضغط في أي مكان هنا للعدّ' : 'Tap anywhere here to count'
                : [rounds > 0 && roundsLabel, isAr ? `مجموع اليوم ${total}` : `${total} today`].filter(Boolean).join(isAr ? '، ' : ', ')}
            </span>
          </button>
          {published && (
            <div className="mb-6 rounded-3xl border border-border-custom bg-surface p-5" id="tasbih-source">
              <DhikrSource key={published.id} dhikr={published} />
            </div>
          )}
        </>
      )}
    </div>
  );
};
