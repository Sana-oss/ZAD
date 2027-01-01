import React from 'react';
import { MapPin, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NextPrayer } from '../hooks/useNextPrayer';
import { DEFAULT_LOCATION, convertTo12Hour } from '../services/prayerTimesService';
import { PrayerTime } from '../types';

const clock = (prayer: PrayerTime) => convertTo12Hour(prayer.time).time.replace(/^0/, '');

interface Props extends NextPrayer {
  /** Without the five prayers, for the page that lists them. */
  compact?: boolean;
}

/** The next prayer, the time left, and the five prayers of the day. */
export const NextPrayerHero: React.FC<Props> = ({ moment, failed, retry, compact = false }) => {
  const { settings, setActiveTab } = useApp();
  const isAr = settings.language === 'ar';
  const saved = settings.prayerLocation;
  const name = (prayer: PrayerTime) => (isAr ? prayer.nameAr : prayer.nameEn);

  const city = saved
    ? saved.cityName || (isAr ? 'موقعك الحالي' : 'Your location')
    : isAr
      ? `${DEFAULT_LOCATION.cityName} · حدّد موقعك`
      : 'Riyadh · set your location';

  const hours = moment ? Math.floor(moment.minutesLeft / 60) : 0;
  const minutes = moment ? moment.minutesLeft % 60 : 0;

  return (
    <section
      className="hero-field rounded-b-[2rem] pb-14 pt-3 text-white"
      aria-label={isAr ? 'الصلاة القادمة' : 'Next prayer'}
      dir={isAr ? 'rtl' : 'ltr'}
      id="next-prayer-hero"
    >
      <div className="mx-auto max-w-5xl px-5 sm:px-6">
        <button
          onClick={() => setActiveTab('prayer')}
          className="source-text -ms-2 flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-white/80 hover:bg-white/10"
          id="hero-location"
        >
          <MapPin className="h-3.5 w-3.5" />
          {city}
        </button>

        {failed ? (
          <div className="flex min-h-44 flex-col items-center justify-center gap-4 text-center" role="alert">
            <p className="source-text text-sm text-white/85">
              {isAr ? 'تعذّر تحميل المواقيت. تحقق من اتصالك بالإنترنت.' : 'Could not load the prayer times. Check your connection.'}
            </p>
            <button
              onClick={retry}
              className="source-text flex items-center gap-2 rounded-full bg-[#f6efdf] px-5 py-2 text-sm font-semibold text-[#2f4f37] active-press"
            >
              <RotateCcw className="h-4 w-4" />
              {isAr ? 'إعادة المحاولة' : 'Try again'}
            </button>
          </div>
        ) : !moment ? (
          <div className={`${compact ? 'min-h-24' : 'min-h-44'} animate-pulse pt-3`} aria-busy="true">
            <div className="h-10 w-32 rounded-xl bg-white/10" />
            {!compact && <div className="mt-14 h-14 rounded-2xl bg-white/10" />}
          </div>
        ) : (
          <>
            <div className="flex items-end justify-between gap-4">
              <div className="source-text">
                <h2 className="text-4xl font-bold leading-normal">{name(moment.next)}</h2>
                <p className="text-sm text-white/80">
                  {clock(moment.next)}{' '}
                  {convertTo12Hour(moment.next.time).suffix === 'PM' ? (isAr ? 'م' : 'PM') : isAr ? 'ص' : 'AM'}
                </p>
              </div>
              <div
                className="source-text text-center"
                role="timer"
                aria-label={isAr ? `باقي ${hours} ساعة و${minutes} دقيقة` : `${hours} hours and ${minutes} minutes left`}
              >
                <p className="text-xs text-white/80">{isAr ? 'باقي' : 'Time left'}</p>
                <p className="text-4xl font-bold leading-normal tabular-nums" dir="ltr">
                  {hours}:{String(minutes).padStart(2, '0')}
                </p>
              </div>
            </div>

            <div className="mb-3 mt-4 h-1 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-[#d9a02f]" style={{ width: `${moment.progress * 100}%` }} />
            </div>

            {!compact && <ul className="grid grid-cols-5 gap-1 text-center">
              {moment.prayers.map((prayer) => {
                const isNext = prayer.id === moment.next.id;
                return (
                  <li
                    key={prayer.id}
                    aria-current={isNext ? 'true' : undefined}
                    className={`source-text rounded-2xl py-1.5 text-xs ${
                      isNext ? 'bg-[#f6efdf] text-[#2f4f37]' : moment.passed.includes(prayer.id) ? 'text-white/65' : ''
                    }`}
                  >
                    {name(prayer)}
                    <span className="block text-sm font-bold tabular-nums">{clock(prayer)}</span>
                  </li>
                );
              })}
            </ul>}
          </>
        )}
      </div>
    </section>
  );
};
