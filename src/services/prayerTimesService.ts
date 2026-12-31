import { PrayerTime, PrayerMethodKey } from '../types';
import { Capacitor } from '@capacitor/core';

export interface LocationCoords {
  latitude: number;
  longitude: number;
  cityName?: string;
}

export interface PrayerTimesData {
  prayers: PrayerTime[];
  dateHijri: string;
  dateGregorian: string;
  methodName: string;
  qiblaDegrees: number;
  timestamp: number;
  /** IANA timezone of the prayer location, e.g. 'Africa/Tripoli'. */
  timezone: string;
  /** 'DD-MM-YYYY' the timetable was requested for, in the location's timezone. */
  dateKey: string;
}

export interface NextPrayerInfo {
  prayer: PrayerTime;
  countdown: string;
  isNextDay: boolean;
}

export interface PrayerMethod {
  /** Stable key persisted in user settings. */
  key: PrayerMethodKey;
  /** Aladhan v1 numeric calculation-method id. */
  aladhanId: number;
  nameAr: string;
  nameEn: string;
  /**
   * Minutes added to the base calculation, published by the local authority.
   * Libya Awqaf & Dar al-Ifta uses the Egyptian twilight angles (19.5°/17.5°)
   * plus these safety minutes: Fajr +4.5, Sunrise −1, Dhuhr +3, Maghrib +3.5,
   * Isha +4.
   */
  safetyMinutes?: Partial<Record<PrayerTime['id'], number>>;
}

/**
 * Calculation methods offered in the UI.
 *
 * `aladhanId` values are verified against the API's own `meta.method.name`:
 * 1=Karachi, 2=ISNA, 3=MWL, 4=Umm Al-Qura, 5=Egyptian, 8=Gulf Region,
 * 12=Union Organization Islamic de France (UOIF).
 */
export const PRAYER_METHODS: PrayerMethod[] = [
  {
    key: 'libya',
    aladhanId: 5,
    nameAr: 'ليبيا (طرابلس)',
    nameEn: 'Libya (Tripoli)',
    safetyMinutes: { fajr: 4.5, sunrise: -1, dhuhr: 3, maghrib: 3.5, isha: 4 },
  },
  { key: 'makkah', aladhanId: 4, nameAr: 'أم القرى، مكة المكرمة', nameEn: 'Umm Al-Qura, Makkah' },
  { key: 'egypt', aladhanId: 5, nameAr: 'الهيئة المصرية العامة للمساحة', nameEn: 'Egyptian General Authority of Survey' },
  { key: 'gulf', aladhanId: 8, nameAr: 'منطقة الخليج', nameEn: 'Gulf Region' },
  { key: 'mwl', aladhanId: 3, nameAr: 'رابطة العالم الإسلامي', nameEn: 'Muslim World League' },
  { key: 'uoif', aladhanId: 12, nameAr: 'الاتحاد الإسلامي لفرنسا (UOIF)', nameEn: 'Union of Islamic Organizations of France' },
  { key: 'isna', aladhanId: 2, nameAr: 'الجمعية الإسلامية لأمريكا الشمالية (ISNA)', nameEn: 'Islamic Society of North America (ISNA)' },
  { key: 'karachi', aladhanId: 1, nameAr: 'جامعة كراتشي', nameEn: 'University of Karachi' },
];

export const DEFAULT_METHOD: PrayerMethodKey = 'libya';

/**
 * Legacy settings stored the raw Aladhan numeric method id, and the id-to-label
 * table was wrong for three entries — so a stored id can mean a different
 * method than the label the user picked. This maps each legacy id to the
 * method the user actually intended.
 *
 * 2 was the shipped default (ISNA, a North America convention) and is migrated
 * to the new default so existing installs match the local timetable.
 */
const LEGACY_METHOD_BY_ID: Record<number, PrayerMethodKey> = {
  1: 'karachi',
  2: DEFAULT_METHOD,
  3: 'mwl',
  4: 'uoif',
  5: 'makkah',
  8: 'egypt',
};

/** Normalizes a persisted `prayerMethod` value to a current method key. */
export const migrateStoredMethod = (stored: unknown): PrayerMethodKey | undefined => {
  if (typeof stored === 'string') return stored as PrayerMethodKey;
  if (typeof stored === 'number') return LEGACY_METHOD_BY_ID[stored];
  return undefined;
};

export const findPrayerMethod = (key: PrayerMethodKey): PrayerMethod =>
  PRAYER_METHODS.find((m) => m.key === key) ??
  PRAYER_METHODS.find((m) => m.key === DEFAULT_METHOD)!;

