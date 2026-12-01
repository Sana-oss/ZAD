import React from 'react';

/**
 * The ZAD mark: a Rub el Hizb (۞), the eight-pointed seal that marks each hizb
 * in the Quran. Two congruent squares — one rotated 45° — share a centre and a
 * circumradius, which is why the inner radius is exactly
 * OUTER / (√2 · cos 22.5°). The counter is a real hole in the path (even-odd),
 * so the surrounding background shows through, and the gold dot is the accent.
 *
 * Geometry mirrors scripts/generate-icons.mjs, which rasterizes the same shape
 * for the favicon, the PWA icons, and the Android launcher/splash assets.
 */
const VIEWBOX = 64;
const CENTRE = VIEWBOX / 2;
const OUTER = VIEWBOX * 0.4;
const INNER = OUTER / (Math.SQRT2 * Math.cos(Math.PI / 8));
const COUNTER = OUTER * 0.3;
const DOT = OUTER * 0.12;

const starPath = (() => {
  const points = Array.from({ length: 16 }, (_, i) => {
    const angle = (i * Math.PI) / 8;
    const radius = i % 2 === 0 ? OUTER : INNER;
    return `${(CENTRE + radius * Math.cos(angle)).toFixed(2)} ${(CENTRE + radius * Math.sin(angle)).toFixed(2)}`;
  }).join('L');

  const counter =
    `M${(CENTRE - COUNTER).toFixed(2)} ${CENTRE}` +
    `a${COUNTER.toFixed(2)} ${COUNTER.toFixed(2)} 0 1 0 ${(COUNTER * 2).toFixed(2)} 0` +
    `a${COUNTER.toFixed(2)} ${COUNTER.toFixed(2)} 0 1 0 ${(-COUNTER * 2).toFixed(2)} 0Z`;

  return `M${points}Z${counter}`;
})();

interface ZadMarkProps {
  className?: string;
}

export const ZadMark: React.FC<ZadMarkProps> = ({ className }) => (
  <svg
    viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`}
    className={className}
    aria-hidden="true"
    focusable="false"
  >
    <path d={starPath} fill="currentColor" fillRule="evenodd" />
    <circle cx={CENTRE} cy={CENTRE} r={DOT} fill="var(--accent-gold, #d4a017)" />
  </svg>
);
