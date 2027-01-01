import { useEffect, useState } from 'react';
import type { CSSProperties, TouchEvent } from 'react';

/**
 * Turns pages with a swipe or the arrow keys, as in a book: in Arabic the next
 * page comes from the left.
 */
export function usePageTurn(next: () => void, previous: () => void, isAr: boolean) {
  const [start, setStart] = useState<{ x: number; y: number } | null>(null);
  const [delta, setDelta] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      // There the arrows move the cursor or the choice.
      if ((e.target as HTMLElement).closest('input, select, textarea')) return;
      if ((e.key === 'ArrowLeft') === isAr) next();
      else previous();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, previous, isAr]);

  const end = () => {
    if (Math.abs(delta) > 50) {
      if (delta > 0 === isAr) next();
      else previous();
    }
    setStart(null);
    setDelta(0);
  };

  return {
    touchHandlers: {
      onTouchStart: (e: TouchEvent) => setStart({ x: e.touches[0].clientX, y: e.touches[0].clientY }),
      onTouchMove: (e: TouchEvent) => {
        if (!start) return;
        const dx = e.touches[0].clientX - start.x;
        const dy = e.touches[0].clientY - start.y;
        // A mostly vertical move is scrolling.
        setDelta(Math.abs(dx) > Math.abs(dy) * 1.5 ? dx : 0);
      },
      onTouchEnd: end,
    },
    /** Lets the card follow the finger. */
    cardStyle: {
      transform: delta ? `translateX(${delta * 0.3}px)` : undefined,
      transition: delta ? 'none' : 'transform 0.3s ease',
    } as CSSProperties,
  };
}
