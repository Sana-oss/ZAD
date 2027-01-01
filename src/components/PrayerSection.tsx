import React from 'react';
import { Bell, BellOff, LocateFixed } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useDeviceLocation } from '../hooks/useDeviceLocation';
import { useNextPrayer } from '../hooks/useNextPrayer';
import {
  DEFAULT_LOCATION,
  DEFAULT_METHOD,
  DEFAULT_NOTIF_PREFS,
  PRAYER_METHODS,
  convertTo12Hour,
} from '../services/prayerTimesService';
import { PrayerMethodKey, PrayerTime } from '../types';
import { AdhanSettingsCard } from './AdhanSettingsCard';
import { NextPrayerHero } from './NextPrayerHero';
import { QiblaCompass } from './QiblaCompass';

export const PrayerSection: React.FC = () => {
  const { settings, updateSettings } = useApp();
  const nextPrayer = useNextPrayer();
  const { locate, locating, error } = useDeviceLocation();
  const isAr = settings.language === 'ar';
  const { data, moment } = nextPrayer;
  const reminders = settings.prayerNotificationPrefs ?? DEFAULT_NOTIF_PREFS;

  const toggleReminder = (id: PrayerTime['id']) =>
    updateSettings({ prayerNotificationPrefs: { ...reminders, [id]: !reminders[id] } });

  return (
    <div id="prayer-page" dir={isAr ? 'rtl' : 'ltr'}>
      <NextPrayerHero {...nextPrayer} compact />

      <div className="mx-auto -mt-8 grid max-w-5xl items-start gap-3.5 px-4 sm:gap-5 sm:px-6 lg:grid-cols-2">
        <div className="relative flex flex-col gap-3.5 sm:gap-5">
          <section
            className="overflow-hidden rounded-3xl border border-border-custom bg-surface"
            aria-label={isAr ? 'أوقات الصلاة' : 'Prayer times'}
            id="prayer-times-panel"
          >
            {data && moment ? (
              <ul className="divide-y divide-border-custom/60" id="prayer-items-list">
                {data.prayers.map((prayer) => {
                  const { time, suffix } = convertTo12Hour(prayer.time);
                  const isNext = prayer.id === moment.next.id;
                  const on = reminders[prayer.id] ?? true;
                  const name = isAr ? prayer.nameAr : prayer.nameEn;
                  return (
                    <li
                      key={prayer.id}
                      id={`prayer-row-${prayer.id}`}
                      aria-current={isNext ? 'true' : undefined}
                      className={`source-text flex items-center gap-3 py-2 pe-3 ps-5 ${
                        isNext ? 'bg-surface-muted font-bold text-primary dark:text-white' : 'text-text-primary'
                      }`}
                    >
                      <span className="flex-1">
                        {name}
                        {isNext && (
                          <span className="ms-2 text-xs font-medium text-accent-gold">{isAr ? 'القادمة' : 'Next'}</span>
                        )}
                      </span>
                      <span className="tabular-nums">
                        <span className="text-lg font-bold">{time.replace(/^0/, '')}</span>{' '}
                        <span className="text-xs text-text-secondary">
                          {suffix === 'PM' ? (isAr ? 'م' : 'PM') : isAr ? 'ص' : 'AM'}
                        </span>
                      </span>
                      <button
                        id={`btn-toggle-notif-${prayer.id}`}
                        onClick={() => toggleReminder(prayer.id)}
                        aria-label={isAr ? `تنبيه ${name}` : `${name} reminder`}
                        aria-pressed={on}
                        className={`rounded-full p-2.5 transition-colors hover:bg-primary/10 ${
                          on ? 'text-primary' : 'text-text-secondary/60'
                        }`}
                      >
                        {on ? <Bell className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="h-24" aria-hidden="true" />
            )}

            <div className="flex flex-col gap-3 border-t border-border-custom p-4">
              <label className="source-text flex flex-col gap-1 text-xs text-text-secondary">
                {isAr ? 'طريقة الحساب' : 'Calculation method'}
                <select
                  id="method-select"
                  value={settings.prayerMethod ?? DEFAULT_METHOD}
                  onChange={(e) => updateSettings({ prayerMethod: e.target.value as PrayerMethodKey })}
                  className="w-full rounded-xl border border-border-custom bg-surface px-3 py-2.5 text-sm text-text-primary"
                >
                  {PRAYER_METHODS.map((m) => (
                    <option key={m.key} value={m.key}>
                      {isAr ? m.nameAr : m.nameEn}
                    </option>
                  ))}
                </select>
              </label>
              <button
                id="btn-use-my-location"
                onClick={locate}
                disabled={locating}
                className={`source-text flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors active-press disabled:opacity-60 ${
                  settings.prayerLocation
                    ? 'bg-surface-muted text-primary hover:bg-primary/10 dark:text-text-primary'
                    : 'bg-primary text-white hover:bg-primary-hover'
                }`}
              >
                <LocateFixed className={`h-4 w-4 ${locating ? 'animate-pulse' : ''}`} />
                {locating
                  ? isAr ? 'جارٍ تحديد الموقع…' : 'Finding your location…'
                  : settings.prayerLocation
                    ? isAr ? 'تحديث موقعي' : 'Update my location'
                    : isAr ? 'تحديد موقعي' : 'Use my location'}
              </button>
              {error && (
                <p className="source-text rounded-xl bg-accent-gold/10 px-4 py-3 text-sm text-text-primary" role="alert">
                  {error}
                </p>
              )}
            </div>
          </section>
          <QiblaCompass location={settings.prayerLocation ?? DEFAULT_LOCATION} />
        </div>
        <AdhanSettingsCard />
      </div>
    </div>
  );
};
