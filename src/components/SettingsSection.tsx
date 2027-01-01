import React, { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { useApp } from '../context/AppContext';
import { ensureNotificationPermission } from '../services/notify';
import {
  ensureNativeNotificationPermission,
  scheduleTestNotification,
} from '../services/nativeNotificationService';
import { Card, Row, Segmented, Switch } from './Controls';
import { ReciterCard } from './ReciterCard';
import { ReminderSettings } from './ReminderSettings';
import { WidgetCard } from './WidgetCard';
import { TryRow } from './TryRow';
import { GetZadSection } from './GetZadSection';
import { ContentSettingsCard } from './content/ContentSettingsCard';

const LANGUAGES = [
  { value: 'ar', label: 'العربية' },
  { value: 'en', label: 'English' },
] as const;

export const SettingsSection: React.FC = () => {
  const { settings, updateSettings } = useApp();
  const isAr = settings.language === 'ar';
  const isNative = Capacitor.isNativePlatform();
  const [testStatus, setTestStatus] = useState<'idle' | 'scheduled' | 'denied' | 'error'>('idle');

  const handleTestNotification = async () => {
    try {
      setTestStatus((await scheduleTestNotification(settings.adhanSettings)) ? 'scheduled' : 'denied');
    } catch {
      setTestStatus('error');
    }
  };

  const togglePrayerNotifications = async (on: boolean) => {
    const allowed =
      on && (isNative ? await ensureNativeNotificationPermission() : await ensureNotificationPermission());
    updateSettings({ prayerNotifications: allowed });
  };

  const darkMode = isAr ? 'الوضع الداكن' : 'Dark mode';
  const prayerAlerts = isAr ? 'تنبيهات مواقيت الصلاة' : 'Prayer time alerts';
  const choices = [
    {
      label: isAr ? 'اللغة' : 'Language',
      control: (label: string) => (
        <Segmented
          id="select-lang"
          label={label}
          options={LANGUAGES}
          value={settings.language}
          onChange={(language) => updateSettings({ language })}
        />
      ),
    },
    {
      label: isAr ? 'حجم الخط' : 'Text size',
      control: (label: string) => (
        <Segmented
          id="select-font-size"
          label={label}
          options={[
            { value: 'small', label: isAr ? 'صغير' : 'Small' },
            { value: 'medium', label: isAr ? 'متوسط' : 'Medium' },
            { value: 'large', label: isAr ? 'كبير' : 'Large' },
          ]}
          value={settings.fontSize}
          onChange={(fontSize) => updateSettings({ fontSize })}
        />
      ),
    },
    {
      label: isAr ? 'نوع الخط' : 'Arabic font',
      control: (label: string) => (
        <Segmented
          id="select-font"
          label={label}
          options={[
            { value: 'ibmPlexSans', label: isAr ? 'بلكس' : 'IBM Plex Sans' },
            { value: 'tajawal', label: isAr ? 'تجوال' : 'Tajawal' },
          ]}
          value={settings.fontFamily}
          onChange={(fontFamily) => updateSettings({ fontFamily })}
        />
      ),
    },
  ];

  return (
    <div id="settings-section" dir={isAr ? 'rtl' : 'ltr'}>
      <div className="hero-field h-14 rounded-b-[2rem]" aria-hidden="true" />
      <div className="mx-auto -mt-10 flex max-w-2xl flex-col gap-3.5 px-4 sm:gap-5 sm:px-6">
        <Card title={isAr ? 'المظهر واللغة' : 'Appearance and language'} id="settings-look-card">
          <Row title={darkMode}>
            <Switch
              id="theme-switch"
              label={darkMode}
              on={settings.theme === 'dark'}
              onChange={(on) => updateSettings({ theme: on ? 'dark' : 'light' })}
            />
          </Row>
          {choices.map(({ label, control }) => (
            <div key={label} className="border-t border-border-custom/60 py-3 last:pb-0">
              <p className="source-text mb-1.5 text-sm font-semibold text-text-primary">{label}</p>
              {control(label)}
            </div>
          ))}
        </Card>

        <WidgetCard />

        <Card title={isAr ? 'التنبيهات' : 'Notifications'} id="settings-notif-card">
          <div className="divide-y divide-border-custom/60">
            <Row title={prayerAlerts} note={isAr ? 'عند دخول وقت كل صلاة' : 'When each prayer time begins'}>
              <Switch
                id="switch-notif-prayer"
                label={prayerAlerts}
                on={settings.prayerNotifications}
                onChange={togglePrayerNotifications}
              />
            </Row>
            {isNative && <ReminderSettings />}
            {/* Uses the real adhan channel, so what arrives is what will arrive. */}
            {isNative && (
              <TryRow
                id="btn-test-notification"
                title={isAr ? 'تجربة تنبيه الصلاة' : 'Try the prayer alert'}
                note={isAr ? 'يصل بعد دقيقة بالتنبيه الذي اخترته في صفحة الصلاة' : 'Arrives in a minute with the alert chosen on the prayer page'}
                status={testStatus}
                onTry={handleTestNotification}
              />
            )}
          </div>
        </Card>

        <ReciterCard />
        <ContentSettingsCard />
        <GetZadSection />
      </div>
    </div>
  );
};
