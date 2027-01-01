import React from 'react';
import { useApp } from '../context/AppContext';
import { Row } from './Controls';

/** Offers the home-screen widget, where the phone lets an app add one. */
export const WidgetRow: React.FC = () => {
  const isAr = useApp().settings.language === 'ar';
  if (!window.ZadWidget?.canPin()) return null;
  return (
    <div className="border-t border-border-custom/60">
      <Row
        title={isAr ? 'أداة الشاشة الرئيسية' : 'Home-screen widget'}
        note={isAr ? 'الصلاة القادمة وورد اليوم دون فتح التطبيق' : "The next prayer and today's portion without opening the app"}
      >
        <button
          onClick={() => window.ZadWidget?.pin()}
          className="source-text shrink-0 rounded-xl bg-surface-muted px-4 py-2 text-xs font-bold text-primary transition-colors hover:bg-primary/10 active-press dark:text-text-primary"
          id="btn-add-widget"
        >
          {isAr ? 'إضافة' : 'Add'}
        </button>
      </Row>
    </div>
  );
};
