import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { TOTAL_PAGES } from '../../data/juzMapping';
import { adhkarDay } from '../../services/adhkarDay';
import { daysFor, finishDay, portion, reschedule, startKhatma, type Khatma } from '../../services/khatma';
import { quranService } from '../../services/quranService';
import { pagesLabelAr } from '../../utils/arabicPlural';
import { Segmented } from '../Controls';
import { dayLabel } from './dayLabel';

const PRESETS = { days: [30, 60, 90], pages: [4, 10, 20] };

/** Chooses the length of a new khatma, or of what is left of `current`. */
export const KhatmaForm: React.FC<{ current?: Khatma; onDone: () => void }> = ({ current, onDone }) => {
  const { settings, updateSettings } = useApp();
  const isAr = settings.language === 'ar';
  const today = adhkarDay();

  const [by, setBy] = useState<'days' | 'pages'>('days');
  const [amount, setAmount] = useState('30');
  const [from, setFrom] = useState<'start' | 'here'>('start');
  const [herePage, setHerePage] = useState(1);

  const progress = settings.quranProgress;
  useEffect(() => {
    if (current || !progress) return;
    let active = true;
    quranService.getVerses(progress.surahNumber).then(
      (verses) => active && setHerePage(verses[progress.verseNumber - 1]?.pageNumber ?? 1),
      () => undefined, // then the choice is not offered
    );
    return () => {
      active = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const startPage = current ? current.nextPage : from === 'here' ? herePage : 1;
  const pages = TOTAL_PAGES - startPage + 1;
  const n = Number(amount);
  const valid = Number.isInteger(n) && n >= 1 && n <= pages;
  const days = by === 'days' ? n : daysFor(pages, n);
  const plan = !valid ? null : current ? reschedule(current, days, today) : startKhatma(startPage, days, today);
  const first = plan && portion(plan, today);
  const perDay = first ? first.to - first.from + 1 : 0;

  return (
    <div className="source-text mt-4 flex flex-col gap-4" id="khatma-form">
      {!current && herePage > 1 && (
        <div>
          <p className="mb-1.5 text-xs text-text-secondary">{isAr ? 'تبدأ من' : 'Begin at'}</p>
          <Segmented<'start' | 'here'>
            id="khatma-from"
            label={isAr ? 'تبدأ من' : 'Begin at'}
            options={[
              { value: 'start', label: isAr ? 'أول المصحف' : 'The first page' },
              { value: 'here', label: isAr ? `موضعك، صفحة ${herePage}` : `Your place, page ${herePage}` },
            ]}
            value={from}
            onChange={setFrom}
          />
        </div>
      )}
      <div>
        <p className="mb-1.5 text-xs text-text-secondary">{isAr ? 'حسب' : 'Plan by'}</p>
        <Segmented<'days' | 'pages'>
          id="khatma-by"
          label={isAr ? 'حسب' : 'Plan by'}
          options={[
            { value: 'days', label: isAr ? 'عدد الأيام' : 'Number of days' },
            { value: 'pages', label: isAr ? 'صفحات كل يوم' : 'Pages a day' },
          ]}
          value={by}
          onChange={(value) => {
            setBy(value);
            setAmount(String(value === 'days' ? 30 : 20));
          }}
        />
        <div className="mt-2 flex items-center gap-2">
          {PRESETS[by].map((preset) => (
            <button
              key={preset}
              onClick={() => setAmount(String(preset))}
              aria-pressed={n === preset}
              className={`flex-1 rounded-xl border py-2 text-sm tabular-nums transition-colors ${
                n === preset
                  ? 'border-primary bg-primary font-bold text-white'
                  : 'border-border-custom text-text-primary hover:border-primary/40'
              }`}
            >
              {preset}
            </button>
          ))}
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={pages}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            aria-label={by === 'days' ? (isAr ? 'عدد الأيام' : 'Number of days') : isAr ? 'صفحات كل يوم' : 'Pages a day'}
            className="w-20 rounded-xl border border-border-custom bg-surface py-2 text-center text-sm font-semibold text-text-primary"
            id="khatma-amount"
          />
        </div>
      </div>
      <p className="text-xs text-text-secondary" role="status" id="khatma-preview">
        {plan
          ? isAr
            ? `${perDay === 1 ? '' : 'نحو '}${pagesLabelAr(perDay)} كل يوم، وتختم ${dayLabel(finishDay(plan, today), isAr)}.`
            : `About ${perDay} page${perDay === 1 ? '' : 's'} a day, finishing on ${dayLabel(finishDay(plan, today), isAr)}.`
          : isAr
            ? `اكتب رقمًا من 1 إلى ${pages}.`
            : `Enter a number from 1 to ${pages}.`}
      </p>
      <div className="flex gap-2">
        <button
          onClick={() => {
            if (!plan) return;
            updateSettings({ khatma: plan });
            onDone();
          }}
          disabled={!plan}
          className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover active-press disabled:opacity-40"
          id="btn-save-khatma"
        >
          {current ? (isAr ? 'حفظ' : 'Save') : isAr ? 'ابدأ الختمة' : 'Begin'}
        </button>
        <button
          onClick={onDone}
          className="rounded-xl bg-surface-muted px-5 text-sm font-semibold text-text-primary active-press"
        >
          {isAr ? 'إلغاء' : 'Cancel'}
        </button>
      </div>
    </div>
  );
};
