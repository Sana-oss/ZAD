import { useCallback, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { useApp } from '../context/AppContext';
import { LocationError, deviceTimeZone, geolocationService } from '../services/prayerTimesService';

const DENIED = Capacitor.isNativePlatform()
  ? {
      ar: 'تعذر الوصول إلى موقعك بسبب رفض الإذن. مكّن الموقع من إعدادات أندرويد: الإعدادات ← التطبيقات ← ZAD ← الأذونات ← الموقع.',
      en: 'Location permission was denied. Allow it in the Android settings: Apps, ZAD, Permissions, Location.',
    }
  : {
      ar: 'تعذر الوصول إلى موقعك بسبب رفض الإذن. يمكنك تحديث الإذن من إعدادات المتصفح.',
      en: 'Location permission was denied. You can allow it in the browser settings.',
    };

const FAILED = {
  ar: 'تعذر تحديد موقعك. تحقق من تشغيل خدمة الموقع (GPS) ثم أعد المحاولة.',
  en: 'Could not find your location. Check that location (GPS) is on and try again.',
};

const FAILURE_REASON: Record<string, { ar: string; en: string }> = {
  'services-disabled': {
    ar: 'خدمة الموقع (GPS) مغلقة على هاتفك. فعّلها من الإعدادات أو من شريط الإشعارات ثم أعد المحاولة.',
    en: 'Location (GPS) is off on your phone. Turn it on and try again.',
  },
  timeout: {
    ar: 'انتهت مهلة تحديد الموقع. اخرج إلى مكان مفتوح أو فعّل الدقة العالية للموقع ثم أعد المحاولة.',
    en: 'Finding your location took too long. Move to an open place or turn on high accuracy, then try again.',
  },
  unavailable: {
    ar: 'تعذر الحصول على إحداثيات الموقع من الهاتف. تأكد من تشغيل الموقع وأذن «الموقع الدقيق» للتطبيق ثم أعد المحاولة.',
    en: 'The phone returned no coordinates. Check that location is on and that precise location is allowed, then try again.',
  },
};

/** Finds the device's location on request and saves it. Never asks by itself. */
export function useDeviceLocation() {
  const { settings, updateSettings } = useApp();
  const language = settings.language;
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const locate = useCallback(async () => {
    setLocating(true);
    setError(null);
    try {
      const { latitude, longitude } = await geolocationService.getCurrentPosition();
      // Save before looking up the city, so a slow lookup does not hold up the times.
      const timezone = deviceTimeZone();
      updateSettings({ prayerLocation: { latitude, longitude, timezone } });
      setLocating(false);
      const cityName = await geolocationService.reverseGeocode(latitude, longitude);
      if (cityName) updateSettings({ prayerLocation: { latitude, longitude, timezone, cityName } });
    } catch (err) {
      // The saved location, if any, stays in use.
      if (LocationError.isPermissionDenied(err)) {
        setError(DENIED[language]);
      } else {
        const failure = err instanceof LocationError ? err : LocationError.fromNative(err);
        setError(`${(FAILURE_REASON[failure.reason] ?? FAILED)[language]} (${failure.message})`);
      }
      setLocating(false);
    }
  }, [language]); // eslint-disable-line react-hooks/exhaustive-deps

  return { locate, locating, error };
}
