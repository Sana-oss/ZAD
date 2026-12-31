import { useEffect } from 'react';
import { App } from '@capacitor/app';
import type { PluginListenerHandle } from '@capacitor/core';
import { useApp } from '../context/AppContext';
import {
  PrayerTimesService,
  DEFAULT_METHOD,
  DEFAULT_LOCATION,
  dateKeyInTimeZone,
} from '../services/prayerTimesService';
import {
  cancelNotifications,
  isNativePlatform,
  onReminderTap,
  SCHEDULE_DAYS,
  syncNotifications,
} from '../services/nativeNotificationService';

const service = new PrayerTimesService();

/**
 * Native (Capacitor) counterpart to useAdhanScheduler.
 * On mobile it becomes the single source of truth for scheduled notifications:
 * the adhan and the Friday and Ramadan reminders (the JS-timer scheduler is skipped there). On web it no-ops,
 * leaving the existing web/PWA behavior untouched.
 */
export const useNativePrayerNotifications = (): void => {
  const { settings, activeTab, setActiveTab, setOpenHadithId } = useApp();

  const lat = settings.prayerLocation?.latitude ?? DEFAULT_LOCATION.latitude;
  const lon = settings.prayerLocation?.longitude ?? DEFAULT_LOCATION.longitude;
  const method = settings.prayerMethod ?? DEFAULT_METHOD;
  const prayers = settings.prayerNotifications;
  const { fridayReminder: friday, ramadanReminders: ramadan, ramadanShift: shift } = settings;
  const enabled = isNativePlatform() && (prayers || friday || ramadan);
  const prefs = settings.prayerNotificationPrefs;

  useEffect(() => {
    let cancelled = false;

    const run = async (): Promise<void> => {
      if (!enabled) {
        await cancelNotifications();
        return;
      }
      try {
        const today = await service.getPrayerTimes(lat, lon, method);
        if (cancelled) return;
        // Each later day is fetched for its own date: reusing today's times
        // would drift by a minute or so every day. A failed day is skipped so
        // one bad response does not discard the other days.
        const days = [today];
        for (let i = 1; i < SCHEDULE_DAYS; i++) {
          try {
            days.push(
              await service.getPrayerTimes(lat, lon, method, dateKeyInTimeZone(i, today.timezone)),
            );
          } catch {
            break;
          }
          if (cancelled) return;
        }
        if (cancelled) return;
        await syncNotifications({ days, prayers, prefs, reminders: { friday, ramadan, shift } });
      } catch {
        // Fetch failure: the PrayerTimesCard surfaces it; keep any prior
        // schedule intact rather than wiping pending notifications.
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
      cancelled = true;
      void resumeHandle?.remove();
    };
  }, [lat, lon, method, enabled, prayers, prefs, friday, ramadan, shift]);

  // Tapping a reminder opens its hadith.
  useEffect(() => {
    if (!isNativePlatform()) return;
    const handle = onReminderTap((id) => {
      setOpenHadithId(id);
      setActiveTab('hadith');
    });
    return () => {
      void handle.then((h) => h.remove());
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (activeTab !== 'hadith') setOpenHadithId(null);
  }, [activeTab]); // eslint-disable-line react-hooks/exhaustive-deps
};
