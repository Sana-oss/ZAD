/**
 * Quote Service
 *
 * Fetches quotes from free external APIs (verified alive + CORS-enabled),
 * backed by a rolling localStorage cache, share-count tracking, and short
 * hadiths from HadeethEnc.com, which also serve offline.
 *
 * Live source chain (2026-08 verified):
 *   1. Stoic Quotes  — https://stoic-quotes.com/api/quote        (CORS: *)
 *   2. DummyJSON     — https://dummyjson.com/quotes/random       (CORS: origin echo)
 *   3. Adviceslip    — https://api.adviceslip.com/advice         (CORS: *)
 *   4. Local pool (hydrated in bulk from dummyjson /quotes, up to 200 kept)
 *   5. HadeethEnc hadiths (this feature intentionally excludes Quran text)
 *
 * NOTE: api.quotable.io is DEAD (DNS no longer resolves) and was removed.
 * zenquotes.io / affirmations.dev work but send no CORS headers, so they are
 * unusable from the browser and were skipped.
 */

import { Hadith, HadithLanguage } from '../types';
import { hadithService } from './HadithService';
import { foldForSearch } from '../utils/arabicSearch';

export interface Quote {
  id: string;
  text: string;
  author?: string;
  source?: string;
  category?: string;
  /** Set for hadiths: shown and shared whole, with grade, takhrij and source. */
  hadith?: Hadith;
}

export interface ShareStat {
  quote: Quote;
  count: number;
}

/** Classifies a quote by scripture status so ornamentation stays appropriate. */
export type ScriptureType = 'quran' | 'hadith' | null;

export function getScriptureType(quote: Quote): ScriptureType {
  const src = quote.source || '';
  // Keyed on the citation only — an "Allah" author alone must not imply
  // Quran, otherwise hadith qudsi would be misclassified.
  if (/^surah|quran/i.test(src)) return 'quran';
  if (quote.hadith) return 'hadith';
  return null;
}

const CACHE_KEY = 'islamic_quotes_cache';
const FAVORITES_KEY = 'favorite_quotes';
const SHARE_STATS_KEY = 'zad_quote_share_stats';
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours
const FETCH_TIMEOUT = 8000;

interface CachePayload {
  pool: Quote[];
  fetchedAt: number;
  hydratedAt?: number;
  lastQuoteId?: string;
}

const MAX_POOL = 1700;

/**
 * Faith-sensitivity filter — this feature must not carry content belonging
 * to religions other than Islam. Authors listed are religious authorities/
 * figures of other traditions; terms are unambiguous markers of other
 * scriptures/practices appearing inside quote text.
 */
