import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Clock, MapPin, Compass, Bell, BellOff, RotateCcw } from 'lucide-react';
import {
  PrayerTimesService,
  DEFAULT_METHOD,
  DEFAULT_LOCATION,
  DEFAULT_NOTIF_PREFS,
  PRAYER_METHODS,
  convertTo12Hour,
  getNextPrayer,
  timeToMs,
  prayerInstantMs,
  LocationCoords,
  LocationError,
  PrayerTimesData,
} from '../services/prayerTimesService';
import { QiblaCompass } from './QiblaCompass';
import { AdhanSettingsCard } from './AdhanSettingsCard';
import { PrayerMethodKey } from '../types';
import { Capacitor } from '@capacitor/core';

const service = new PrayerTimesService();

const ARABIC_WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const ARABIC_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

/** Geolocation state machine: distinguishes loading / success / permission-denied / error. */
type LocationStatus = 'idle' | 'loading' | 'success' | 'permission-denied' | 'error';

interface PrayerCardState {
  coords: LocationCoords | null;
  cityName: string;
  locationStatus: LocationStatus;
  locationErrorMessage: string | null;
  prayerTimes: PrayerTimesData | null;
  loading: boolean;
  error: string | null;
  reloadKey: number;
}

const LOCATION_STATUS_MESSAGE: Record<LocationStatus, string | null> = {
  idle: null,
  loading: 'جارٍ تحديد موقعك...',
  success: null,
  'permission-denied': Capacitor.isNativePlatform()
    ? 'تعذر الوصول إلى موقعك بسبب رفض الإذن. مكّن الموقع من إعدادات أندرويد: الإعدادات ← التطبيقات ← ZAD ← الأذونات ← الموقع.'
    : 'تعذر الوصول إلى موقعك بسبب رفض الإذن. يمكنك تحديث الإذن من إعدادات المتصفح.',
  error: 'تعذر تحديد موقعك. تحقق من تشغيل خدمة الموقع (GPS) ثم أعد المحاولة.',
};

/** Human-readable (Arabic) explanation for each concrete location failure. */
const LOCATION_FAILURE_MESSAGE: Record<string, string> = {
  'services-disabled': 'خدمة الموقع (GPS) مغلقة على هاتفك. فعّلها من الإعدادات أو من شريط الإشعارات ثم أعد المحاولة.',
  timeout: 'انتهت مهلة تحديد الموقع. اخرج إلى مكان مفتوح أو فعّل الدقة العالية للموقع ثم أعد المحاولة.',
  unavailable: 'تعذر الحصول على إحداثيات الموقع من الهاتف. تأكد من تشغيل الموقع وأذن «الموقع الدقيق» للتطبيق ثم أعد المحاولة.',
};

