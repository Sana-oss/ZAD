import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import type { ReminderCategory } from '../types';
import { REMINDER_CATEGORIES } from '../services/reminders';
import { ensureNativeNotificationPermission, scheduleSampleReminders } from '../services/nativeNotificationService';
import { Row, Segmented, Switch } from './Controls';
import { TryRow } from './TryRow';

const ADHKAR_NAMES: Record<ReminderCategory, { ar: string; en: string }> = {
  morning: { ar: 'أذكار الصباح', en: 'Morning adhkar' },
  evening: { ar: 'أذكار المساء', en: 'Evening adhkar' },
  sleep: { ar: 'أذكار النوم', en: 'Sleep adhkar' },
};

/** Adhkar, Friday and Ramadan reminders. Android app only: a closed website cannot notify. */
export const ReminderSettings: React.FC = () => {
  const { settings, updateSettings } = useApp();
  const isAr = settings.language === 'ar';
  const [status, setStatus] = useState<'idle' | 'scheduled' | 'denied' | 'error'>('idle');

  const toggle = async (key: 'fridayReminder' | 'ramadanReminders', on: boolean) => {
    updateSettings({ [key]: on && (await ensureNativeNotificationPermission()) });
  };

  const { adhkarReminders } = settings;
  const setAdhkar = (category: ReminderCategory, change: Partial<{ on: boolean; time: string }>) =>
    updateSettings({ adhkarReminders: { ...adhkarReminders, [category]: { ...adhkarReminders[category], ...change } } });

  const sendSamples = async () => {
    try {
      setStatus((await scheduleSampleReminders()) ? 'scheduled' : 'denied');
    } catch (err) {
      console.error('Could not schedule the sample reminders:', err);
      setStatus('error');
    }
  };

  const friday = isAr ? 'رسالة الجمعة' : 'Friday message';
  const ramadan = isAr ? 'تذكيرات رمضان' : 'Ramadan reminders';
  const shifts = [
    { value: -1, label: isAr ? 'قبله بيوم' : 'Day earlier' },
    { value: 0, label: isAr ? 'أم القرى' : 'Umm al-Qura' },
    { value: 1, label: isAr ? 'بعده بيوم' : 'Day later' },
  ] as const;

  const shiftLabel = isAr
    ? 'بداية رمضان في بلدك مقارنة بتقويم أم القرى'
    : 'Start of Ramadan in your country, compared with Umm al-Qura';

  return (
    <>
      {REMINDER_CATEGORIES.map((category) => {
        const name = ADHKAR_NAMES[category][isAr ? 'ar' : 'en'];
        const { on, time } = adhkarReminders[category];
        return (
          <Row key={category} title={name}>
            <div className="flex shrink-0 items-center gap-3">
              {on && (
                <input
                  type="time"
                  id={`time-${category}`}
                  value={time}
                  onChange={(e) => e.target.value && setAdhkar(category, { time: e.target.value })}
                  aria-label={isAr ? `وقت تذكير ${name}` : `Time of the ${name} reminder`}
                  className="rounded-xl bg-surface-muted px-2.5 py-1.5 text-sm font-semibold tabular-nums text-text-primary [&::-webkit-calendar-picker-indicator]:hidden"
                />
              )}
              <Switch
                id={`switch-adhkar-${category}`}
                label={name}
                on={on}
                onChange={async (next) =>
                  setAdhkar(category, { on: next && (await ensureNativeNotificationPermission()) })
                }
              />
            </div>
          </Row>
        );
      })}
      <Row title={friday} note={isAr ? 'حديث كل جمعة الساعة 9 صباحًا' : 'A hadith every Friday at 9 am'}>
        <Switch id="switch-friday" label={friday} on={settings.fridayReminder} onChange={(on) => toggle('fridayReminder', on)} />
      </Row>
      <div>
        <Row
          title={ramadan}
          note={isAr ? 'قبل كل صلاة بـ15 دقيقة، وقبل الفجر بـ30 دقيقة' : '15 minutes before each prayer, 30 before Fajr'}
        >
          <Switch id="switch-ramadan" label={ramadan} on={settings.ramadanReminders} onChange={(on) => toggle('ramadanReminders', on)} />
        </Row>
        {settings.ramadanReminders && (
          <div className="pb-3">
            <p className="source-text mb-1.5 text-xs text-text-secondary">{shiftLabel}</p>
            <Segmented
              id="ramadan-shift"
              label={shiftLabel}
              options={shifts}
              value={settings.ramadanShift}
              onChange={(ramadanShift) => updateSettings({ ramadanShift })}
            />
          </div>
        )}
      </div>
      <TryRow
        id="btn-sample-reminders"
        title={isAr ? 'تجربة التذكيرات' : 'Try the reminders'}
        note={isAr ? 'نموذج للجمعة ولرمضان وللأذكار بعد دقيقة' : 'A Friday, a Ramadan and an adhkar sample in a minute'}
        status={status}
        onTry={sendSamples}
      />
    </>
  );
};
