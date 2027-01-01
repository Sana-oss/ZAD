import { adhanFile } from '../data/adhanSounds';
import type { AdhanSettings } from '../types';
import { showAppNotification } from './notify';

/** Plays the adhan on the page: at prayer times on the website, and to try one out. */
class AdhanAudioService {
  private audio: HTMLAudioElement | null = null;
  /** Counts the real playbacks, so that a pending unlock() can tell it lost the element. */
  private playToken = 0;

  private element(): HTMLAudioElement {
    this.audio ??= new Audio();
    this.audio.preload = 'auto';
    return this.audio;
  }

  private static url = (file: string) => `${import.meta.env.BASE_URL}sounds/${file}.mp3`;

  /** Resolves to false when the adhan could not begin. */
  async play(adhan: AdhanSettings, onEnd?: () => void): Promise<boolean> {
    const file = adhanFile(adhan);
    if (!file) {
      if (adhan.soundOption === 'vibration') navigator.vibrate?.([500, 200, 500, 200, 500]);
      return true;
    }
    const audio = this.element();
    const token = (this.playToken += 1);
    // unlock() plays it muted.
    audio.muted = false;
    audio.onended = onEnd ?? null;
    audio.src = AdhanAudioService.url(file);
    this.setVolume(adhan.volume);
    try {
      await audio.play();
      return true;
    } catch {
      // Stopped, or another one chosen, before this one began.
      return token !== this.playToken;
    }
  }

  /** At a prayer time, when nobody may be looking at the page. */
  async playAtPrayer(adhan: AdhanSettings): Promise<void> {
    if (await this.play(adhan)) return;
    showAppNotification('حان وقت الصلاة', {
      body: 'تعذر تشغيل صوت الأذان. الرجاء التحقق من مستوى الصوت.',
      icon: `${import.meta.env.BASE_URL}icons/icon-192.png`,
      dir: 'rtl',
    });
  }

  stop(): void {
    this.playToken += 1;
    if (!this.audio) return;
    this.audio.pause();
    this.audio.currentTime = 0;
  }

  /**
   * Plays the chosen adhan muted within the first gesture, because browsers
   * allow later playback only on an element that has played in one.
   */
  unlock(adhan: AdhanSettings): void {
    const file = adhanFile(adhan);
    if (!file) return;
    const audio = this.element();
    const token = this.playToken;
    audio.muted = true;
    audio.src = AdhanAudioService.url(file);
    audio
      .play()
      .then(() => {
        // Unless the gesture itself began a real one.
        if (token === this.playToken) audio.pause();
      })
      .catch(() => undefined);
  }

  setVolume(percent: number): void {
    if (this.audio) this.audio.volume = Math.min(Math.max(percent / 100, 0), 1);
  }
}

export const adhanAudioService = new AdhanAudioService();
