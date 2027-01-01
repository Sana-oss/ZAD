import React, { useState } from 'react';
import { Check, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useOpenPortion } from '../../hooks/useOpenPortion';
import { adhkarDay } from '../../services/adhkarDay';
import {
  finishDay,
  finishPortion,
  isDoneToday,
  pagesLeft,
  percentRead,
  portion,
  undoToday,
  type Khatma,
} from '../../services/khatma';
import { isNativePlatform } from '../../services/nativeNotificationService';
import { pagesLabelAr } from '../../utils/arabicPlural';
import { KhatmaReminder } from '../TimedReminder';
import { KhatmaForm } from './KhatmaForm';
import { dayLabel } from './dayLabel';

const PRIMARY =
  'flex-1 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover active-press';
const SECONDARY =
  'flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-surface-muted px-4 py-2.5 text-sm font-semibold text-primary active-press dark:text-text-primary';
const LINK = 'text-xs font-semibold text-primary underline-offset-4 hover:underline dark:text-text-primary';

/** The khatma on the home page: begin one, or read and follow the current one. */
export const KhatmaCard: React.FC = () => {
  const { settings, updateSettings } = useApp();
  const openPortion = useOpenPortion();
  const isAr = settings.language === 'ar';
  const { khatma } = settings;
  const [panel, setPanel] = useState<'none' | 'form' | 'manage' | 'stop'>('none');

  const today = adhkarDay();
  const save = (next: Khatma | null) => updateSettings({ khatma: next });
  const next = khatma ? portion(khatma, today) : null;
  const close = () => setPanel('none');

  let body: React.ReactNode;
  if (!khatma || !next) {
    // None yet, or finished.
    body = (
      <>
        <div className="flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <h2 className="font-bold text-text-primary">
              {khatma ? (isAr ? 'أتممت الختمة' : 'Khatma finished') : isAr ? 'ختمة القرآن' : 'Khatma'}
            </h2>
            <p className="text-xs text-text-secondary">
              {khatma
                ? isAr
                  ? `من صفحة ${khatma.startPage} إلى آخر المصحف. تقبّل الله منك.`
                  : `From page ${khatma.startPage} to the end. May Allah accept it.`
                : isAr
                  ? 'وِرد كل يوم حتى تختم في الموعد الذي تختاره'
                  : 'A portion every day until the date you choose'}
            </p>
          </div>
          {panel !== 'form' && (
            <button
              onClick={() => setPanel('form')}
              className="shrink-0 rounded-2xl bg-primary px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-hover active-press"
              id="btn-new-khatma"
            >
              {khatma ? (isAr ? 'ختمة جديدة' : 'New one') : isAr ? 'ابدأ' : 'Begin'}
            </button>
          )}
        </div>
        {panel === 'form' && <KhatmaForm onDone={close} />}
        {khatma && panel !== 'form' && (
          <div className="mt-3 flex gap-5">
            {isDoneToday(khatma, today) && (
              <button onClick={() => save(undoToday(khatma, today))} className={LINK} id="btn-undo-portion">
                {isAr ? 'تراجع عن إتمام اليوم' : "Undo today's portion"}
              </button>
            )}
            <button onClick={() => save(null)} className={LINK} id="btn-dismiss-khatma">
              {isAr ? 'إخفاء' : 'Hide'}
            </button>
          </div>
        )}
      </>
    );
  } else {
    const done = isDoneToday(khatma, today);
    const count = next.to - next.from + 1;
    const range =
      count === 1
        ? isAr ? `صفحة ${next.from}` : `page ${next.from}`
        : isAr ? `من صفحة ${next.from} إلى ${next.to}` : `pages ${next.from} to ${next.to}`;
    const percent = percentRead(khatma);
    body = (
      <>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-xs text-text-secondary">
              {done && <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />}
              {done ? (isAr ? 'أتممت ورد اليوم' : "Today's portion is done") : isAr ? 'ورد اليوم من الختمة' : "Today's portion"}
            </p>
            <h2 className="font-bold text-text-primary" id="khatma-portion">
              {done ? (isAr ? `ورد الغد ${range}` : `Tomorrow: ${range}`) : range.replace(/^p/, 'P')}
            </h2>
          </div>
          <button
            onClick={() => setPanel(panel === 'none' ? 'manage' : 'none')}
            aria-label={isAr ? 'إدارة الختمة' : 'Manage the khatma'}
            aria-expanded={panel !== 'none'}
            className="-me-1.5 -mt-1.5 shrink-0 rounded-full p-2.5 text-text-secondary hover:bg-surface-muted"
            id="btn-manage-khatma"
          >
            <SlidersHorizontal className="h-5 w-5" />
          </button>
        </div>

        <div
          className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-muted"
          role="progressbar"
          aria-valuenow={percent}
          aria-label={isAr ? 'التقدم في الختمة' : 'Progress'}
        >
          <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-1.5 text-xs text-text-secondary" id="khatma-progress">
          {isAr
            ? `${percent}% · الباقي ${pagesLabelAr(pagesLeft(khatma))} · تختم ${dayLabel(finishDay(khatma, today), isAr)}`
            : `${percent}% · ${pagesLeft(khatma)} left · done ${dayLabel(finishDay(khatma, today), isAr)}`}
        </p>

        {panel === 'none' && (
          <div className="mt-4 flex gap-2">
            <button onClick={openPortion} className={done ? SECONDARY : PRIMARY} id="btn-read-portion">
              {done
                ? isAr ? 'اقرأه الآن' : 'Read it now'
                : khatma.openPage && khatma.openPage > next.from
                  ? isAr ? `تابع من ${khatma.openPage}` : `Continue at ${khatma.openPage}`
                  : isAr ? 'اقرأ الورد' : 'Read'}
            </button>
            {done ? (
              <button onClick={() => save(undoToday(khatma, today))} className={SECONDARY} id="btn-undo-portion">
                {isAr ? 'تراجع' : 'Undo'}
              </button>
            ) : (
              <button onClick={() => save(finishPortion(khatma, today))} className={SECONDARY} id="btn-finish-portion">
                <Check className="h-4 w-4" />
                {isAr ? 'أتممت الورد' : 'Finished'}
              </button>
            )}
          </div>
        )}

        {panel === 'manage' && (
          <div className="mt-3 divide-y divide-border-custom/60 border-t border-border-custom/60">
            {isNativePlatform() && <KhatmaReminder />}
            <div className="flex gap-2 pt-3">
              <button onClick={() => setPanel('form')} className={SECONDARY} id="btn-change-khatma">
                {isAr ? 'تغيير المدة' : 'Change length'}
              </button>
              <button onClick={() => setPanel('stop')} className={SECONDARY} id="btn-stop-khatma">
                {isAr ? 'إنهاء الختمة' : 'Stop'}
              </button>
            </div>
          </div>
        )}
        {panel === 'form' && <KhatmaForm current={khatma} onDone={close} />}
        {panel === 'stop' && (
          <div className="mt-4" role="alert">
            <p className="text-sm text-text-primary">
              {isAr ? 'سيُحذف تقدمك في هذه الختمة. هل تنهيها؟' : 'Your progress in this khatma will be deleted. Stop it?'}
            </p>
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => {
                  save(null);
                  close();
                }}
                className={SECONDARY}
                id="btn-confirm-stop"
              >
                {isAr ? 'نعم، أنهِها' : 'Yes, stop'}
              </button>
              <button onClick={close} className={PRIMARY}>
                {isAr ? 'متابعة الختمة' : 'Keep going'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <section
      className="source-text rounded-3xl border border-border-custom bg-surface p-5"
      dir={isAr ? 'rtl' : 'ltr'}
      id="khatma-card"
    >
      {body}
    </section>
  );
};