/**
 * Adds a signed number of minutes to an "HH:MM" wall-clock time.
 * Fractional minutes are allowed (Libya's Fajr safety margin is +4.5 min) and
 * the result is rounded to the nearest minute, wrapping past midnight.
 */
export const applyMinuteOffset = (time: string, minutes: number): string => {
  const [h, m] = time.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return time;
  const total = Math.round(h * 60 + m + minutes);
  const wrapped = ((total % 1440) + 1440) % 1440;
  return `${String(Math.floor(wrapped / 60)).padStart(2, '0')}:${String(wrapped % 60).padStart(2, '0')}`;
};

export const DEFAULT_LOCATION: LocationCoords = {
  latitude: 24.7136,
  longitude: 46.6753,
  cityName: 'الرياض',
};

export const DEFAULT_NOTIF_PREFS: Record<PrayerTime['id'], boolean> = {
  fajr: true,
  sunrise: false,
  dhuhr: true,
  asr: true,
  maghrib: true,
  isha: true,
};

export const formatDateKey = (date: Date): string => {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${dd}-${mm}-${yyyy}`;
};

const pad2 = (n: number): string => String(n).padStart(2, '0');

/** Calendar parts (year/month/day) of an instant as seen in `timeZone`. */
const zonedParts = (date: Date, timeZone: string): { year: number; month: number; day: number } => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  return { year: Number(map.year), month: Number(map.month), day: Number(map.day) };
};

/**
 * 'DD-MM-YYYY' for `offsetDays` from today, as seen in `timeZone`.
 *
 * Prayer times belong to the location's calendar day, which is not always the
 * device's day (a device left on UTC, or a traveller).
 */
export const dateKeyInTimeZone = (offsetDays: number, timeZone: string): string => {
  const now = zonedParts(new Date(), timeZone);
  const shifted = new Date(Date.UTC(now.year, now.month - 1, now.day + offsetDays));
  return `${pad2(shifted.getUTCDate())}-${pad2(shifted.getUTCMonth() + 1)}-${shifted.getUTCFullYear()}`;
};

/** Offset of `timeZone` from UTC (in ms) at the given instant. */
const zoneOffsetMs = (date: Date, timeZone: string): number => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  const asUTC = Date.UTC(
    Number(map.year),
    Number(map.month) - 1,
    Number(map.day),
    Number(map.hour) % 24,
    Number(map.minute),
    Number(map.second),
  );
  return asUTC - date.getTime();
};

/**
 * Converts a wall-clock time in a timezone to the absolute instant it refers to.
 *
 * `dateKey` is 'DD-MM-YYYY' in `timeZone` and `timeStr` is 'HH:MM'. Without
 * this, a wall clock that belongs to the prayer location would be read as a
 * device-local time, shifting notifications by the timezone difference.
 */
export const zonedWallClockToDate = (dateKey: string, timeStr: string, timeZone: string): Date => {
  const [day, month, year] = dateKey.split('-').map(Number);
  const [hour, minute] = timeStr.split(':').map(Number);
  if (
    !Number.isFinite(day) || !Number.isFinite(month) || !Number.isFinite(year) ||
    !Number.isFinite(hour) || !Number.isFinite(minute)
  ) {
    return new Date(NaN);
  }
  const naiveUtc = Date.UTC(year, month - 1, day, hour, minute);
  const offset = zoneOffsetMs(new Date(naiveUtc), timeZone);
  let instant = naiveUtc - offset;
  // Re-check at the candidate instant so DST boundaries resolve correctly.
  const refined = zoneOffsetMs(new Date(instant), timeZone);
  if (refined !== offset) instant = naiveUtc - refined;
  return new Date(instant);
};

/** Epoch milliseconds at which a prayer's wall-clock time occurs. */
export const prayerInstantMs = (dateKey: string, time: string, timezone: string): number =>
  zonedWallClockToDate(dateKey, time, timezone).getTime();

class PrayerTimesCache {
  private prefix = 'prayer_times_cache_v1_';
  private ttl = 86400000;

  get(key: string): PrayerTimesData | null {
    try {
      const raw = localStorage.getItem(this.prefix + key);
      if (!raw) return null;
      const entry = JSON.parse(raw) as { data: PrayerTimesData; cachedAt: number };
      if (Date.now() - entry.cachedAt > this.ttl) {
        localStorage.removeItem(this.prefix + key);
        return null;
      }
      return entry.data;
    } catch {
      return null;
    }
  }

  set(key: string, data: PrayerTimesData): void {
    try {
      localStorage.setItem(this.prefix + key, JSON.stringify({ data, cachedAt: Date.now() }));
    } catch {
      // storage full / unavailable: fail silently, next fetch will retry
    }
  }
}

export class AladhanPrayerTimesProvider {
  private baseUrl = 'https://api.aladhan.com/v1';
  private cache = new PrayerTimesCache();

  async getPrayerTimes(
    latitude: number,
    longitude: number,
    methodKey: PrayerMethodKey = DEFAULT_METHOD,
    dateKey?: string,
  ): Promise<PrayerTimesData> {
    const method = findPrayerMethod(methodKey);
    const requestedDateKey = dateKey ?? formatDateKey(new Date());

    const fetchFor = async (key: string): Promise<PrayerTimesData> => {
      const cacheKey = `timings_${latitude.toFixed(4)},${longitude.toFixed(4)}_${key}_m${method.key}`;
      const cached = this.cache.get(cacheKey);
      if (cached) return cached;

      const url = `${this.baseUrl}/timings/${key}?latitude=${latitude}&longitude=${longitude}&method=${method.aladhanId}`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Aladhan API error: ${res.status}`);
      }
      const json = await res.json();
      const data = json.data;

      const safety = method.safetyMinutes ?? {};
      const basePrayers: PrayerTime[] = [
        { id: 'fajr', nameAr: 'الفجر', nameEn: 'Fajr', time: data.timings.Fajr },
        { id: 'sunrise', nameAr: 'الشروق', nameEn: 'Sunrise', time: data.timings.Sunrise },
        { id: 'dhuhr', nameAr: 'الظهر', nameEn: 'Dhuhr', time: data.timings.Dhuhr },
        { id: 'asr', nameAr: 'العصر', nameEn: 'Asr', time: data.timings.Asr },
        { id: 'maghrib', nameAr: 'المغرب', nameEn: 'Maghrib', time: data.timings.Maghrib },
        { id: 'isha', nameAr: 'العشاء', nameEn: 'Isha', time: data.timings.Isha },
      ];
      const prayers: PrayerTime[] = basePrayers.map((prayer) => ({
        ...prayer,
        time: applyMinuteOffset(prayer.time, safety[prayer.id] ?? 0),
      }));

      const result: PrayerTimesData = {
        prayers,
        dateHijri: `${data.date.hijri.day} ${data.date.hijri.month.ar} ${data.date.hijri.year} هـ`,
        dateGregorian: `${data.date.gregorian.day}-${data.date.gregorian.month.number}-${data.date.gregorian.year}`,
        methodName: method.nameAr,
        qiblaDegrees: typeof data.meta?.qibla === 'number' ? data.meta.qibla : 135.4,
        timestamp: Date.now(),
        timezone: typeof data.meta?.timezone === 'string' ? data.meta.timezone : 'UTC',
        dateKey: key,
      };

      this.cache.set(cacheKey, result);
      return result;
    };

    const result = await fetchFor(requestedDateKey);

    // The API resolves the date in the location's timezone, which can differ
    // from the device's day near midnight. Re-request the location's own date.
    if (!dateKey) {
      const locationDateKey = dateKeyInTimeZone(0, result.timezone);
      if (locationDateKey !== requestedDateKey) {
        return fetchFor(locationDateKey);
      }
    }

    return result;
  }
}

