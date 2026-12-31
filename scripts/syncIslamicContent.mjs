#!/usr/bin/env node
/**
 * Downloads the bundled Quran translations / tafsirs (QuranEnc.com) and the
 * hadith encyclopedia (HadeethEnc.com), and records their versions in
 * src/data/content-manifest.json.
 *
 *   npm run content:sync              download everything whose version changed
 *   npm run content:sync -- --force   download everything again
 *   npm run content:check             fail (exit 1) when a newer version exists
 *   npm run content:check -- --allow-offline
 *                                     only warn when the sites are unreachable
 *
 * The texts are stored exactly as published. Never edit the generated files:
 * the manifest keeps a SHA-256 of each one and `content:check` verifies it.
 *
 * Docs: https://quranenc.com/en/home/api  https://hadeethenc.com/en/api-docs
 * Needs Node 22.5+ (node:sqlite).
 */
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';

/* --------------------------- what we bundle --------------------------- */

// To bundle another text, add its QuranEnc key here and run content:sync.
const QURAN_TEXTS = [
  { key: 'english_saheeh', kind: 'translation', language: 'en' },
  { key: 'english_rwwad', kind: 'translation', language: 'en' },
  { key: 'arabic_moyassar', kind: 'tafsir', language: 'ar' },
  {
    key: 'arabic_mokhtasar',
    kind: 'tafsir',
    language: 'ar',
    // The site's English page of this Arabic text opens with a sentence that
    // belongs to its Turkish translation. Only the rest is a true credit.
    wrongPublisherText: 'Turkish Translation of Al-Mukhtasar in Interpreting the Noble Quran. ',
  },
  { key: 'arabic_seraj', kind: 'tafsir', language: 'ar' },
];
const HADITH_LANGUAGES = ['ar', 'en']; // 'ar' first: the others are chunked like it
const HADITHS_PER_CHUNK = 128;

const TOTAL_SURAS = 114;
const TOTAL_AYAT = 6236;

const QURANENC = 'https://quranenc.com';
const HADEETHENC = 'https://hadeethenc.com';
const QURAN_COM = 'https://api.quran.com/api/v4';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = join(ROOT, 'src', 'data');
const CONTENT_DIR = join(DATA_DIR, 'content');
const MANIFEST_PATH = join(DATA_DIR, 'content-manifest.json');

/* ------------------------------ helpers ------------------------------- */

class NetworkError extends Error {}

async function request(url, { attempts = 4 } = {}) {
  let last;
  for (let i = 0; i < attempts; i++) {
    if (i > 0) await new Promise((r) => setTimeout(r, 1500 * 2 ** (i - 1)));
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'content-sync/1.0' },
        signal: AbortSignal.timeout(120_000),
      });
      if (res.ok) return res;
      last = `HTTP ${res.status}`;
      if (res.status < 500 && res.status !== 429) break;
    } catch (err) {
      last = err.cause?.message ?? err.message;
    }
  }
  throw new NetworkError(`${url}: ${last}`);
}

const getJson = async (url) => (await request(url)).json();

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: limit }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i], i);
      }
    })
  );
  return out;
}

function compareVersions(a, b) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return Math.sign(d);
  }
  return 0;
}

const sha256 = (text) => createHash('sha256').update(text).digest('hex');

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

/** Writes a JSON file under src/data/content and returns its manifest entry. */
function writeContent(path, data) {
  const text = JSON.stringify(data) + '\n';
  const full = join(CONTENT_DIR, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, text);
  return { path, sha256: sha256(text) };
}

const decodeEntities = (s) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

/** Extracts the only file of a zip archive (the sites ship one database per zip). */
function unzipSingle(buf) {
  let eocd = buf.length - 22;
  while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd--;
  assert(eocd >= 0, 'Not a zip archive');
  assert(buf.readUInt16LE(eocd + 10) === 1, 'Expected exactly one file in the zip');
  const cd = buf.readUInt32LE(eocd + 16);
  assert(buf.readUInt32LE(cd) === 0x02014b50, 'Broken zip directory');
  const method = buf.readUInt16LE(cd + 10);
  const size = buf.readUInt32LE(cd + 20);
  const local = buf.readUInt32LE(cd + 42);
  const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
  const data = buf.subarray(start, start + size);
  if (method === 0) return data;
  assert(method === 8, `Unsupported zip method ${method}`);
  return inflateRawSync(data);
}

