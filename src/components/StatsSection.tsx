import React from 'react';
import { useApp } from '../context/AppContext';

/** The four adhkar that keep the streak going. */
const DAILY_ADHKAR = ['morning', 'evening', 'sleep', 'prayer_after'];

export const StatsSection: React.FC = () => {
  const { settings } = useApp();
  const isAr = settings.language === 'ar';
  const completed = DAILY_ADHKAR.filter((id) => settings.adhkarCompletedToday[id]).length;

  const stats = [
    { value: `${completed}/${DAILY_ADHKAR.length}`, label: isAr ? 'أذكار اليوم' : "Today's adhkar" },
    { value: String(settings.adhkarStreak.count), label: isAr ? 'أيام متتالية' : 'Day streak' },
  ];

  return (
    <dl
      className="grid grid-cols-2 divide-x divide-border-custom rounded-3xl border border-border-custom bg-surface py-3.5"
      dir={isAr ? 'rtl' : 'ltr'}
      id="stats-grid"
    >
      {stats.map(({ value, label }) => (
        <div key={label} className="source-text flex items-center justify-center gap-2.5">
          <dt className="order-2 text-xs text-text-secondary">{label}</dt>
          <dd className="text-xl font-bold text-primary" dir="ltr">{value}</dd>
        </div>
      ))}
    </dl>
  );
};
