/**
 * Arabic counted noun after a number: 3–10 (and 103–110, ...) take the plural,
 * everything else from 11 up takes the singular. E.g. 7 آيات, 286 آية, 109 آيات.
 */
export const arabicCountNoun = (count: number, singular: string, plural: string): string => {
  const rem = count % 100;
  return rem >= 3 && rem <= 10 ? plural : singular;
};

export const versesLabelAr = (count: number): string =>
  `${count} ${arabicCountNoun(count, 'آية', 'آيات')}`;
