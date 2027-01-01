import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { Smartphone } from 'lucide-react';
import {
  calculateQibla,
  requestOrientationPermission,
  isIOSSafari,
  type OrientationPermission,
} from '../services/qiblaService';
import type { LocationCoords } from '../services/prayerTimesService';

/** Use the absolute-orientation event when available: it provides a calibrated, true-north heading
 *  (via webkitCompassHeading on iOS) instead of the uncalibrated relative alpha. */
const ORIENTATION_EVENT: string =
  typeof window !== 'undefined' && 'ondeviceorientationabsolute' in window
    ? 'deviceorientationabsolute'
    : 'deviceorientation';

interface Props {
  location: LocationCoords;
}

export const QiblaCompass: React.FC<Props> = ({ location }) => {
  const { settings } = useApp();
  const isArabic = settings.language === 'ar';

  const [heading, setHeading] = useState(0);
  const [permission, setPermission] = useState<OrientationPermission>('unavailable');
  /** Whether the phone's compass has reported a heading. */
  const [live, setLive] = useState(false);
  const [needsGrant, setNeedsGrant] = useState(false);
  const animRef = useRef<number | null>(null);
  const targetRef = useRef(0);
  const currentRef = useRef(0);
  const lastUpdate = useRef(0);

  const { bearing, distance } = calculateQibla(location.latitude, location.longitude);

  const animate = useCallback(() => {
    let target = targetRef.current;
    let current = currentRef.current;

    let diff = target - current;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;

    current += diff * 0.15;
    current = ((current % 360) + 360) % 360;
    currentRef.current = current;

    setHeading(Math.round(current * 10) / 10);

    // Cleared once settled, so the next reading starts it again.
    animRef.current = Math.abs(diff) > 0.1 ? requestAnimationFrame(animate) : null;
  }, []);

  useEffect(() => {
    if (permission === 'denied') return;

    const onOrientation = (e: DeviceOrientationEvent) => {
      const now = Date.now();
      if (now - lastUpdate.current < 50) return;
      lastUpdate.current = now;

      let h: number | null = null;

      if ('webkitCompassHeading' in e && typeof (e as DeviceOrientationEvent & { webkitCompassHeading?: number }).webkitCompassHeading === 'number') {
        h = (e as DeviceOrientationEvent & { webkitCompassHeading: number }).webkitCompassHeading;
      } else if (e.alpha !== null) {
        h = (360 - e.alpha) % 360;
      }

      if (h !== null) {
        targetRef.current = h;
        setLive(true);
        if (!animRef.current) {
          animRef.current = requestAnimationFrame(animate);
        }
      }
    };

    window.addEventListener(ORIENTATION_EVENT, onOrientation, true);
    return () => {
      window.removeEventListener(ORIENTATION_EVENT, onOrientation, true);
      if (animRef.current) cancelAnimationFrame(animRef.current);
      animRef.current = null;
    };
  }, [permission, animate]);

  const requestAccess = async () => {
    const result = await requestOrientationPermission();
    setPermission(result);
    setNeedsGrant(false);
  };

  useEffect(() => {
    if (isIOSSafari()) {
      setNeedsGrant(true);
    } else if (typeof DeviceOrientationEvent !== 'undefined' && 'ondeviceorientation' in window) {
      setPermission('unavailable');
    }
  }, []);

  const offset = ((bearing - heading + 540) % 360) - 180;
  const facing = live && Math.abs(offset) <= 5;
  const cardinals = isArabic ? ['شمال', 'شرق', 'جنوب', 'غرب'] : ['N', 'E', 'S', 'W'];

  return (
    <section
      id="qibla-calculation-panel"
      className="scroll-mt-[calc(5rem+var(--zad-inset-top))] rounded-3xl border border-border-custom bg-surface p-5"
      dir={isArabic ? 'rtl' : 'ltr'}
      aria-labelledby="qibla-title"
    >
      <h2 className="source-text font-bold text-text-primary" id="qibla-title">
        {isArabic ? 'اتجاه القبلة' : 'Qibla direction'}
      </h2>

      {/* The dial turns with the phone; the arrow stays on the Qibla. */}
      <svg
        viewBox="-60 -60 120 120"
        className="mx-auto my-3 block w-full max-w-64"
        role="img"
        aria-label={isArabic ? `القبلة على ${bearing} درجة من الشمال` : `The Qibla is at ${bearing} degrees from north`}
        id="compass-box"
      >
        <g transform={`rotate(${-heading})`}>
          <circle r="52" className={`fill-surface-muted ${facing ? 'stroke-primary' : 'stroke-border-custom'}`} strokeWidth={facing ? 2 : 1} />
          {Array.from({ length: 36 }, (_, i) => (
            <line
              key={i}
              y1="-49"
              y2={i % 9 === 0 ? -44 : -46.5}
              transform={`rotate(${i * 10})`}
              className="stroke-text-secondary"
              strokeWidth={i % 9 === 0 ? 1 : 0.4}
            />
          ))}
          {cardinals.map((label, i) => (
            <text
              key={label}
              dominantBaseline="central"
              // Around the dial, but always upright.
              transform={`rotate(${i * 90}) translate(0 -36) rotate(${heading - i * 90})`}
              textAnchor="middle"
              className={`source-text text-[7px] font-bold ${i === 0 ? 'fill-accent-gold' : 'fill-text-secondary'}`}
            >
              {label}
            </text>
          ))}
          <g transform={`rotate(${bearing})`}>
            <path d="M0-28L6 4L0 0L-6 4Z" className="fill-primary" />
            <g transform="translate(0 -52)">
              <rect x="-6" y="-6" width="12" height="12" rx="1.5" fill="#1f2a22" stroke="#f6efdf" strokeWidth="1" />
              <path d="M-6-2H6" stroke="#d9a02f" strokeWidth="1.8" />
            </g>
          </g>
        </g>
      </svg>

      <p className="source-text min-h-6 text-center text-sm text-text-secondary" aria-live="polite">
        {facing ? (
          <span className="font-bold text-primary dark:text-text-primary">{isArabic ? 'أنت باتجاه القبلة' : 'You are facing the Qibla'}</span>
        ) : live ? (
          isArabic ? 'أدر هاتفك حتى يشير السهم إلى الأعلى' : 'Turn your phone until the arrow points up'
        ) : needsGrant ? null : isArabic ? (
          'استقبل الشمال ثم اتبع السهم'
        ) : (
          'Face north, then follow the arrow'
        )}
      </p>

      {needsGrant && (
        <button
          id="btn-request-compass-permission"
          onClick={requestAccess}
          className="source-text mx-auto flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white active-press"
        >
          <Smartphone className="h-4 w-4" />
          {isArabic ? 'تفعيل البوصلة' : 'Enable the compass'}
        </button>
      )}

      <dl className="mt-4 grid grid-cols-2 divide-x divide-border-custom border-t border-border-custom/70 pt-4" id="info-qibla-grid">
        <div className="source-text text-center">
          <dt className="text-xs text-text-secondary">{isArabic ? 'من الشمال' : 'From north'}</dt>
          <dd className="text-lg font-bold text-text-primary">{bearing}°</dd>
        </div>
        <div className="source-text text-center">
          <dt className="text-xs text-text-secondary">{isArabic ? 'المسافة إلى الكعبة' : 'Distance to the Kaaba'}</dt>
          <dd className="text-lg font-bold text-text-primary">
            {distance.toLocaleString('en-US')} {isArabic ? 'كم' : 'km'}
          </dd>
        </div>
      </dl>
    </section>
  );
};
