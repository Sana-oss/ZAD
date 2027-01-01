import { useEffect, useRef } from 'react';
import { App } from '@capacitor/app';
import type { PluginListenerHandle } from '@capacitor/core';
import { useApp } from '../context/AppContext';
import { DEFAULT_LOCATION, dateKeyInTimeZone, getPrayerTimes } from '../services/prayerTimesService';
import { isFinished } from '../services/khatma';
import { useOpenPortion } from './useOpenPortion';
import { REMINDER_CATEGORIES } from '../services/reminders';
import {
  adhanChannelIds,
  cancelNotifications,
  isNativePlatform,
  onReminderTap,
  SCHEDULE_DAYS,
  syncNotifications,
} from '../services/nativeNotificationService';

/**
 * Native (Capacitor) counterpart to useAdhanScheduler.
 * On mobile it becomes the single source of truth for scheduled notifications:
 * the adhan and the reminders (the JS-timer scheduler is skipped there). On web it no-ops,
 * leaving the existing web/PWA behavior untouched.
 */
export const useNativePrayerNotifications = (): void => {
  const { settings, activeTab, setActiveTab, setOpenHadithId, setActiveCategory } = useApp();

  const location = settings.prayerLocation ?? DEFAULT_LOCATION;
  const method = settings.prayerMethod;
  const prayers = settings.prayerNotifications;
  const { fridayReminder: friday, ramadanReminders: ramadan, ramadanShift: shift, adhkarReminders: adhkar } = settings;
  const { eidReminders: eid, eidShift } = settings;
  // As one string, so that finishing other adhkar schedules nothing anew.
  const doneToday = REMINDER_CATEGORIES.filter((c) => settings.adhkarCompletedToday[c]).join();
  const khatmaTime =
    settings.khatma && !isFinished(settings.khatma) && settings.khatmaReminder.on ? settings.khatmaReminder.time : null;
  const khatmaDoneDay = settings.khatma?.done?.day;
  const enabled = isNativePlatform() && (khatmaTime !== null || prayers || friday || ramadan || eid || REMINDER_CATEGORIES.some((c) => adhkar[c].on));
  const prefs = settings.prayerNotificationPrefs;
  const { adhanSettings } = settings;
  // As one string: the volume is for the page only and schedules nothing anew.
  const adhanChannels = Object.values(adhanChannelIds(adhanSettings)).join();

  useEffect(() => {
    const run = async (): Promise<void> => {
      if (!enabled) {
        await cancelNotifications();
        return;
      }
      try {
        // Each day for its own date: today's times would drift by a minute or so a day.
        const today = getPrayerTimes(location, method);
        const days = Array.from({ length: SCHEDULE_DAYS }, (_, i) =>
          i === 0 ? today : getPrayerTimes(location, method, dateKeyInTimeZone(i, today.timezone)),
        );
        const done = {
          day: settings.adhkarDay ?? '',
          categories: REMINDER_CATEGORIES.filter((c) => doneToday.split(',').includes(c)),
        };
        const khatma = khatmaTime ? { time: khatmaTime, doneDay: khatmaDoneDay } : null;
        await syncNotifications({ days, prayers, prefs, adhan: adhanSettings, reminders: { friday, ramadan, shift, eid, eidShift, adhkar, done, khatma } });
      } catch (err) {
        console.error('Could not schedule the notifications:', err);
      }
    };

    void run();

    // Refresh the schedule whenever the app returns to the foreground so the
    // next-day prayers are re-scheduled after the device has been asleep.
    let resumeHandle: PluginListenerHandle | undefined;
    if (enabled) {
      void App.addListener('appStateChange', ({ isActive }) => {
        if (isActive) void run();
      }).then((handle) => {
        resumeHandle = handle;
      });
    }

    return () => {
      void resumeHandle?.remove();
    };
  }, [location, method, enabled, prayers, prefs, adhanChannels, friday, ramadan, shift, eid, eidShift, adhkar, doneToday, settings.adhkarDay, khatmaTime, khatmaDoneDay]);

  const open = useOpenPortion();
  const openPortion = useRef(open);
  openPortion.current = open;

  // Tapping a reminder opens what it is about.
  useEffect(() => {
    if (!isNativePlatform()) return;
    const handle = onReminderTap(({ hadithId, category, khatma, eid: takbeer }) => {
      if (khatma) return openPortion.current();
      if (takbeer) {
        setActiveTab('prayer');
        // Once the page is there.
        setTimeout(() => document.getElementById('eid-takbeer-card')?.scrollIntoView({ block: 'center' }), 400);
        return;
      }
      if (category) setActiveCategory(category);
      else if (hadithId) setOpenHadithId(hadithId);
      setActiveTab(category ? 'adhkar' : 'hadith');
    });
    return () => {
      void handle.then((h) => h.remove());
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (activeTab !== 'hadith') setOpenHadithId(null);
  }, [activeTab]); // eslint-disable-line react-hooks/exhaustive-deps
};
