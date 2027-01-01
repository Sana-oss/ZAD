import React from 'react';
import { useApp } from '../context/AppContext';
import { ensureNativeNotificationPermission } from '../services/nativeNotificationService';
import { Row, Switch } from './Controls';

interface Props {
  id: string;
  name: string;
  value: { on: boolean; time: string };
  onChange: (change: Partial<{ on: boolean; time: string }>) => void;
}

/** A daily reminder: whether, and at what hour. */
export const TimedReminder: React.FC<Props> = ({ id, name, value: { on, time }, onChange }) => {
  const isAr = useApp().settings.language === 'ar';
  return (
    <Row title={name}>
      <div className="flex shrink-0 items-center gap-3">
        {on && (
          <input
            type="time"
            id={`time-${id}`}
            value={time}
            onChange={(e) => e.target.value && onChange({ time: e.target.value })}
            aria-label={isAr ? `وقت تذكير ${name}` : `Time of the ${name} reminder`}
            className="rounded-xl bg-surface-muted px-2.5 py-1.5 text-sm font-semibold tabular-nums text-text-primary [&::-webkit-calendar-picker-indicator]:hidden"
          />
        )}
        <Switch
          id={`switch-${id}`}
          label={name}
          on={on}
          onChange={async (next) => onChange({ on: next && (await ensureNativeNotificationPermission()) })}
        />
      </div>
    </Row>
  );
};

export const KhatmaReminder: React.FC = () => {
  const { settings, updateSettings } = useApp();
  return (
    <TimedReminder
      id="khatma"
      name={settings.language === 'ar' ? 'تذكير الورد' : 'Portion reminder'}
      value={settings.khatmaReminder}
      onChange={(change) => updateSettings({ khatmaReminder: { ...settings.khatmaReminder, ...change } })}
    />
  );
};
