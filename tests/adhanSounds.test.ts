import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ADHAN_TYPES, MUEZZINS, adhanChoice, adhanFile, fajrChoice } from '../src/data/adhanSounds';
import { RECITERS, everyAyahVerseUrl } from '../src/services/quranAudio';

const hash = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');

test('every muezzin has the adhan and its parts, the same on the website and in the app', () => {
  const seen = new Set<string>();
  for (const { id } of MUEZZINS) {
    for (const type of ADHAN_TYPES) {
      const file = adhanFile({ soundOption: id, type: type.id, volume: 80 });
      const sum = hash(`public/sounds/${file}.mp3`);
      assert.equal(hash(`android/app/src/main/res/raw/${file}.mp3`), sum, `${file}`);
      seen.add(sum);
    }
  }
  assert.equal(seen.size, MUEZZINS.length * 3);
  assert.ok(existsSync('android/app/src/main/res/raw/silence.mp3'));
  // The Android app has only those of res/raw.
  for (const file of readdirSync('public/sounds')) {
    assert.equal(hash(`android/app/src/main/res/raw/${file}`), hash(`public/sounds/${file}`), file);
  }
});

test('choices of older versions keep their meaning', () => {
  const of = (soundOption: string) => adhanChoice({ type: 'call', soundOption, volume: 50 });
  assert.equal(of('none').soundOption, 'silent');
  assert.equal(of('default').soundOption, 'makkah');
  assert.equal(of('gone').soundOption, 'makkah');
  assert.equal(adhanFile(of('madinah')), 'madinah_call');
  assert.equal(adhanFile(of('vibration')), null);
  assert.equal(adhanFile(adhanChoice()), 'makkah');
});

test('Fajr has its own adhan, unless only the takbeers, a quiet alert or the same one is chosen', () => {
  const at = (soundOption: string, type: 'full_adhan' | 'call' | 'takbeer', sameAtFajr?: boolean) =>
    adhanFile(fajrChoice({ type, soundOption, volume: 50, sameAtFajr }));
  assert.equal(at('makkah', 'full_adhan'), 'fajr');
  assert.equal(at('makkah', 'call'), 'fajr_call');
  assert.equal(at('makkah', 'takbeer'), 'makkah_takbeer');
  assert.equal(at('makkah', 'call', true), 'makkah_call');
  assert.equal(at('silent', 'full_adhan'), null);
  for (const file of ['fajr', 'fajr_call']) {
    assert.equal(hash(`android/app/src/main/res/raw/${file}.mp3`), hash(`public/sounds/${file}.mp3`));
  }
});

test('reciters are distinct, and an unknown one falls back to the first', () => {
  assert.equal(new Set(RECITERS.map((r) => r.id)).size, RECITERS.length);
  // The closed list shows the name alone.
  assert.equal(new Set(RECITERS.map((r) => r.nameAr)).size, RECITERS.length);
  assert.equal(new Set(RECITERS.map((r) => r.dir)).size, RECITERS.length);
  assert.equal(everyAyahVerseUrl(2, 255, 'husary'), 'https://everyayah.com/data/Husary_128kbps/002255.mp3');
  assert.equal(everyAyahVerseUrl(2, 255, 'gone'), everyAyahVerseUrl(2, 255));
});
