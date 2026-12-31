import { useEffect, useState } from 'react';
import { quranEncProvider } from '../services/content/QuranEncProvider';
import { QuranTextEntry } from '../types';

export interface QuranTextState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  getEntry: (sura: number, aya: number) => QuranTextEntry | null;
}

/**
 * Loads a QuranEnc text while `enabled`, then looks for a newer published
 * version in the background and re-renders when one replaces it.
 */
export function useQuranText(key: string, enabled: boolean): QuranTextState {
  const [status, setStatus] = useState<QuranTextState['status']>('idle');
  const [, setRevision] = useState(0);

  useEffect(() => quranEncProvider.subscribe(() => setRevision((n) => n + 1)), []);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    setStatus('loading');
    quranEncProvider.load(key).then(
      () => {
        if (active) setStatus('ready');
        // Offline or blocked: the copy on the device stays in use.
        quranEncProvider.update(key).catch(() => undefined);
      },
      (err) => {
        console.error(`Could not load ${key}:`, err);
        if (active) setStatus('error');
      }
    );
    return () => {
      active = false;
    };
  }, [key, enabled]);

  return {
    status: enabled ? status : 'idle',
    getEntry: (sura, aya) => quranEncProvider.getEntry(key, sura, aya),
  };
}
