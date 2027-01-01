/// <reference types="vite/client" />

interface Window {
  /** Injected by the Android shell (MainActivity) to match system bar icons to the app theme. */
  ZadSystemBars?: { setDark(dark: boolean): void };
  /** Injected by the Android shell: the home-screen widget. */
  ZadWidget?: {
    /** Takes a WidgetData as JSON. */
    save(json: string): void;
    canPin(): boolean;
    /** Asks the launcher to add the widget. */
    pin(): void;
    /** The part of the widget tapped to come here ('khatma'), once, or ''. */
    takeTapped(): string;
  };
}
