/**
 * Arabic counted noun after a number: 3–10 (and 103–110, ...) take the plural,
 * everything else from 11 up takes the singular. E.g. 7 آيات, 286 آية, 109 آيات.
 */
export const arabicCountNoun = (count: number, singular: string, plural: string): string => {
  const rem = count % 100;
  return rem >= 3 && rem <= 10 ? plural : singular;
};

/** With the numbers one and two said by the noun itself: صفحة واحدة، صفحتان، 3 صفحات، 20 صفحة. */
export const pagesLabelAr = (count: number): string =>
  count === 1 ? 'صفحة واحدة' : count === 2 ? 'صفحتان' : `${count} ${arabicCountNoun(count, 'صفحة', 'صفحات')}`;

export const versesLabelAr = (count: number): string =>
  `${count} ${arabicCountNoun(count, 'آية', 'آيات')}`;
