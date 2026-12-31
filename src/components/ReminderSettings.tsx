import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { ensureNativeNotificationPermission, scheduleSampleReminders } from '../services/nativeNotificationService';

const ROW = 'p-3 rounded-2xl bg-surface-muted/10 border border-border-custom/30';

const Texts: React.FC<{ title: string; note: string }> = ({ title, note }) => (
  <div className="text-right">
    <span className="source-text font-bold text-sm block text-text-primary">{title}</span>
    <span className="source-text text-[10px] font-semibold text-text-secondary mt-0.5 block" dir="auto">{note}</span>
  </div>
);

const Switch: React.FC<{ id: string; label: string; on: boolean; onChange: (on: boolean) => void }> = (p) => (
  <button
    onClick={() => p.onChange(!p.on)}
    className={`w-11 h-6 shrink-0 flex items-center rounded-full p-0.5 transition-all duration-300 ${
      p.on ? 'bg-primary justify-end' : 'bg-text-secondary/20 justify-start'
    }`}
    id={p.id}
    role="switch"
    aria-checked={p.on}
    aria-label={p.label}
  >
    <span className="h-5 w-5 rounded-full bg-white shadow-sm" />
  </button>
);

/** Friday and Ramadan reminders. Android app only: a closed website cannot notify. */
export const ReminderSettings: React.FC = () => {
  const { settings, updateSettings } = useApp();
  const isAr = settings.language === 'ar';
  const [status, setStatus] = useState<'idle' | 'scheduled' | 'denied' | 'error'>('idle');

  const toggle = async (key: 'fridayReminder' | 'ramadanReminders', on: boolean) => {
    updateSettings({ [key]: on && (await ensureNativeNotificationPermission()) });
  };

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

  return (
    <>
      <div className={`flex items-center justify-between gap-3 ${ROW}`}>
        <Switch id="switch-friday" label={friday} on={settings.fridayReminder} onChange={(on) => toggle('fridayReminder', on)} />
        <Texts title={friday} note={isAr ? 'حديث كل جمعة الساعة 9 صباحًا' : 'A hadith every Friday at 9 am'} />
      </div>

      <div className={ROW}>
        <div className="flex items-center justify-between gap-3">
          <Switch id="switch-ramadan" label={ramadan} on={settings.ramadanReminders} onChange={(on) => toggle('ramadanReminders', on)} />
          <Texts
            title={ramadan}
            note={isAr ? 'قبل كل صلاة بـ15 دقيقة، وقبل الفجر بـ30 دقيقة' : '15 minutes before each prayer, 30 before Fajr'}
          />
        </div>
        {settings.ramadanReminders && (
          <div className="mt-3 border-t border-border-custom/30 pt-3" dir={isAr ? 'rtl' : 'ltr'}>
            <p className="source-text text-[11px] font-semibold text-text-secondary mb-2" id="ramadan-shift-label">
              {isAr ? 'بداية رمضان في بلدك مقارنة بتقويم أم القرى' : 'Start of Ramadan in your country, compared with Umm al-Qura'}
            </p>
            <div className="grid grid-cols-3 gap-2" role="group" aria-labelledby="ramadan-shift-label">
              {shifts.map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => updateSettings({ ramadanShift: value })}
                  aria-pressed={settings.ramadanShift === value}
                  className={`source-text rounded-xl border px-2 py-2 text-xs font-bold ${
                    settings.ramadanShift === value
                      ? 'border-primary bg-primary text-white'
                      : 'border-border-custom text-text-secondary'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className={ROW}>
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={sendSamples}
            className="source-text rounded-full bg-primary px-4 py-2 text-xs font-bold text-white active-press"
            id="btn-sample-reminders"
          >
            {isAr ? 'إرسال' : 'Send'}
          </button>
          <Texts
            title={isAr ? 'تجربة التذكيرات' : 'Try the reminders'}
            note={isAr ? 'نموذج للجمعة ونموذج لرمضان بعد دقيقة' : 'A Friday and a Ramadan sample in a minute'}
          />
        </div>
        {status !== 'idle' && (
          <p className="source-text text-[11px] font-semibold text-text-secondary mt-2" role="status" id="sample-status">
            {status === 'scheduled' && (isAr ? 'تمت الجدولة، سيصلك الإشعاران بعد دقيقة.' : 'Scheduled. Both arrive in a minute.')}
            {status === 'denied' &&
              (isAr ? 'إذن الإشعارات غير ممنوح. فعّله من إعدادات الهاتف.' : 'Notifications are not allowed. Allow them in the phone settings.')}
            {status === 'error' && (isAr ? 'تعذّرت جدولة التذكيرات.' : 'The reminders could not be scheduled.')}
          </p>
        )}
      </div>
    </>
  );
};
