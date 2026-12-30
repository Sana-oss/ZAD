/// <reference types="vite/client" />

interface Window {
  /** Injected by the Android shell (MainActivity) to match system bar icons to the app theme. */
  ZadSystemBars?: { setDark(dark: boolean): void };
}
