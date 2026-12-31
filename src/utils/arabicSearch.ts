/**
 * Folds a text for searching only (never for display): drops Arabic marks and
 * tatweel, unifies alef/ya/ta-marbuta forms and Latin case and accents.
 */
export const foldForSearch = (text: string): string =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036F\u0610-\u061A\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/\u0671/g, '\u0627') // alef wasla
    .replace(/\u0649/g, '\u064A') // alef maqsura
    .replace(/\u0629/g, '\u0647') // ta marbuta
    .replace(/[\u2018\u2019\u02BB\u02BC\u02BE\u02BF]/g, "'")
    .toLowerCase();
