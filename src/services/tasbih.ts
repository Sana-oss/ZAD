/**
 * The free tasbih counter. A count runs on until it is reset, and the target
 * only divides it into rounds: another target never loses the count.
 */

export interface Tasbih {
  /** Id of the chosen dhikr: a published one or one of `own`. */
  chosen: string;
  /** Length of a round, or 0 to count without one. */
  target: number;
  vibrate: boolean;
  /** Counted since the last reset, for each dhikr. */
  counts: Record<string, number>;
  /** Counted on `day`, for each dhikr. The day turns at 3 a.m., see adhkarDay.ts */
  day: string;
  totals: Record<string, number>;
  /** Adhkar the user wrote. */
  own: { id: string; text: string }[];
}

export const MAX_TARGET = 9999;
export const MAX_OWN_LENGTH = 300;

const isCounts = (v: unknown): v is Record<string, number> =>
  !!v && typeof v === 'object' && Object.values(v).every((n) => Number.isInteger(n) && (n as number) >= 0);

/** The saved counter as far as it is sound, over the defaults. `published`: ids one can choose. */
export const readTasbih = (json: string | null, published: string[]): Tasbih => {
  let saved: Partial<Tasbih> = {};
  try {
    saved = JSON.parse(json ?? 'null') ?? {};
  } catch {
    // Damaged: begin anew.
  }
  const own = Array.isArray(saved.own)
    ? saved.own.filter((d) => typeof d?.id === 'string' && typeof d?.text === 'string')
    : [];
  const known = [...published, ...own.map((d) => d.id)];
  const { chosen, target } = saved;
  return {
    chosen: chosen && known.includes(chosen) ? chosen : published[0],
    target: Number.isInteger(target) && target! >= 0 && target! <= MAX_TARGET ? target! : 33,
    vibrate: saved.vibrate !== false,
    counts: isCounts(saved.counts) ? saved.counts : {},
    day: typeof saved.day === 'string' ? saved.day : '',
    totals: isCounts(saved.totals) ? saved.totals : {},
    own,
  };
};

export const countOf = (t: Tasbih): number => t.counts[t.chosen] ?? 0;
export const totalToday = (t: Tasbih, today: string): number => (t.day === today ? t.totals[t.chosen] ?? 0 : 0);

/** Counts one more, or takes one back with -1. */
export const add = (t: Tasbih, by: 1 | -1, today: string): Tasbih => {
  if (countOf(t) + by < 0) return t;
  return {
    ...t,
    counts: { ...t.counts, [t.chosen]: countOf(t) + by },
    day: today,
    // One taken back may have been counted yesterday.
    totals: { ...(t.day === today ? t.totals : {}), [t.chosen]: Math.max(0, totalToday(t, today) + by) },
  };
};

/** Back to zero. What was said today stays in the total of the day. */
export const reset = (t: Tasbih): Tasbih => ({ ...t, counts: { ...t.counts, [t.chosen]: 0 } });

/** Where the count stands: a full round shows as full until the next count. */
export const roundOf = ({ target }: Tasbih, count: number): { inRound: number; rounds: number } =>
  target === 0 || count === 0
    ? { inRound: count, rounds: 0 }
    : { inRound: ((count - 1) % target) + 1, rounds: Math.floor(count / target) };

export const endsRound = ({ target }: Tasbih, count: number): boolean =>
  target > 0 && count > 0 && count % target === 0;

/** Adds a dhikr of the user and chooses it. The same text twice is one dhikr. */
export const addOwn = (t: Tasbih, input: string, id: string): Tasbih => {
  const text = input.trim();
  if (!text) return t;
  const same = t.own.find((d) => d.text === text);
  return same ? { ...t, chosen: same.id } : { ...t, chosen: id, own: [...t.own, { id, text }] };
};

export const removeOwn = (t: Tasbih, id: string, fallback: string): Tasbih => {
  const { [id]: _count, ...counts } = t.counts;
  const { [id]: _total, ...totals } = t.totals;
  return { ...t, counts, totals, own: t.own.filter((d) => d.id !== id), chosen: t.chosen === id ? fallback : t.chosen };
};

/** A typed target in Western or Arabic digits, or null if it is none. */
export const parseTarget = (input: string): number | null => {
  const digits = input
    .trim()
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0));
  const n = /^\d+$/.test(digits) ? Number(digits) : 0;
  return n >= 1 && n <= MAX_TARGET ? n : null;
};
