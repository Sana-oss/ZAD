import { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';

/** Plays one recording on the page: stops the Quran player first, and stops for it or on leaving the page. */
export const useClip = () => {
  const { audioPlaying, setAudioPlaying, setPlayingAudio } = useApp();
  const audio = useRef<HTMLAudioElement | null>(null);
  const [state, setState] = useState<'idle' | 'playing' | 'failed'>('idle');

  const stop = () => {
    audio.current?.pause();
    audio.current = null;
    setState('idle');
  };
  useEffect(() => stop, []);

  const play = (url: string, loop = false) => {
    stop();
    setPlayingAudio(null);
    setAudioPlaying(false);
    const clip = new Audio(url);
    clip.loop = loop;
    audio.current = clip;
    setState('playing');
    clip.onended = stop;
    // Paused from outside the page, by a call or the controls of the phone.
    clip.onpause = () => audio.current === clip && !clip.ended && stop();
    clip.play().catch(() => {
      if (audio.current === clip) setState('failed');
    });
  };

  const wasPlaying = useRef(audioPlaying);
  useEffect(() => {
    if (audioPlaying && !wasPlaying.current) stop();
    wasPlaying.current = audioPlaying;
  }, [audioPlaying]);

  return { state, play, stop };
};
