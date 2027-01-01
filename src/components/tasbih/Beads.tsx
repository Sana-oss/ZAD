import React from 'react';

const MAX_BEADS = 100;

/**
 * A ring of beads around the count: one for each of the round, up to a hundred.
 * Without a target a single bead goes round.
 */
export const Beads: React.FC<{ count: number; target: number }> = ({ count, target }) => {
  const beads = target === 0 ? 33 : Math.min(target, MAX_BEADS);
  const told = target === 0 ? 0 : Math.floor((count / target) * beads);
  const current = count === 0 ? -1 : target === 0 ? (count - 1) % beads : Math.max(0, told - 1);
  const radius = Math.min(5.5, (Math.PI * 92) / beads - 0.6);

  return (
    <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full" aria-hidden="true">
      {Array.from({ length: beads }, (_, i) => {
        const angle = (i / beads) * 2 * Math.PI - Math.PI / 2;
        return (
          <circle
            key={i}
            cx={100 + 92 * Math.cos(angle)}
            cy={100 + 92 * Math.sin(angle)}
            r={i === current ? radius * 1.2 : radius}
            className={i === current ? 'fill-[#d9a02f]' : i < told ? 'fill-primary' : 'fill-border-custom'}
          />
        );
      })}
    </svg>
  );
};
