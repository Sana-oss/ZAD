import React from 'react';

/**
 * The ZAD mark: the word زاد in square Kufic, on a 7×7 grid where every stroke
 * and every gap is one unit wide. The zay's dot is a gold rhombus.
 *
 * Geometry mirrors scripts/generate-icons.mjs, which draws the same shape for
 * the favicon, the PWA icons, and the Android launcher, splash and notification.
 */
interface ZadMarkProps {
  className?: string;
}

export const ZadMark: React.FC<ZadMarkProps> = ({ className }) => (
  <svg viewBox="-0.5 -0.5 8 8" className={className} aria-hidden="true" focusable="false">
    <path d="M6 2H7V7H0V6H6ZM4 0H5V5H4ZM1 0H3V5H0V4H2V1H1Z" fill="currentColor" />
    <path d="M6.5 -0.25L7.25 0.5L6.5 1.25L5.75 0.5Z" fill="#c4851a" />
  </svg>
);