const EXCLUDED_FAITH_AUTHORS_RE =
  /(confucius|dalai ?lama|mother teresa|c\.?\s?s\.? lewis|\bmartin luther\b(?! king)|francis chan|john stott|ruth graham|billy graham|franklin graham|pope \w+|buddha|bodhidharma|lao[- ]?tzu|guru nanak|ramakrishna|prabhupada|yogananda|thich nhat|shunryu suzuki|rabbi [\w']+)/i;

const EXCLUDED_FAITH_TERMS_RE =
  /\b(buddha|buddhism|buddhist|bodhisattva|dharma|nirvana|karma|reincarnat(?:e|ion)|confucius|confucian|taoism|tao te ching|the tao\b|zen\b|zazen|bible|biblical|gospel|jesus|christ\b|christian(?:ity)?|catholic(?:ism)?|protestant|orthodox church|church(?:es|goer)?|cathedral|chapel|priest(?:hood)?|pastor\b|monk(?:s)?\b|monastic|monastery|nun\b|convent|clergyman|holy spirit|old testament|new testament|psalm(?:s)?\b|torah|talmud|judaism|jewish law|synagogue|shabbat|kosher|vedas?\b|upanishad|bhagavad|gita\b|krishna|vishnu|shiva|hindu(?:ism)?|moksha|samsara|guru granth|gurdwara|zoroastrian|ahura mazda)\b/i;

/** Longer hadiths are left to the hadith section: they are never shortened to fit. */
const MAX_HADITH_LENGTH = 320;

/** Ids of the hand-typed hadiths this feature had before HadeethEnc. */
const isLegacyHadithId = (id: string) => id.startsWith('islamic_');

const toQuote = (hadith: Hadith): Quote => ({
  id: `hadith_${hadith.id}`,
  text: hadith.text.hadeeth,
  source: hadith.text.takhrij,
  hadith,
});

class QuoteService {
  private static cache: CachePayload | null = null;

  private static loadCache(): CachePayload {
    if (QuoteService.cache) return QuoteService.cache;
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CachePayload;
        if (Date.now() - parsed.fetchedAt < CACHE_DURATION) {
          QuoteService.cache = parsed;
          return parsed;
        }
      }
    } catch {
      // corrupted cache — reset below
    }
    QuoteService.cache = { pool: [], fetchedAt: Date.now() };
    return QuoteService.cache;
  }

  private static saveCache(): void {
    if (!QuoteService.cache) return;
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(QuoteService.cache));
    } catch {
      // storage full / unavailable: fail silently
    }
  }

  private static rememberQuote(quote: Quote): void {
    if (!QuoteService.isFaithAppropriate(quote)) return;
    const cache = QuoteService.loadCache();
    if (!cache.pool.some((q) => q.id === quote.id)) {
      cache.pool.push(quote);
      if (cache.pool.length > MAX_POOL) cache.pool.shift();
    }
    cache.lastQuoteId = quote.id;
    QuoteService.saveCache();
  }

  private static fetchWithTimeout(url: string): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT);
    return fetch(url, { signal: controller.signal }).finally(() =>
      clearTimeout(timer)
    );
  }

  /** True when a quote carries no other-faith religious content. */
  private static isFaithAppropriate(q: Quote): boolean {
    return (
      !EXCLUDED_FAITH_AUTHORS_RE.test(q.author ?? '') &&
      !EXCLUDED_FAITH_TERMS_RE.test(`${q.author ?? ''} ${q.text}`)
    );
  }

  /**
   * Strips internal/API branding (e.g. "DummyJSON") before a quote reaches
   * the UI — covers both freshly fetched and legacy cached entries.
   */
  private static presentable(q: Quote): Quote {
    const INTERNAL_SOURCES = new Set(['DummyJSON']);
    return q.source && INTERNAL_SOURCES.has(q.source)
      ? { ...q, source: undefined }
      : q;
  }

  /**
   * Fetch a random quote from the live source chain, degrading gracefully:
   * Stoic Quotes → DummyJSON → Adviceslip → local pool → HadeethEnc.
   */
  static async getRandomQuote(language: HadithLanguage): Promise<Quote> {
    const stoic = await this.fetchFromStoicQuotes();
    if (stoic) {
      this.rememberQuote(stoic);
      return this.presentable(stoic);
    }

    const dummy = await this.fetchFromDummyJson();
    if (dummy) {
      this.rememberQuote(dummy);
      return this.presentable(dummy);
    }

    const adviceslip = await this.fetchFromAdviceslip();
    if (adviceslip) {
      this.rememberQuote(adviceslip);
      return this.presentable(adviceslip);
    }

    // Offline / all APIs failed: serve from local pool without repeating,
    // then fall back to the bundled hadiths. Quranic and other-faith
    // content are excluded by design from this feature.
    const cache = this.loadCache();
    const pool = cache.pool.filter(
      (q) =>
        q.id !== cache.lastQuoteId &&
        getScriptureType(q) !== 'quran' &&
        this.isFaithAppropriate(q)
    );
    if (pool.length > 0) {
      return this.presentable(pool[Math.floor(Math.random() * pool.length)]);
    }
    return this.getRandomHadith(language);
  }

  /**
   * Stoic Quotes API — free, no key, CORS enabled.
   * https://stoic-quotes.com/
   */
  static async fetchFromStoicQuotes(): Promise<Quote | null> {
    try {
      const response = await this.fetchWithTimeout(
        'https://stoic-quotes.com/api/quote'
      );
      if (!response.ok) return null;
      const data = await response.json();
      if (!data?.text) return null;
      return {
        id: `sq_${this.hashCode(data.text)}`,
        text: data.text,
        author: data.author || 'A Stoic philosopher',
        source: 'Stoic Quotes',
        category: 'wisdom',
      };
    } catch (error) {
      console.error('Stoic Quotes API error:', error);
      return null;
    }
  }

  /**
   * DummyJSON Quotes API — free, no key, CORS enabled.
   * https://dummyjson.com/docs/quotes
   */
  static async fetchFromDummyJson(): Promise<Quote | null> {
    try {
      const response = await this.fetchWithTimeout(
        'https://dummyjson.com/quotes/random'
      );
      if (!response.ok) return null;
      const data = await response.json();
      if (!data?.quote) return null;
      return {
        id: `dj_${data.id}`,
        text: data.quote,
        author: data.author,
        category: 'wisdom',
      };
    } catch (error) {
      console.error('DummyJSON API error:', error);
      return null;
    }
  }

  /**
   * One-shot bulk hydration of the local pool from DummyJSON's full list
   * (~145 quotes incl. Rumi & co). Runs at most once per 24h; afterwards the
   * pool serves browse/search offline with zero network calls.
   */
  static async refreshRemotePool(): Promise<void> {
    const now = Date.now();
    const cache = this.loadCache();
    if (cache.hydratedAt && now - cache.hydratedAt < CACHE_DURATION) return;

    try {
      const response = await this.fetchWithTimeout(
        'https://dummyjson.com/quotes?limit=1500'
      );
      if (!response.ok) return;
      const data = await response.json();

      for (const q of data.quotes ?? []) {
        if (!q?.quote) continue;
        const mapped: Quote = {
          id: `dj_${q.id}`,
          text: q.quote,
          author: q.author,
          category: 'wisdom',
        };
        // Faith filter + dedupe at ingestion.
        if (
          !this.isFaithAppropriate(mapped) ||
          cache.pool.some((p) => p.id === mapped.id)
        ) {
          continue;
        }
        cache.pool.push(mapped);
      }
      while (cache.pool.length > MAX_POOL) cache.pool.shift();

      cache.hydratedAt = now;
      this.saveCache();
    } catch (error) {
      console.error('Remote pool hydration failed:', error);
    }
  }

  /**
   * Adviceslip API — simple fallback, no auth.
   * https://api.adviceslip.com/
   */
  static async fetchFromAdviceslip(): Promise<Quote | null> {
    try {
      // Cache-buster so the endpoint returns varied advice per call.
      const response = await fetch(
        `https://api.adviceslip.com/advice?random=${Date.now()}`
      );
      const data = await response.json();
      const advice: string = data.slip?.advice || data.slip;
      if (!advice) throw new Error('Empty adviceslip response');

      return {
        id: data.slip_id ? String(data.slip_id) : `as_${this.hashCode(advice)}`,
        text: advice,
        source: 'Adviceslip',
        category: 'inspirational',
      };
    } catch (error) {
      console.error('Adviceslip API error:', error);
      return null;
    }
  }

  /** Short hadiths, complete as published. */
  static async getHadithQuotes(language: HadithLanguage): Promise<Quote[]> {
    return (await hadithService.getHadiths(language))
      .filter((h) => h.text.hadeeth.length <= MAX_HADITH_LENGTH)
      .map(toQuote);
  }

  static async getRandomHadith(language: HadithLanguage): Promise<Quote> {
    const quotes = await this.getHadithQuotes(language);
    return quotes[Math.floor(Math.random() * quotes.length)];
  }

  /** Hadiths plus the cached remote pool; other-faith content is excluded. */
  static async getLocalQuotes(language: HadithLanguage): Promise<Quote[]> {
    const hadiths = await this.getHadithQuotes(language).catch(() => []);
    const remote = this.loadCache().pool.filter(
      (q) =>
        !isLegacyHadithId(q.id) &&
        getScriptureType(q) === null &&
        this.isFaithAppropriate(q)
    );
    return [...hadiths, ...remote.map((q) => this.presentable(q))];
  }

  /** Every word of the query must appear, ignoring Arabic diacritics and case. */
  static async searchQuotes(query: string, language: HadithLanguage): Promise<Quote[]> {
    await this.refreshRemotePool();
    const words = foldForSearch(query).split(/\s+/).filter(Boolean);
    return (await this.getLocalQuotes(language)).filter((q) => {
      const text = foldForSearch(`${q.text}\n${q.author ?? ''}`);
      return words.every((w) => text.includes(w));
    });
  }

  // ---------- Favorites ----------

  static getFavorites(): string[] {
    try {
      const saved = localStorage.getItem(FAVORITES_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  }

  static setFavorites(ids: string[]): void {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
  }

  // ---------- Share tracking ----------

  static getShareStats(): ShareStat[] {
    try {
      const raw = localStorage.getItem(SHARE_STATS_KEY);
      if (!raw) return [];
      const stats = Object.values(JSON.parse(raw) as Record<string, ShareStat>);
      return stats
        .filter(
          (s) =>
            !isLegacyHadithId(s.quote.id) &&
            getScriptureType(s.quote) !== 'quran' &&
            QuoteService.isFaithAppropriate(s.quote)
        )
        .sort((a, b) => b.count - a.count);
    } catch {
      return [];
    }
  }

  static trackShare(quote: Quote): void {
    // A stored copy of a hadith would go stale when its version changes.
    if (quote.hadith) return;
    try {
      const raw = localStorage.getItem(SHARE_STATS_KEY);
      const stats = raw ? (JSON.parse(raw) as Record<string, ShareStat>) : {};
      const existing = stats[quote.id];
      stats[quote.id] = {
        quote,
        count: (existing?.count || 0) + 1,
      };
      localStorage.setItem(SHARE_STATS_KEY, JSON.stringify(stats));
    } catch (error) {
      console.error('Failed to track share:', error);
    }
  }

  private static hashCode(text: string): number {
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = (Math.imul(31, hash) + text.charCodeAt(i)) | 0;
    }
    return Math.abs(hash);
  }
}

// All members are static; expose the class itself under the conventional
// lowercase alias so call sites read `quoteService.getRandomQuote()`.
export const quoteService = QuoteService;

export type { QuoteService };