export type LocationPermissionState =
  | 'granted'
  | 'denied'
  | 'prompt'
  | 'prompt-with-rationale'
  | 'permanently-denied'
  | 'unknown';

export class GeolocationService {
  /**
   * True only when running inside a native Android/iOS Capacitor shell that
   * exposes the Geolocation plugin. On the Web/PWA we keep using the browser's
   * navigator.geolocation, so the two systems never run at the same time.
   */
  private isNative(): boolean {
    return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('Geolocation');
  }

  getCurrentPosition(): Promise<LocationCoords> {
    return this.isNative()
      ? this.getCurrentPositionNative()
      : this.getCurrentPositionWeb();
  }

  /** Check the current native permission state (no-op / 'unknown' on Web). */
  async checkLocationPermission(): Promise<LocationPermissionState> {
    if (!this.isNative()) return 'unknown';
    try {
      const { Geolocation } = await import('@capacitor/geolocation');
      const status = await Geolocation.checkPermissions();
      return this.normalizePermission(status.location);
    } catch {
      return 'unknown';
    }
  }

  /**
   * Request the location permission on native. Returns 'granted' once allowed,
   * 'permanently-denied' when the OS refuses to show a prompt (already denied),
   * or 'denied' otherwise.
   */
  async requestLocationPermission(): Promise<LocationPermissionState> {
    if (!this.isNative()) return 'unknown';
    const { Geolocation } = await import('@capacitor/geolocation');
    const before = await Geolocation.checkPermissions();
    if (this.isGranted(before.location)) return 'granted';
    const after = await Geolocation.requestPermissions();
    if (this.isGranted(after.location)) return 'granted';
    // If it was already denied before we asked, the OS will not show a prompt.
    return before.location === 'denied' ? 'permanently-denied' : 'denied';
  }

