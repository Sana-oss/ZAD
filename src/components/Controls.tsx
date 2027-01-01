import React from 'react';

/** A titled card, the building block of the settings. */
export const Card: React.FC<React.PropsWithChildren<{ title: string; id: string }>> = ({ title, id, children }) => (
  <section
    className="relative rounded-3xl border border-border-custom bg-surface p-5"
    aria-labelledby={`${id}-title`}
    id={id}
  >
    <h2 className="source-text mb-2 font-bold text-text-primary" id={`${id}-title`}>
      {title}
    </h2>
    {children}
  </section>
);

/** One setting: its name and note, then its control. */
export const Row: React.FC<React.PropsWithChildren<{ title: string; note?: string; id?: string }>> = ({
  title,
  note,
  id,
  children,
}) => (
  <div className="flex items-center justify-between gap-4 py-3" id={id}>
    <div className="source-text min-w-0">
      <p className="text-sm font-semibold text-text-primary">{title}</p>
      {note && <p className="text-xs text-text-secondary">{note}</p>}
    </div>
    {children}
  </div>
);

export const Switch: React.FC<{ id: string; label: string; on: boolean; onChange: (on: boolean) => void }> = ({
  id,
  label,
  on,
  onChange,
}) => (
  <button
    onClick={() => onChange(!on)}
    className={`flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors ${
      on ? 'justify-end bg-primary' : 'justify-start bg-text-secondary/30'
    }`}
    id={id}
    role="switch"
    aria-checked={on}
    aria-label={label}
  >
    <span className="h-6 w-6 rounded-full bg-white shadow-sm" />
  </button>
);

interface SegmentedProps<T extends string | number> {
  label: string;
  options: readonly { value: T; label: string; className?: string }[];
  value: T;
  onChange: (value: T) => void;
  id?: string;
}

/** One choice out of a few short ones. */
export const Segmented = <T extends string | number>({ label, options, value, onChange, id }: SegmentedProps<T>) => (
  <div className="flex rounded-xl bg-surface-muted p-1" role="group" aria-label={label} id={id}>
    {options.map((o) => (
      <button
        key={o.value}
        onClick={() => onChange(o.value)}
        aria-pressed={o.value === value}
        className={`source-text flex-1 rounded-lg px-2 py-1.5 text-xs transition-colors ${
          o.value === value
            ? 'bg-surface font-bold text-primary shadow-sm dark:text-white'
            : 'text-text-secondary hover:text-text-primary'
        } ${o.className ?? ''}`}
      >
        {o.label}
      </button>
    ))}
  </div>
);