/* ------------------------------ QuranEnc ------------------------------ */

async function quranVersion(key) {
  const info = await getJson(`${QURANENC}/api/v1/translations/updates?key=${key}`);
  assert(info.version, `QuranEnc returned no version for ${key}`);
  return info;
}

/** Name and publisher, word for word as on the text's own QuranEnc page. */
async function quranPageInfo(key, wrongPublisherText = '') {
  const read = async (ui) => {
    const html = await (await request(`${QURANENC}/${ui}/browse/${key}`)).text();
    const scripts = html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g);
    for (const [, json] of scripts) {
      const data = JSON.parse(json);
      const book = (data['@graph'] ?? [data]).find((x) => x['@type'] === 'Book');
      if (book?.name && book.description) {
        return { name: decodeEntities(book.name), publisher: decodeEntities(book.description) };
      }
    }
    throw new Error(`No name/publisher found on the ${ui} page of ${key}`);
  };
  const [ar, en] = await Promise.all([read('ar'), read('en')]);
  return {
    name: { ar: ar.name, en: en.name },
    publisher: { ar: ar.publisher, en: en.publisher.replace(wrongPublisherText, '') },
  };
}

async function syncQuranText({ key, kind, language, wrongPublisherText }) {
  const before = await quranVersion(key);
  const page = await quranPageInfo(key, wrongPublisherText);
  const numbers = Array.from({ length: TOTAL_SURAS }, (_, i) => i + 1);

  // Read through the API: it is what the app itself uses for newer versions,
  // so bundled and updated texts always have the same form.
  const suras = await mapLimit(numbers, 6, async (n) => {
    const { result } = await getJson(`${QURANENC}/api/v1/translation/sura/${key}/${n}`);
    return result.map((aya, i) => {
      assert(Number(aya.sura) === n && Number(aya.aya) === i + 1, `${key} ${n}: ayat out of order`);
      return aya.footnotes ? [aya.translation, aya.footnotes] : [aya.translation];
    });
  });
  const total = suras.reduce((sum, s) => sum + s.length, 0);
  assert(total === TOTAL_AYAT, `${key}: expected ${TOTAL_AYAT} ayat, got ${total}`);

  const after = await quranVersion(key);
  assert(after.version === before.version, `${key} changed while downloading, run again`);

  const fetchedAt = new Date().toISOString();
  const file = writeContent(`quran/${key}.json`, { key, version: before.version, fetchedAt, suras });
  return {
    key,
    kind,
    language,
    direction: before.direction,
    ...page,
    version: before.version,
    lastUpdate: new Date(before.last_update * 1000).toISOString(),
    fetchedAt,
    sourceUrl: `${QURANENC}/en/browse/${key}`,
    file,
  };
}

/* ----------------------------- HadeethEnc ----------------------------- */

