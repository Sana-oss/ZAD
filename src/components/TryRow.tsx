import React from 'react';
import { useApp } from '../context/AppContext';
import { Row } from './Controls';

/** A button that sends a sample notification, and what came of it. */
export const TryRow: React.FC<{
  id: string;
  title: string;
  note: string;
  status: 'idle' | 'scheduled' | 'denied' | 'error';
  onTry: () => void;
}> = ({ id, title, note, status, onTry }) => {
  const isAr = useApp().settings.language === 'ar';
  return (
    <div>
      <Row title={title} note={note}>
        <button
          onClick={onTry}
          className="source-text shrink-0 rounded-xl bg-surface-muted px-4 py-2 text-xs font-bold text-primary transition-colors hover:bg-primary/10 active-press dark:text-text-primary"
          id={id}
        >
          {isAr ? 'إرسال' : 'Send'}
        </button>
      </Row>
      {status !== 'idle' && (
        <p className="source-text pb-3 text-xs text-text-secondary" role="status">
          {status === 'scheduled' &&
            (isAr ? 'تمت الجدولة. يصلك بعد دقيقة حتى لو أغلقت التطبيق.' : 'Scheduled. It arrives in a minute, even with the app closed.')}
          {status === 'denied' &&
            (isAr ? 'إذن الإشعارات غير ممنوح. فعّله من إعدادات الهاتف.' : 'Notifications are not allowed. Allow them in the phone settings.')}
          {status === 'error' && (isAr ? 'تعذّرت جدولة الإشعار التجريبي.' : 'The sample could not be scheduled.')}
        </p>
      )}
    </div>
  );
};
