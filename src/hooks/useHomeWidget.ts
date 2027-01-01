import { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { adhkarDay } from '../services/adhkarDay';
import { DEFAULT_LOCATION } from '../services/prayerTimesService';
import { buildWidgetData } from '../services/widget';
import { useOpenPortion } from './useOpenPortion';

/** Keeps the Android home-screen widget up to date, and opens what was tapped on it. */
export function useHomeWidget(): void {
  const { settings } = useApp();
  const { prayerLocation, prayerMethod, khatma, language } = settings;
  const [today, setToday] = useState(() => adhkarDay());

  useEffect(() => {
    if (!window.ZadWidget) return;
    const location = prayerLocation ?? DEFAULT_LOCATION;
    window.ZadWidget.save(
      JSON.stringify(buildWidgetData({ location, method: prayerMethod, khatma, isAr: language === 'ar' })),
    );
  }, [prayerLocation, prayerMethod, khatma, language, today]);

  const open = useOpenPortion();
  const openPortion = useRef(open);
  openPortion.current = open;

  useEffect(() => {
    if (!window.ZadWidget) return;
    const onOpen = () => {
      if (window.ZadWidget?.takeTapped() === 'khatma') openPortion.current();
    };
    const onVisible = () => setToday(adhkarDay());
    onOpen(); // the tap that started the app
    window.addEventListener('zad-widget-tap', onOpen);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('zad-widget-tap', onOpen);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);
}