/** The version is published in the header of the CSV file. */
async function hadithVersion(lang) {
  const res = await request(`${HADEETHENC}/en/browse/download/${lang}/csv`);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let head = '';
  while (head.length < 2000) {
    const { value, done } = await reader.read();
    if (done) break;
    head += decoder.decode(value, { stream: true });
  }
  await reader.cancel().catch(() => {});
  const m = head.match(/# Last update: ([\d-]+ [\d:]+) \(v([\d.]+)\)/);
  assert(m, `No version in the HadeethEnc ${lang} CSV header`);
  return { lastUpdate: m[1], version: m[2] };
}

async function readHadithDatabase(lang) {
  const { DatabaseSync } = await import('node:sqlite');
  const res = await request(`${HADEETHENC}/en/browse/download/${lang}/sqlite`);
  const dir = mkdtempSync(join(tmpdir(), 'hadeethenc-'));
  const path = join(dir, `${lang}.sqlite`);
  try {
    writeFileSync(path, unzipSingle(Buffer.from(await res.arrayBuffer())));
    const db = new DatabaseSync(path, { readOnly: true });
    const rows = db.prepare('SELECT * FROM hadeeths').all();
    const categories = db.prepare('SELECT id, title, parent_id FROM categories').all();
    const links = db.prepare('SELECT category_id, hadeeth_id FROM category_hadeeth ORDER BY id').all();
    db.close();
    return { rows, categories, links };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const parseList = (json) => (json ? JSON.parse(json) : []);

async function syncHadith() {
  const versions = {};
  const dbs = {};
  for (const lang of HADITH_LANGUAGES) {
    versions[lang] = await hadithVersion(lang);
    dbs[lang] = await readHadithDatabase(lang);
    assert(dbs[lang].rows.length > 1000, `HadeethEnc ${lang}: suspiciously few hadiths`);
  }

  const categoriesOf = new Map();
  for (const l of dbs.ar.links) {
    const id = String(l.hadeeth_id);
    categoriesOf.set(id, [...(categoriesOf.get(id) ?? []), String(l.category_id)]);
  }

  // Every language uses the chunk of the Arabic original, so one chunk pair is
  // enough to show a hadith with its translation.
  const chunkOf = new Map(
    dbs.ar.rows.map((r, i) => [String(r.id), Math.floor(i / HADITHS_PER_CHUNK)])
  );
  const chunkCount = Math.ceil(dbs.ar.rows.length / HADITHS_PER_CHUNK);
  const fetchedAt = new Date().toISOString();

  rmSync(join(CONTENT_DIR, 'hadith'), { recursive: true, force: true });

  const languages = {};
  for (const lang of HADITH_LANGUAGES) {
    const chunks = Array.from({ length: chunkCount }, () => []);
    for (const r of dbs[lang].rows) {
      const id = String(r.id);
      const chunk = chunkOf.get(id);
      assert(chunk !== undefined, `HadeethEnc ${lang}: hadith ${id} has no Arabic original`);
      assert(r.title && r.hadeeth && r.explanation, `HadeethEnc ${lang}: hadith ${id} is incomplete`);
      const item = {
        id,
        title: r.title,
        hadeeth: r.hadeeth,
        explanation: r.explanation,
        hints: parseList(r.hints),
        grade: r.grade ?? '',
        attribution: r.attribution ?? '',
      };
      if (lang === 'ar') {
        item.words = parseList(r.words_meanings);
        item.reference = r.reference ?? '';
        item.categories = categoriesOf.get(id) ?? [];
      }
      chunks[chunk].push(item);
    }
    const { version, lastUpdate } = versions[lang];
    languages[lang] = {
      language: lang,
      direction: lang === 'ar' ? 'rtl' : 'ltr',
      version,
      lastUpdate,
      fetchedAt,
      count: dbs[lang].rows.length,
      sourceUrl: `${HADEETHENC}/${lang}/home`,
      files: chunks.map((items, i) =>
        writeContent(`hadith/${lang}/${String(i).padStart(2, '0')}.json`, items)
      ),
    };
  }

  const titles = Object.fromEntries(
    HADITH_LANGUAGES.map((l) => [l, new Map(dbs[l].categories.map((c) => [String(c.id), c.title]))])
  );
  const categories = dbs.ar.categories.map((c) => {
    const id = String(c.id);
    const title = {};
    for (const l of HADITH_LANGUAGES) if (titles[l].has(id)) title[l] = titles[l].get(id);
    return { id, parentId: c.parent_id ? String(c.parent_id) : null, title };
  });

  // Ids ascend, so the first id of every chunk is enough to find any hadith.
  const ids = dbs.ar.rows.map((r) => Number(r.id));
  assert(ids.every((id, i) => i === 0 || id > ids[i - 1]), 'HadeethEnc: ids are not in ascending order');
  const chunkStarts = ids.filter((_, i) => i % HADITHS_PER_CHUNK === 0);

  return {
    chunks: chunkCount,
    chunkStarts,
    categories: writeContent('hadith/categories.json', categories),
    languages,
  };
}

/* ------------------------------ commands ------------------------------ */

const readManifest = () =>
  existsSync(MANIFEST_PATH) ? JSON.parse(readFileSync(MANIFEST_PATH, 'utf8')) : null;

/** The latest published version of everything that is (or should be) bundled. */
async function listVersions(manifest) {
  const quran = await mapLimit(QURAN_TEXTS, 4, async (t) => ({
    id: `quran/${t.key}`,
    bundled: manifest?.quran.find((x) => x.key === t.key)?.version,
    latest: (await quranVersion(t.key)).version,
  }));
  const hadith = await mapLimit(HADITH_LANGUAGES, 2, async (lang) => ({
    id: `hadith/${lang}`,
    bundled: manifest?.hadith.languages[lang]?.version,
    latest: (await hadithVersion(lang)).version,
  }));
  return [...quran, ...hadith];
}

const isOutdated = (v) => !v.bundled || compareVersions(v.latest, v.bundled) > 0;

function verifyFiles(manifest) {
  const files = [
    manifest.mushaf.file,
    manifest.mushaf.searchFile,
    manifest.hisn.file,
    ...manifest.quran.map((q) => q.file),
    manifest.hadith.categories,
    ...Object.values(manifest.hadith.languages).flatMap((l) => l.files),
  ];
  const broken = files.filter(({ path, sha256: expected }) => {
    const full = join(CONTENT_DIR, path);
    return !existsSync(full) || sha256(readFileSync(full, 'utf8')) !== expected;
  });
  for (const f of broken) console.error(`✗ ${f.path} is missing or differs from the published text`);
  return broken.length === 0;
}

/**
 * src/data/adhkarSources.json quotes hadiths next to the adhkar. The quotes,
 * grades and references must stay word for word as published.
 */
function verifyAdhkar(manifest) {
  const hadiths = new Map(
    manifest.hadith.languages.ar.files
      .flatMap(({ path }) => JSON.parse(readFileSync(join(CONTENT_DIR, path), 'utf8')))
      .map((h) => [h.id, h])
  );
  const sources = JSON.parse(readFileSync(join(DATA_DIR, 'adhkarSources.json'), 'utf8'));
  const broken = Object.entries(sources).filter(([, s]) => {
    const h = hadiths.get(s.hadith);
    return !h || h.grade !== s.grade || h.attribution !== s.takhrij || !h.hadeeth.includes(s.text ?? '');
  });
  for (const [id, s] of broken) {
    console.error(`✗ adhkarSources.json: "${id}" does not match hadith ${s.hadith} any more`);
  }
  return broken.length === 0;
}

async function check({ allowOffline }) {
  const manifest = readManifest();
  assert(manifest, 'No content manifest. Run: npm run content:sync');
  if (!verifyFiles(manifest) || !verifyAdhkar(manifest)) return 1;

  let versions;
  try {
    versions = await listVersions(manifest);
  } catch (err) {
    if (!(err instanceof NetworkError)) throw err;
    if (allowOffline) {
      console.warn(`::warning::Could not check content versions: ${err.message}`);
      return 0;
    }
    console.error(`::error::Could not check content versions: ${err.message}`);
    return 2;
  }

  for (const v of versions) {
    console.log(`${isOutdated(v) ? '✗' : '✓'} ${v.id}  bundled ${v.bundled ?? '-'}  latest ${v.latest}`);
  }
  const outdated = versions.filter(isOutdated);
  if (outdated.length === 0) return 0;
  console.error(
    `::error::Newer content is available: ${outdated.map((v) => `${v.id} v${v.latest}`).join(', ')}. ` +
      'Run "npm run content:sync" and commit the result.'
  );
  return 1;
}

/** Letters only, without the spelling choices in which editions differ. */
const lettersOf = (text) => text.replace(/[^\u0621-\u063A\u0641-\u064A\u0671]/g, '').replace(/[\u0621-\u0627\u0671]/g, '');

/**
 * The Uthmani text with its pages and juz, from api.quran.com. It publishes no
 * version, so this runs only when the file is missing or with --force. Every
 * verse is compared with the Arabic text of QuranEnc before it is accepted.
 */
async function syncMushaf() {
  const { chapters } = await getJson(`${QURAN_COM}/chapters?language=ar`);
  assert(chapters.length === TOTAL_SURAS, `Quran.com: ${chapters.length} suras`);
  /** The verses in everyday spelling, only to search in; never displayed. */
  const searchable = [];
  const suras = await mapLimit(chapters, 6, async (c) => {
    const [{ verses }, { result }] = await Promise.all([
      getJson(`${QURAN_COM}/verses/by_chapter/${c.id}?language=ar&words=false&fields=text_qpc_hafs,text_imlaei_simple&per_page=300`),
      getJson(`${QURANENC}/api/v1/translation/sura/${QURAN_TEXTS[0].key}/${c.id}`),
    ]);
    assert(verses.length === c.verses_count && result.length === verses.length, `Quran.com: sura ${c.id} is incomplete`);
    searchable[c.id - 1] = verses.map((v) => v.text_imlaei_simple);
    assert(searchable[c.id - 1].every(Boolean), `Quran.com: sura ${c.id} has no searchable text`);
    return verses.map((v, i) => {
      assert(v.verse_key === `${c.id}:${i + 1}`, `Quran.com: unexpected verse ${v.verse_key}`);
      // The verse number is drawn by the app. Zero-width characters are not
      // part of the text. Tatweel stays: it carries some of the harakat.
      const text = v.text_qpc_hafs.replace(/[\s\u00A0]*[\u0660-\u0669]+$/, '').replace(/[\u200B-\u200D\uFEFF]/g, '');
      assert(lettersOf(text) === lettersOf(result[i].arabic_text), `${v.verse_key} differs between Quran.com and QuranEnc`);
      return [text, v.page_number, v.juz_number];
    });
  });
  assert(suras.flat().length === TOTAL_AYAT, `Quran.com: ${suras.flat().length} verses`);

  const data = {
    chapters: chapters.map((c) => ({
      id: c.id,
      nameSimple: c.name_simple,
      nameComplex: c.name_complex,
      nameArabic: c.name_arabic,
      versesCount: c.verses_count,
      revelationPlace: c.revelation_place,
      revelationOrder: c.revelation_order,
      bismillahPre: c.bismillah_pre,
      translatedName: c.translated_name?.name || c.name_simple,
      pages: c.pages,
    })),
    suras,
  };
  return {
    sourceUrl: 'https://quran.com',
    fetchedAt: new Date().toISOString(),
    file: writeContent('quran/mushaf.json', data),
    searchFile: writeContent('quran/mushaf-search.json', searchable),
  };
}

async function sync({ force }) {
  const old = readManifest();
  const versions = await listVersions(old);
  const needs = (id) => force || isOutdated(versions.find((v) => v.id === id));

  // Quoted by hand from the published book, see README.md.
  const hisn = old?.hisn;
  let mushaf = old?.mushaf;
  if (force || !mushaf?.searchFile) {
    console.log('Downloading the Uthmani text …');
    mushaf = await syncMushaf();
  }

  const quran = [];
  for (const text of QURAN_TEXTS) {
    if (needs(`quran/${text.key}`)) {
      console.log(`Downloading ${text.key} …`);
      quran.push(await syncQuranText(text));
    } else {
      quran.push(old.quran.find((x) => x.key === text.key));
    }
  }

  let hadith = old?.hadith;
  if (HADITH_LANGUAGES.some((l) => needs(`hadith/${l}`))) {
    console.log('Downloading HadeethEnc …');
    hadith = await syncHadith();
  }

  writeFileSync(MANIFEST_PATH, JSON.stringify({ mushaf, hisn, quran, hadith }, null, 2) + '\n');
  for (const q of quran) console.log(`✓ ${q.key} v${q.version}`);
  for (const l of Object.values(hadith.languages)) {
    console.log(`✓ hadith/${l.language} v${l.version} (${l.count})`);
  }
  return verifyAdhkar({ hadith }) ? 0 : 1;
}

const args = new Set(process.argv.slice(2));
try {
  process.exitCode = args.has('--check')
    ? await check({ allowOffline: args.has('--allow-offline') })
    : await sync({ force: args.has('--force') });
} catch (err) {
  console.error(`::error::${err.message}`);
  process.exitCode = 1;
}
