import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import type { ReminderCategory } from '../types';
import { REMINDER_CATEGORIES } from '../services/reminders';
import { ensureNativeNotificationPermission, scheduleSampleReminders } from '../services/nativeNotificationService';
import { Row, Segmented, Switch } from './Controls';
import { KhatmaReminder, TimedReminder } from './TimedReminder';
import { TryRow } from './TryRow';

const ADHKAR_NAMES: Record<ReminderCategory, { ar: string; en: string }> = {
  morning: { ar: 'أذكار الصباح', en: 'Morning adhkar' },
  evening: { ar: 'أذكار المساء', en: 'Evening adhkar' },
  sleep: { ar: 'أذكار النوم', en: 'Sleep adhkar' },
};

/** Adhkar, khatma, Friday, Ramadan and Eid reminders. Android app only: a closed website cannot notify. */
export const ReminderSettings: React.FC = () => {
  const { settings, updateSettings } = useApp();
  const isAr = settings.language === 'ar';
  const [status, setStatus] = useState<'idle' | 'scheduled' | 'denied' | 'error'>('idle');

  const toggle = async (key: 'fridayReminder' | 'ramadanReminders' | 'eidReminders', on: boolean) => {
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
  const eid = isAr ? 'تكبيرات العيد' : 'Eid takbeer';
  const eidShiftLabel = isAr
    ? 'العيد في بلدك مقارنة بتقويم أم القرى'
    : 'Eid in your country, compared with Umm al-Qura';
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
        return (
          <TimedReminder
            key={category}
            id={`adhkar-${category}`}
            name={name}
            value={adhkarReminders[category]}
            onChange={(change) => setAdhkar(category, change)}
          />
        );
      })}
      {settings.khatma && <KhatmaReminder />}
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
      <div>
        <Row
          title={eid}
          note={
            isAr
              ? 'بصوت التكبير: مغرب ليلة الفطر وفجر يومه، وكل فجر من يوم عرفة إلى آخر أيام التشريق'
              : 'With the takbeer: at Maghrib before al-Fitr and its Fajr, and every Fajr from Arafah to the last day of Tashreeq'
          }
        >
          <Switch id="switch-eid" label={eid} on={settings.eidReminders} onChange={(on) => toggle('eidReminders', on)} />
        </Row>
        {settings.eidReminders && (
          <div className="pb-3">
            <p className="source-text mb-1.5 text-xs text-text-secondary">{eidShiftLabel}</p>
            <Segmented
              id="eid-shift"
              label={eidShiftLabel}
              options={shifts}
              value={settings.eidShift}
              onChange={(eidShift) => updateSettings({ eidShift })}
            />
          </div>
        )}
      </div>
      <TryRow
        id="btn-sample-reminders"
        title={isAr ? 'تجربة التذكيرات' : 'Try the reminders'}
        note={isAr ? 'نموذج للجمعة ولرمضان وللأذكار وللعيد بعد دقيقة' : 'A Friday, a Ramadan, an adhkar and an Eid sample in a minute'}
        status={status}
        onTry={sendSamples}
      />
    </>
  );
};
