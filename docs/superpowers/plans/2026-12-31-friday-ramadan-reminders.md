# Friday and Ramadan Reminders Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Executed inline.

**Goal:** Friday hadith and pre-prayer Ramadan reminders as local Android notifications.

**Architecture:** `src/services/reminders.ts` is pure: timetables and settings in, list of reminders out. `nativeNotificationService` schedules adhan and reminders in one pass. A tap opens the hadith at the top of the hadith tab.

**Tech Stack:** TypeScript, Capacitor local notifications, `node:test` through `tsx`.

**Spec:** `docs/superpowers/specs/2026-12-31-friday-ramadan-reminders-design.md`

## Global Constraints

- Hadith text comes from the bundled HadeethEnc files, whole, with grade, takhrij and "المصدر: HadeethEnc.com".
- Reminders never use the adhan channel or sound; adhan notifications keep working.
- Friday 09:00 in the prayer location's timezone. Ramadan: 15 minutes before, Fajr 30, no sunrise.
- 14 days are scheduled. Both switches default on and work without the adhan switch.

## Review Focus

- The month shifted by a day: start and end both move (Task 1 test).
- Two Fajrs falling on one UTC day must not share an id (Task 1 and 2: ids use the local date).
- A reminder whose time has passed while its prayer has not is skipped (Task 1 test).
- A WebView without the Umm al-Qura calendar: no reminders in September (Task 1 guard).
- Rescheduling must not cancel pending test notifications (Task 3 browser check).

### Task 1: Reminder calculation

**Files:** Create `src/services/reminders.ts`, `tests/reminders.test.ts`; modify `package.json` (`"test": "tsx --test tests/*.test.ts"`), the Pages workflow (run it after lint).

**Produces:** `ramadanDay(dateKey: string, shift?: number): number | null`, `fridayHadith(dateKey: string): string`, `dayNumber(dateKey: string): number`, `buildReminders(input: ReminderInput, now?: number): Reminder[]`, `SAMPLE_REMINDERS`, `Reminder {id, at, title, body, hadithId}`, `FRIDAY_HADITHS`, `RAMADAN_HADITHS`.

- [x] Write the tests, see them fail, implement, see them pass, commit.

### Task 2: Scheduling, settings and tap

**Files:** Modify `nativeNotificationService.ts`, `useNativePrayerNotifications.ts`, `types.ts`, `AppContext.tsx`, `HadithSection.tsx`, `SettingsSection.tsx`; create `src/components/ReminderSettings.tsx`.

**Produces:** `syncNotifications({days, prayers, prefs, reminders})`, `scheduleSampleReminders(): Promise<boolean>`, `onReminderTap(cb: (hadithId: string) => void)`; settings `fridayReminder`, `ramadanReminders`, `ramadanShift: -1 | 0 | 1`; context `openHadithId`, `setOpenHadithId`.

- [x] Remove the two switches that do nothing. Lint, commit.

### Task 3: Browser check with a fake Android bridge

- [x] Friday and Ramadan dates, full hadith and source, channels, unique ids, each switch, shift, samples, tap opens the hadith, nothing on the website. `lint`, `test`, `build`, `build:native`, `content:check`.
