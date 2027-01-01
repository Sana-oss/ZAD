import React from 'react';
import { Check } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { adhkarDay } from '../../services/adhkarDay';
import { finishPortion, type Portion } from '../../services/khatma';

/** Below a page of the portion: how far along it is, and the end of it. */
export const PortionBar: React.FC<{ page: number; portion: Portion }> = ({ page, portion }) => {
  const { settings, updateSettings, setActiveTab } = useApp();
  const isAr = settings.language === 'ar';
  const total = portion.to - portion.from + 1;
  const index = page - portion.from + 1;

  const finish = () => {
    updateSettings({ khatma: finishPortion(settings.khatma!, adhkarDay()) });
    setActiveTab('home');
  };

  return (
    <div className="source-text mt-5 w-full rounded-2xl bg-surface-muted p-4" id="portion-bar" dir={isAr ? 'rtl' : 'ltr'}>
      <p className="text-center text-xs text-text-secondary">
        {isAr ? `وردك من الختمة: ${index} من ${total}` : `Your portion: ${index} of ${total}`}
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface">
        <div className="h-full rounded-full bg-primary" style={{ width: `${(index / total) * 100}%` }} />
      </div>
      {page === portion.to && (
        <button
          onClick={finish}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover active-press"
          id="btn-finish-portion-here"
        >
          <Check className="h-4 w-4" />
          {isAr ? 'أتممت الورد' : 'Portion finished'}
        </button>
      )}
    </div>
  );
};