export const PrayerTimesCard: React.FC = () => {
  const { settings, updateSettings } = useApp();

  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [state, setState] = useState<PrayerCardState>({
    coords: null,
    cityName: settings.prayerLocation?.cityName || '',
    locationStatus: 'idle',
    locationErrorMessage: null,
    prayerTimes: null,
    loading: true,
    error: null,
    reloadKey: 0,
  });

  const method = settings.prayerMethod ?? DEFAULT_METHOD;
  const notifPrefs = settings.prayerNotificationPrefs ?? DEFAULT_NOTIF_PREFS;

  // Sync current time every second — cleaned up on unmount to prevent leaks.
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Resolve coordinates: saved location -> default location. No silent geolocation:
  // the user explicitly grants location via the "use my location" button (required for mobile permission prompts).
  useEffect(() => {
    if (settings.prayerLocation?.latitude && settings.prayerLocation?.longitude) {
      setState((prev) => ({
        ...prev,
        coords: {
          latitude: settings.prayerLocation!.latitude,
          longitude: settings.prayerLocation!.longitude,
        } as LocationCoords,
        cityName: settings.prayerLocation?.cityName || prev.cityName,
        locationStatus: 'success',
        loading: false,
      }));
      return;
    }

    // No saved location -> start from the default city so times appear immediately.
    setState((prev) => ({
      ...prev,
      coords: DEFAULT_LOCATION,
      cityName: DEFAULT_LOCATION.cityName || prev.cityName,
      locationStatus: 'idle',
      loading: false,
    }));
  }, [settings.prayerLocation]);

  // Explicit, user-gesture geolocation request.
  const useMyLocation = useCallback(async () => {
    setState((prev) => ({ ...prev, locationStatus: 'loading', locationErrorMessage: null, loading: true }));
    try {
      const geo = await service.getLocation();
      // Update coordinates before the optional reverse-geocoding request. This
      // prevents a slow/blocked place-name API from leaving the location action
      // stuck in the loading state.
      setState((prev) => ({
        ...prev,
        coords: { latitude: geo.latitude, longitude: geo.longitude },
        cityName: prev.cityName || 'موقعك الحالي',
        locationStatus: 'success',
        loading: false,
        reloadKey: prev.reloadKey + 1,
      }));
      updateSettings({
        prayerLocation: {
          latitude: geo.latitude,
          longitude: geo.longitude,
        },
      });

      const city = await service.reverseGeocode(geo.latitude, geo.longitude);
      if (city) {
        setState((prev) => ({ ...prev, cityName: city }));
        updateSettings({
          prayerLocation: {
            latitude: geo.latitude,
            longitude: geo.longitude,
            cityName: city,
          },
        });
      }
    } catch (err) {
      const isPermDenied = LocationError.isPermissionDenied(err);
      const failure = err instanceof LocationError ? err : LocationError.fromNative(err);
      const detail = !isPermDenied
        ? `${LOCATION_FAILURE_MESSAGE[failure.reason] ?? ''} (${failure.message})`.trim()
        : null;
      setState((prev) => ({
        ...prev,
        // Never overwrite a saved/previous location with the default city on failure:
        // keep the previous coordinates and just surface the reason.
        locationStatus: isPermDenied ? 'permission-denied' : 'error',
        locationErrorMessage: detail,
        loading: false,
      }));
    }
  }, [updateSettings]);

  // Fetch prayer times.
  useEffect(() => {
    const coords = state.coords;
    if (!coords) return;
    let cancelled = false;

    const fetchTimes = async () => {
      setState((prev) => ({ ...prev, loading: true, error: null }));
      try {
        const result = await service.getPrayerTimes(coords.latitude, coords.longitude, method);
        if (cancelled) return;
        setState((prev) => ({ ...prev, prayerTimes: result, loading: false }));
      } catch {
        if (!cancelled) {
          setState((prev) => ({
            ...prev,
            loading: false,
            error: 'تعذر تحميل مواقيت الصلاة. تأكد من اتصالك بالإنترنت ثم أعد المحاولة.',
          }));
        }
      }
    };

    fetchTimes();
    return () => {
      cancelled = true;
    };
  }, [state.coords, method, state.reloadKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleNotification = useCallback(
    (prayerId: string, e: React.MouseEvent) => {
      e.stopPropagation();
      const current = settings.prayerNotificationPrefs ?? DEFAULT_NOTIF_PREFS;
      updateSettings({
        prayerNotificationPrefs: {
          ...current,
          [prayerId]: !current[prayerId as keyof typeof DEFAULT_NOTIF_PREFS],
        },
      });
    },
    [settings.prayerNotificationPrefs, updateSettings],
  );

  const changeMethod = useCallback((key: string) => {
    updateSettings({ prayerMethod: key as PrayerMethodKey });
  }, [updateSettings]);

  const retry = useCallback(() => {
    setState((prev) => ({ ...prev, reloadKey: prev.reloadKey + 1 }));
  }, []);

  // Memoized derivations to avoid recomputation on every one-second tick.
  const nowMs = useMemo(
    () => currentTime.getHours() * 3600000 + currentTime.getMinutes() * 60000 + currentTime.getSeconds() * 1000,
    [currentTime],
  );

  const nextPrayer = useMemo(
    () =>
      state.prayerTimes
        ? getNextPrayer(
            state.prayerTimes.prayers,
            currentTime,
            state.prayerTimes.timezone,
            state.prayerTimes.dateKey,
          )
        : null,
    [state.prayerTimes, currentTime],
  );

  /** The most recent prayer that has already passed today — the "current" prayer. */
  const currentPrayer = useMemo(() => {
    const prayers = state.prayerTimes?.prayers;
    if (!prayers?.length) return null;
    const timezone = state.prayerTimes!.timezone;
    const dateKey = state.prayerTimes!.dateKey;
    const nowInstant = currentTime.getTime();
    const passed = prayers.filter(
      (p) => p.time && prayerInstantMs(dateKey, p.time, timezone) <= nowInstant,
    );
    return passed.length > 0 ? passed[passed.length - 1] : null;
  }, [state.prayerTimes, currentTime]);

  const formattedIslamicDate = useMemo(() => {
    if (state.prayerTimes) return `بتاريخ ${state.prayerTimes.dateHijri} — ${state.prayerTimes.dateGregorian}`;

    const weekday = ARABIC_WEEKDAYS[currentTime.getDay()];
    const day = currentTime.getDate();
    const monthAr = ARABIC_MONTHS[currentTime.getMonth()];
    const year = currentTime.getFullYear();
    return `${weekday} ${day} ${monthAr} ${year}`;
  }, [state.prayerTimes, currentTime]);

  const formattedCurrentClock = useMemo(() => {
    const clock = convertTo12Hour(`${currentTime.getHours()}:${currentTime.getMinutes()}`);
    return `${clock.time}:${String(currentTime.getSeconds()).padStart(2, '0')} ${clock.suffix === 'PM' ? 'م' : 'ص'}`;
  }, [currentTime]);

  const locationStatusMessage =
    (state.locationStatus === 'error' ? state.locationErrorMessage : null) ??
    LOCATION_STATUS_MESSAGE[state.locationStatus];

  return (
    <div id="prayer-qibla-section" className="flex flex-col gap-6 w-full max-w-xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-primary/15 flex items-center justify-center">
            <Clock className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-text-primary">مواقيت الصلاة</h3>
            <p className="text-sm text-text-secondary pt-1">{formattedIslamicDate}</p>
          </div>
        </div>
        <button
          id="btn-open-compass"
          onClick={() => document.getElementById('qibla-calculation-panel')?.scrollIntoView({ behavior: 'smooth' })}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-surface-muted border border-border-custom text-sm font-medium text-text-primary transition-colors hover:bg-primary-hover/70"
        >
          <Compass className="w-4 h-4 text-primary" />
          البوصلة
        </button>
      </div>

      {/* Location + clock */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-text-secondary">
          <MapPin className="w-4 h-4 text-primary" />
          <span id="prayer-location">{state.cityName || 'موقعك الحالي'}</span>
        </div>
        <div className="font-mono text-2xl font-bold text-text-primary tabular-nums" dir="ltr">
          {formattedCurrentClock}
        </div>
      </div>

      {/* Geolocation status (loading / permission-denied / error fallback) */}
      {locationStatusMessage && (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-2xl border px-4 py-3 text-sm ${
            state.locationStatus === 'loading'
              ? 'border-border-custom bg-surface-muted text-text-secondary'
              : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400'
          }`}
        >
          <span className="flex items-center gap-2">
            <MapPin className="w-4 h-4 shrink-0" />
            {locationStatusMessage}
          </span>
        </div>
      )}

      {/* Manual location grant — mobile requires a user gesture for the permission prompt */}
      <button
        id="btn-use-my-location"
        onClick={useMyLocation}
        disabled={state.locationStatus === 'loading'}
        className="flex items-center justify-center gap-2 w-full rounded-xl bg-primary/15 border border-primary/30 px-4 py-3 text-sm font-semibold text-primary hover:bg-primary/25 transition-colors disabled:opacity-60"
      >
        <MapPin className="w-4 h-4" />
        {state.locationStatus === 'loading'
          ? 'جارٍ تحديد الموقع...'
          : state.locationStatus === 'success'
            ? 'تحديث موقعي الحالي'
            : 'تحديد موقعي الحالي'}
      </button>

      {/* Countdown banner */}
      {nextPrayer && state.prayerTimes && (
        <div
          id="prayer-countdown-banner"
          role="region"
          aria-labelledby="prayer-countdown-title"
          className="rounded-2xl bg-surface-muted border border-border-custom p-4 flex items-center justify-between gap-4"
        >
          <div>
            <p id="prayer-countdown-title" className="text-sm text-text-secondary">
              {nextPrayer.isNextDay ? 'غداً' : 'الصلاة القادمة'}
            </p>
            <h4 className="text-xl font-bold text-text-primary mt-1">أذان {nextPrayer.prayer.nameAr}</h4>
          </div>
          <div
            id="countdown-timer"
            role="timer"
            aria-live="polite"
            aria-atomic="true"
            aria-label={`الوقت المتبقي لأذان ${nextPrayer.prayer.nameAr}`}
            className="font-mono text-3xl font-bold text-primary tabular-nums"
            dir="ltr"
          >
            {nextPrayer.countdown}
          </div>
        </div>
      )}

      {/* Prayer times panel */}
      <div
        id="prayer-times-panel"
        role="region"
        aria-label="أوقات الأذان"
        className="rounded-2xl bg-surface shadow-sm border border-border-custom overflow-hidden"
      >
        {/* Header row */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-border-custom">
          <span className="font-semibold text-text-primary">أوقات الأذان</span>
          <span className="text-xs px-2 py-1 rounded-full bg-accent-gold/15 text-accent-gold font-semibold">
            {state.prayerTimes?.methodName || 'حسب الطريقة المحددة'}
          </span>
        </div>

        {state.loading && (
          <div id="prayer-items-list" className="divide-y divide-border-custom/60" aria-busy="true">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center gap-4 px-4 py-4 animate-pulse">
                <div className="w-3 h-3 rounded-full bg-surface-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-24 rounded bg-surface-muted" />
                  <div className="h-3 w-32 rounded bg-surface-muted" />
                </div>
                <div className="h-4 w-16 rounded bg-surface-muted" />
              </div>
            ))}
          </div>
        )}

        {state.error && !state.loading && (
          <div className="px-4 py-10 flex flex-col items-center gap-4 text-center" role="alert">
            <p className="text-sm text-text-secondary">{state.error}</p>
            <button
              id="btn-retry-prayer-times"
              onClick={retry}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              إعادة المحاولة
            </button>
          </div>
        )}

        {!state.loading && !state.error && state.prayerTimes && (
          <div id="prayer-items-list" className="divide-y divide-border-custom/60">
            {state.prayerTimes.prayers.map((prayer) => {
              const clock = convertTo12Hour(prayer.time);
              const isNext = nextPrayer?.prayer.id === prayer.id;
              const isCurrent = currentPrayer?.id === prayer.id;
              const enabled = notifPrefs[prayer.id] ?? true;
              return (
                <div
                  key={prayer.id}
                  id={`prayer-row-${prayer.id}`}
                  aria-current={isNext ? 'true' : undefined}
                  className={`flex items-center gap-4 px-4 py-4 transition-colors ${
                    isNext ? 'bg-primary text-white shadow-md' : 'hover:bg-surface-muted/60'
                  }`}
                >
                  <div
                    className={`w-2.5 h-2.5 rounded-full ${
                      isNext ? 'bg-white' : nowMs < timeToMs(prayer.time) ? 'bg-primary' : 'bg-text-secondary/40'
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <p className={`font-semibold ${isNext ? 'text-white' : 'text-text-primary'}`}>
                      {prayer.nameAr}
                      {(isNext || isCurrent) && (
                        <span className="sr-only"> — {isNext ? 'الصلاة القادمة' : 'الصلاة الحالية'}</span>
                      )}
                    </p>
                    <p className={`text-xs ${isNext ? 'text-white/80' : 'text-text-secondary'} mt-0.5`} dir="ltr">
                      {prayer.nameEn}
                    </p>
                  </div>
                  <span
                    className={`font-mono text-lg font-bold tabular-nums ${isNext ? 'text-white' : 'text-text-primary'}`}
                    dir="ltr"
                  >
                    {clock.time} {clock.suffix === 'PM' ? 'م' : 'ص'}
                  </span>
                  <button
                    id={`btn-toggle-notif-${prayer.id}`}
                    onClick={(e) => toggleNotification(prayer.id, e)}
                    aria-label={`${enabled ? 'إيقاف' : 'تفعيل'} تذكير أذان ${prayer.nameAr}`}
                    aria-pressed={enabled}
                    className={`p-2 rounded-lg transition-colors ${
                      isNext
                        ? 'hover:bg-white/20 text-white'
                        : enabled
                          ? 'hover:bg-primary/10 text-primary'
                          : 'hover:bg-surface-muted text-text-secondary/50'
                    }`}
                  >
                    {enabled ? <Bell className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Calculation method row */}
        <div className="flex flex-wrap items-center gap-4 px-4 py-4 border-t border-border-custom bg-surface-muted/40">
          <label className="flex items-center gap-2 text-sm text-text-secondary">
            طريقة الحساب
            <select
              id="method-select"
              value={method}
              onChange={(e) => changeMethod(e.target.value)}
              className="rounded-lg border border-border-custom bg-surface px-2 py-1.5 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              {PRAYER_METHODS.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.nameAr}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Qibla compass */}
      {state.coords && <QiblaCompass location={state.coords} />}

      {/* Adhan sound settings */}
      <AdhanSettingsCard />
    </div>
  );
};
