import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import hafsFont from './assets/fonts/UthmanicHafs1.woff2?url';
import uthmanFont from './assets/fonts/UthmanTN1.woff2?url';
import { Capacitor } from '@capacitor/core';
import { contentManifest, contentUrl } from './services/content/manifest';
import { removeLegacyTimesCache } from './services/prayerTimesService';
import { removeLegacyQuranCache } from './services/quranService';

removeLegacyQuranCache();
removeLegacyTimesCache();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

/**
 * The first visit loads the app before the worker is there to save it. Fetches
 * the same files again through the worker, and the mushaf with them.
 */
async function keepForOffline(): Promise<void> {
  const worker = navigator.serviceWorker;
  if (!worker.controller) {
    await new Promise((resolve) => worker.addEventListener('controllerchange', resolve, { once: true }));
  }
  const { file, searchFile } = contentManifest.mushaf;
  const loaded = performance
    .getEntriesByType('resource')
    .map((entry) => entry.name)
    .filter((url) => url.startsWith(location.origin));
  // The fonts come first: another font would drop letters of the Uthmani text.
  for (const url of new Set([hafsFont, uthmanFont, ...loaded, contentUrl(file.path), contentUrl(searchFile.path)])) {
    await fetch(url).catch(() => {}); // tried again on the next visit
  }
}

// Register the service worker for offline/PWA support (production only)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
    // The Android app already has every file on the device.
    if (!Capacitor.isNativePlatform()) void keepForOffline();
  });
}
