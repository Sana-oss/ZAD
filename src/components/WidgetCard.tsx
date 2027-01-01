import React from 'react';
import { useApp } from '../context/AppContext';
import { isNativePlatform } from '../services/nativeNotificationService';
import { Card } from './Controls';

/**
 * How to put the widget on the home screen. The steps are always there: not
 * every launcher lets an app add it, and none tells when adding it failed.
 */
export const WidgetCard: React.FC = () => {
  const isAr = useApp().settings.language === 'ar';
  if (!isNativePlatform()) return null;

  const steps = isAr
    ? [
        'اضغط مطوّلًا على مكان فارغ في شاشة الهاتف الرئيسية.',
        'اختر «الأدوات» أو علامة +.',
        'ابحث عن ZAD واسحب الأداة إلى الشاشة.',
      ]
    : [
        'Press and hold an empty place on the home screen of the phone.',
        'Choose “Widgets” or the + sign.',
        'Find ZAD and drag the widget to the screen.',
      ];

  return (
    <Card title={isAr ? 'أداة الشاشة الرئيسية' : 'Home-screen widget'} id="settings-widget-card">
      <div className="source-text text-sm text-text-secondary">
        <p>{isAr ? 'الصلاة القادمة وورد اليوم دون فتح التطبيق.' : "The next prayer and today's portion without opening the app."}</p>
        {window.ZadWidget?.canPin() && (
          <button
            onClick={() => window.ZadWidget?.pin()}
            className="mt-3 w-full rounded-xl bg-primary py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover active-press"
            id="btn-add-widget"
          >
            {isAr ? 'إضافة إلى الشاشة الرئيسية' : 'Add to the home screen'}
          </button>
        )}
        <p className="mt-4 font-semibold text-text-primary">{isAr ? 'لإضافتها من الهاتف:' : 'To add it from the phone:'}</p>
        <ol className="mt-1.5 list-decimal space-y-1 ps-5">
          {steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </div>
    </Card>
  );
};