  private isGranted(state: string): boolean {
    return state === 'granted' || state === 'whenInUse' || state === 'always';
  }

  private normalizePermission(state: string): LocationPermissionState {
    if (this.isGranted(state)) return 'granted';
    if (state === 'denied') return 'denied';
    if (state === 'prompt-with-rationale') return 'prompt-with-rationale';
    if (state === 'prompt') return 'prompt';
    return 'unknown';
  }

  private async getCurrentPositionNative(): Promise<LocationCoords> {
    const { Geolocation } = await import('@capacitor/geolocation');
    const state = await this.requestLocationPermission();
    if (state === 'permanently-denied') {
      throw new LocationError(
        1,
        'Location permission permanently denied. Enable it in Android Settings → Apps → ZAD → Permissions → Location.',
      );
    }
    if (state !== 'granted') {
      throw new LocationError(1, 'Location permission denied');
    }
    // Attempt 1: fast, low-power fix (accepts a recent cached position).
    // Attempt 2: high-accuracy GPS with a longer timeout (indoors / cold start).
    // Location services being switched off is not retryable, so fail at once.
    let lastError: unknown;
    const attempts = [
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
      { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 },
    ];
    for (const options of attempts) {
      try {
        const pos = await Geolocation.getCurrentPosition(options);
        return {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
      } catch (err) {
        lastError = err;
        const classified = LocationError.fromNative(err);
        if (classified.reason === 'services-disabled' || classified.code === 1) {
          throw classified;
        }
      }
    }
    throw LocationError.fromNative(lastError);
  }

  private getCurrentPositionWeb(): Promise<LocationCoords> {
    return new Promise<LocationCoords>((resolve, reject) => {
      if (!('geolocation' in navigator)) {
        reject(new LocationError(2, 'Geolocation not supported'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
        },
        (err) => {
          // Convert the browser's GeolocationPositionError into our typed LocationError.
          reject(new LocationError(err.code, err.message));
        },
        { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 },
      );
    });
  }

  async reverseGeocode(latitude: number, longitude: number): Promise<string> {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&accept-language=ar`;
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return '';
      const json = await res.json();
      const a = json.address || {};
      return (
        a.city || a.town || a.village || a.municipality || a.county || a.state || ''
      );
    } catch {
      return '';
    } finally {
      window.clearTimeout(timeout);
    }
  }
}

/**
 * Typed error for geolocation failures, distinguishing permission-denied
 * from generic/unavailable errors via a stable `code` (mirrors the
 * GeolocationPositionError codes).
 */
export type LocationFailureReason = 'services-disabled' | 'timeout' | 'unavailable' | 'permission';

export class LocationError extends Error {
  readonly code: number;
  readonly reason: LocationFailureReason;

  constructor(code: number, message?: string, reason?: LocationFailureReason) {
    super(message || `Geolocation error (code ${code})`);
    this.name = 'LocationError';
    this.code = code;
    this.reason =
      reason ?? (code === 1 ? 'permission' : code === 3 ? 'timeout' : 'unavailable');
  }

  /** Convert whatever the native Capacitor plugin threw into a typed LocationError. */
  static fromNative(err: unknown): LocationError {
    if (err instanceof LocationError) return err;
    const raw =
      typeof err === 'object' && err !== null
        ? (err as { message?: unknown; code?: unknown })
        : {};
    const message = typeof raw.message === 'string' && raw.message ? raw.message : String(err);
    if (/not enabled|disabled|turned off|location services/i.test(message)) {
      return new LocationError(2, message, 'services-disabled');
    }
    if (/timeout|timed out/i.test(message)) {
      return new LocationError(3, message, 'timeout');
    }
    if (LocationError.isPermissionDenied(err)) {
      return new LocationError(1, message, 'permission');
    }
    return new LocationError(2, message, 'unavailable');
  }

  static isPermissionDenied(err: unknown): boolean {
    if (err instanceof LocationError) return err.code === 1;
    if (typeof err === 'object' && err !== null) {
      const candidate = err as { code?: unknown; message?: unknown };
      if (candidate.code === 1 || candidate.code === '1') return true;
      if (typeof candidate.message === 'string') {
        return /permission|denied|إذن|رفض/i.test(candidate.message);
      }
    }
    return false;
  }
}

export const timeToMs = (timeStr: string): number => {
  const [h, m] = timeStr.split(':').map(Number);
  return (h * 60 + m) * 60 * 1000;
};

export const convertTo12Hour = (timeStr: string): { time: string; suffix: 'AM' | 'PM' } => {
  const [h, m] = timeStr.split(':').map(Number);
  const suffix: 'AM' | 'PM' = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return { time: `${String(hour12).padStart(2, '0')}:${String(m).padStart(2, '0')}`, suffix };
};

export const getNextPrayer = (
  prayers: PrayerTime[],
  now: Date,
  timezone?: string,
  dateKey?: string,
): NextPrayerInfo => {
  const sorted = [...prayers]
    .filter((p) => p.time && p.time.includes(':'))
    .sort((a, b) => timeToMs(a.time) - timeToMs(b.time));

  // With a timezone the prayer times are wall clocks of the prayer location,
  // so they must be compared as absolute instants.
  if (timezone && dateKey && sorted.length > 0) {
    const nowMs = now.getTime();
    const next = sorted.find((p) => prayerInstantMs(dateKey, p.time, timezone) > nowMs);
    if (next) {
      const diff = prayerInstantMs(dateKey, next.time, timezone) - nowMs;
      return { prayer: next, countdown: formatCountdown(diff), isNextDay: false };
    }
    const first = sorted[0];
    const tomorrowKey = dateKeyInTimeZone(1, timezone);
    const diff = prayerInstantMs(tomorrowKey, first.time, timezone) - nowMs;
    return { prayer: first, countdown: formatCountdown(diff), isNextDay: true };
  }

  const nowMs = now.getHours() * 3600000 + now.getMinutes() * 60000 + now.getSeconds() * 1000;

  const next = sorted.find((p) => timeToMs(p.time) > nowMs);
  if (next) {
    const diff = timeToMs(next.time) - nowMs;
    return { prayer: next, countdown: formatCountdown(diff), isNextDay: false };
  }

  const first = sorted[0];
  const diff = timeToMs(first.time) + 24 * 3600000 - nowMs;
  return { prayer: first, countdown: formatCountdown(diff), isNextDay: true };
};

const formatCountdown = (ms: number): string => {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
  const s = String(totalSeconds % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
};

/** Where a moment falls among the five prayers of its day. */
export interface PrayerMoment {
  /** The five prayers: sunrise ends the time of Fajr but is not a prayer. */
  prayers: PrayerTime[];
  next: PrayerTime;
  /** Whole minutes until `next`, rounded up. */
  minutesLeft: number;
  /** 0 at the previous prayer, 1 at the next one. */
  progress: number;
  /** Prayers of the day already called, without `next`. */
  passed: PrayerTime['id'][];
}

const DAY_MS = 24 * 3600000;

export const getPrayerMoment = (
  { prayers: all, dateKey, timezone }: PrayerTimesData,
  now: Date,
): PrayerMoment => {
  const prayers = all.filter((p) => p.id !== 'sunrise');
  const nowMs = now.getTime();
  const instants = prayers.map((p) => prayerInstantMs(dateKey, p.time, timezone));
  const index = instants.findIndex((t) => t > nowMs);
  const last = instants.length - 1;

  // Outside the day's prayers, the neighbour is a day away: today's time for
  // it is within a minute or two.
  const nextIndex = index === -1 ? 0 : index;
  const nextMs = index === -1 ? instants[0] + DAY_MS : instants[index];
  const previousMs = index === -1 ? instants[last] : index === 0 ? instants[last] - DAY_MS : instants[index - 1];

  return {
    prayers,
    next: prayers[nextIndex],
    minutesLeft: Math.ceil((nextMs - nowMs) / 60000),
    progress: Math.min(1, Math.max(0, (nowMs - previousMs) / (nextMs - previousMs))),
    passed: prayers.filter((_, i) => i !== nextIndex && instants[i] <= nowMs).map((p) => p.id),
  };
};

export class PrayerTimesService {
  provider = new AladhanPrayerTimesProvider();
  geolocation = new GeolocationService();

  getPrayerTimes(
    latitude: number,
    longitude: number,
    method?: PrayerMethodKey,
    dateKey?: string,
  ): Promise<PrayerTimesData> {
    return this.provider.getPrayerTimes(latitude, longitude, method, dateKey);
  }

  getLocation(): Promise<LocationCoords> {
    return this.geolocation.getCurrentPosition();
  }

  reverseGeocode(latitude: number, longitude: number): Promise<string> {
    return this.geolocation.reverseGeocode(latitude, longitude);
  }
}

export const prayerTimesService = new PrayerTimesService();
