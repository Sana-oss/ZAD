import React from 'react';
import { Capacitor } from '@capacitor/core';
import { ChevronDown, Download } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ANDROID_APK_URL, APP_VERSION, LATEST_RELEASE_URL, WEB_APP_URL } from '../config/release';
import { Card, Row } from './Controls';

const STEPS = {
  ar: [
    'اضغط زر «حمّل زاد لأندرويد» في الأعلى.',
    'افتح الملف الذي تم تنزيله.',
    'إذا سألك أندرويد عن السماح بالتثبيت من هذا المصدر، اسمح بذلك.',
    'ثبّت التطبيق ثم افتحه.',
    'اسمح بإذن الموقع لعرض مواقيت الصلاة بدقة.',
    'اسمح بإذن الإشعارات لتفعيل تنبيهات مواقيت الصلاة.',
  ],
  en: [
    'Tap "Download ZAD for Android" above.',
    'Open the downloaded file.',
    'If Android asks for permission to install from this source, allow it.',
    'Install ZAD, then open it.',
    'Allow the location permission for accurate prayer times.',
    'Allow the notification permission to enable prayer notifications.',
  ],
};

const Details: React.FC<React.PropsWithChildren<{ summary: string; id: string }>> = ({ summary, id, children }) => (
  <details className="group border-t border-border-custom/60" id={id}>
    <summary className="source-text flex cursor-pointer list-none items-center justify-between py-3 text-sm font-semibold text-text-primary [&::-webkit-details-marker]:hidden">
      {summary}
      <ChevronDown className="h-4 w-4 text-text-secondary transition-transform group-open:rotate-180" aria-hidden="true" />
    </summary>
    <div className="source-text pb-3 text-sm text-text-secondary">{children}</div>
  </details>
);

/** In the app: its version and updates. On the website: how to install ZAD. */
export const GetZadSection: React.FC = () => {
  const { settings } = useApp();
  const isAr = settings.language === 'ar';
  const link = 'source-text shrink-0 text-sm font-semibold text-primary hover:underline';

  if (Capacitor.isNativePlatform()) {
    return (
      <Card title={isAr ? 'عن زاد' : 'About ZAD'} id="getzad-card">
        <div className="divide-y divide-border-custom/60">
          <Row title={isAr ? `الإصدار ${APP_VERSION}` : `Version ${APP_VERSION}`} note={isAr ? 'مجاني بالكامل' : 'Completely free'}>
            <a href={LATEST_RELEASE_URL} target="_blank" rel="noopener noreferrer" className={link} id="link-latest-release">
              {isAr ? 'أحدث إصدار' : 'Latest version'}
            </a>
          </Row>
          <Row title={isAr ? 'زاد على الويب' : 'ZAD on the web'}>
            <a href={WEB_APP_URL} target="_blank" rel="noopener noreferrer" className={link} id="btn-open-zad-web">
              {isAr ? 'فتح' : 'Open'}
            </a>
          </Row>
        </div>
      </Card>
    );
  }

  return (
    <Card title={isAr ? 'تطبيق أندرويد' : 'Android app'} id="getzad-card">
      <p className="source-text mb-3 text-sm text-text-secondary">
        {isAr
          ? 'يتضمن تنبيهات صلاة تعمل حتى عندما يكون التطبيق مغلقًا.'
          : 'Includes prayer alerts that work even when the app is closed.'}
      </p>
      <a
        href={ANDROID_APK_URL}
        download
        className="source-text flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-hover active-press"
        id="btn-download-zad-android"
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        {isAr ? 'حمّل زاد لأندرويد' : 'Download ZAD for Android'}
      </a>
      <p className="source-text mb-3 mt-2 text-center text-xs text-text-secondary">
        {isAr ? `الإصدار ${APP_VERSION}، مجاني بالكامل` : `Version ${APP_VERSION}, completely free`}
      </p>
      <Details summary={isAr ? 'خطوات التثبيت' : 'Installation steps'} id="getzad-install-guide">
        <ol className="list-decimal space-y-1 ps-5">
          {STEPS[settings.language].map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </Details>
      <Details summary={isAr ? 'تثبيت نسخة الويب' : 'Install the web version'} id="getzad-pwa-note">
        {isAr
          ? 'في Chrome على أندرويد اختر «إضافة إلى الشاشة الرئيسية»، وفي Safari على آيفون اختر «مشاركة» ثم «إضافة إلى الشاشة الرئيسية».'
          : 'In Chrome on Android choose "Add to Home screen". In Safari on iOS choose "Share", then "Add to Home Screen".'}
      </Details>
    </Card>
  );
};
