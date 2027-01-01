import React, { useState } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { dhikrAttribution, sourceLine } from '../../services/content/attribution';
import { MAX_OWN_LENGTH, MAX_TARGET, addOwn, parseTarget, removeOwn, type Tasbih } from '../../services/tasbih';
import type { Dhikr } from '../../types';
import { Card, Segmented } from '../Controls';

const FIELD =
  'min-w-0 flex-1 rounded-xl border border-border-custom bg-surface px-3.5 py-2.5 text-base text-text-primary focus:border-primary focus:outline-none';
const ADD =
  'shrink-0 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover active-press disabled:opacity-40';
/** The choice of a number typed below. */
const OTHER = -1;

interface Props {
  tasbih: Tasbih;
  published: Dhikr[];
  onChange: React.Dispatch<React.SetStateAction<Tasbih>>;
  onDone: () => void;
}

/** What to count, and to how many. */
export const TasbihChoice: React.FC<Props> = ({ tasbih, published, onChange, onDone }) => {
  const isAr = useApp().settings.language === 'ar';
  const { target } = tasbih;
  const isOther = ![0, 33, 100].includes(target);
  const [other, setOther] = useState(isOther);
  const [typed, setTyped] = useState(isOther ? String(target) : '');
  const [text, setText] = useState('');
  const number = parseTarget(typed);

  const chooseTarget = (value: number) => {
    setOther(value === OTHER);
    if (value !== OTHER) onChange((t) => ({ ...t, target: value }));
  };
  const choose = (id: string) => {
    onChange((t) => ({ ...t, chosen: id }));
    onDone();
  };
  const remove = (id: string) => {
    if (window.confirm(isAr ? 'هل تحذف هذا الذكر وعدده؟' : 'Delete this dhikr and its count?'))
      onChange((t) => removeOwn(t, id, published[0].id));
  };

  const option = (id: string, label: string, note?: string) => (
    <button
      onClick={() => choose(id)}
      aria-pressed={tasbih.chosen === id}
      className="flex min-w-0 flex-1 items-center gap-3 py-3 text-start"
      data-dhikr={id}
    >
      <span
        className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${
          tasbih.chosen === id ? 'bg-primary text-white' : 'border border-text-secondary/50'
        }`}
      >
        {tasbih.chosen === id && <Check className="h-3.5 w-3.5" />}
      </span>
      <span className="min-w-0">
        <span className="block break-words text-base font-semibold text-text-primary" dir="auto">{label}</span>
        {note && <span className="block text-xs text-text-secondary">{note}</span>}
      </span>
    </button>
  );

  return (
    <div className="space-y-4 py-4" id="tasbih-choice">
      <Card title={isAr ? 'العدد' : 'Target'} id="tasbih-target">
        <Segmented
          label={isAr ? 'العدد' : 'Target'}
          options={[
            { value: 33, label: '33' },
            { value: 100, label: '100' },
            { value: OTHER, label: isAr ? 'رقم آخر' : 'Other' },
            { value: 0, label: isAr ? 'مفتوح' : 'None' },
          ]}
          value={other ? OTHER : target}
          onChange={chooseTarget}
        />
        {other && (
          <form
            className="mt-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (number) onChange((t) => ({ ...t, target: number }));
              if (number) onDone();
            }}
          >
            <div className="flex gap-2">
              <input
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                inputMode="numeric"
                maxLength={4}
                className={FIELD}
                placeholder={isAr ? 'اكتب العدد' : 'Type the number'}
                aria-label={isAr ? 'العدد' : 'Target'}
                id="input-tasbih-target"
              />
              <button type="submit" disabled={!number} className={ADD} id="btn-tasbih-target">
                {isAr ? 'اعتماد' : 'Set'}
              </button>
            </div>
            {typed.trim() && !number && (
              <p className="mt-1.5 text-xs text-text-secondary" role="alert">
                {isAr ? `اكتب رقمًا من 1 إلى ${MAX_TARGET}` : `Type a number from 1 to ${MAX_TARGET}`}
              </p>
            )}
          </form>
        )}
      </Card>

      <Card title={isAr ? 'الذكر' : 'Dhikr'} id="tasbih-dhikr">
        <ul className="divide-y divide-border-custom/60">
          {tasbih.own.map((d) => (
            <li key={d.id} className="flex items-center">
              {option(d.id, d.text, isAr ? 'كتبته بنفسك' : 'Written by you')}
              <button
                onClick={() => remove(d.id)}
                className="shrink-0 rounded-full p-2.5 text-text-secondary hover:bg-surface-muted active-press"
                aria-label={isAr ? `حذف: ${d.text}` : `Delete: ${d.text}`}
              >
                <Trash2 className="h-5 w-5" />
              </button>
            </li>
          ))}
          {published.map((d) => (
            <li key={d.id} className="flex">
              {option(d.id, d.text, sourceLine(dhikrAttribution(d), isAr ? 'ar' : 'en'))}
            </li>
          ))}
        </ul>
        <form
          className="mt-2 flex gap-2 border-t border-border-custom/60 pt-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim()) return;
            onChange((t) => addOwn(t, text, `own-${Date.now()}`));
            onDone();
          }}
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={MAX_OWN_LENGTH}
            dir="auto"
            className={FIELD}
            placeholder={isAr ? 'اكتب ذكرًا آخر' : 'Write another dhikr'}
            aria-label={isAr ? 'ذكر آخر' : 'Another dhikr'}
            id="input-tasbih-own"
          />
          <button type="submit" disabled={!text.trim()} className={ADD} id="btn-tasbih-own">
            {isAr ? 'إضافة' : 'Add'}
          </button>
        </form>
      </Card>
    </div>
  );
};
