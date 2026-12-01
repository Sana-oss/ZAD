/*
 * Generates every ZAD icon from a single vector definition.
 *
 * The mark is a Rub el Hizb (۞) — the eight-pointed seal used in the Quran to
 * mark each hizb. Two squares, one rotated 45°, unioned into an eight-pointed
 * star, with a circular counter and a gold centre dot.
 *
 * Outputs (all overwritten on every run):
 *   public/icons/*.png            PWA + maskable + apple-touch icons
 *   public/favicon.ico            multi-size favicon (16/32/48, PNG payloads)
 *   public/favicon.svg            scalable favicon
 *   android/.../mipmap-<density>/ic_launcher[_round|_foreground].png
 *   android/.../drawable-<config>/splash.png
 *   android/.../drawable-v24/ic_launcher_foreground.xml
 *
 * No image dependency: the rasterizer below is a supersampled, anti-aliased
 * scanline renderer writing PNGs through a tiny built-in encoder.
 */
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const ICONS_DIR = path.join(PUBLIC_DIR, 'icons');
const RES_DIR = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');

/* ------------------------------------------------------------------ */
/* Palette — kept in sync with src/index.css                             */
/* ------------------------------------------------------------------ */
const GREEN = [0x3a, 0x5a, 0x40, 255];
const CREAM = [0xf9, 0xf8, 0xf4, 255];
const WHITE = [255, 255, 255, 255];
const GOLD = [0xd4, 0xa0, 0x17, 255];

/* ------------------------------------------------------------------ */
/* Geometry                                                             */
/* ------------------------------------------------------------------ */
// Inner radius of the eight-pointed star, as a fraction of the outer radius:
// R / (√2 · cos 22.5°) ≈ 0.76537.  Holds because the star is the union of two
// congruent squares sharing a centre and a circumradius.
const INNER_RATIO = 1 / (Math.SQRT2 * Math.cos(Math.PI / 8));

const HOLE_RATIO = 0.3; // counter radius, relative to the star's outer radius
const DOT_RATIO = 0.12; // gold centre dot, relative to the star's outer radius

/** Point-in-rounded-box (box centred on the origin). */
function inRBox(dx, dy, half, rc) {
  const qx = Math.abs(dx) - (half - rc);
  const qy = Math.abs(dy) - (half - rc);
  if (qx > 0 && qy > 0) return qx * qx + qy * qy <= rc * rc;
  return qx <= rc && qy <= rc;
}

/** Point-in-eight-pointed-star. `dx,dy` are relative to the star's centre. */
function inStar(dx, dy, R) {
  const half = R / Math.SQRT2;
  if (inRBox(dx, dy, half, 0)) return true;
  // second square, rotated 45°
  return inRBox((dx + dy) / Math.SQRT2, (dx - dy) / Math.SQRT2, half, 0);
}

/**
 * Builds a shading function for a canvas of arbitrary aspect ratio.
 * The function receives pixel coordinates and the canvas size.
 *
 *  bg     – tile colour, or null for a transparent background
 *  ink    – colour of the star
 *  tile   – clip to a rounded square (transparent corners)
 *  round  – clip to a circle (legacy round launcher icon)
 *  detail – 'full' (counter + gold dot) | 'hole' (counter only) | 'solid'
 */
function makeShade({
  bg = GREEN,
  ink = WHITE,
  markR = 0.34,
  tile = false,
  tileRadius = 0.2,
  round = false,
  detail = 'full',
}) {
  return (px, py, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const min = Math.min(w, h);
    const dx = px - cx;
    const dy = py - cy;

    if (round) {
      if (dx * dx + dy * dy > (min / 2) * (min / 2)) return null;
    } else if (tile) {
      if (!inRBox(dx, dy, min / 2, min * tileRadius)) return null;
    }

    const R = min * markR;
    if (inStar(dx, dy, R)) {
      const d2 = dx * dx + dy * dy;
      if (detail !== 'solid' && d2 <= (R * HOLE_RATIO) ** 2) {
        if (detail === 'full' && d2 <= (R * DOT_RATIO) ** 2) return GOLD;
        return bg; // counter punches through to the tile
      }
      return ink;
    }
    return bg;
  };
}

/** Detail level that still reads at a given nominal size. */
const detailFor = (size) => (size >= 128 ? 'full' : size >= 40 ? 'hole' : 'solid');

/* ------------------------------------------------------------------ */
/* Minimal PNG encoder                                                  */
/* ------------------------------------------------------------------ */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body) >>> 0, 0);
  return Buffer.concat([len, body, crc]);
}

function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type: RGBA
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    Buffer.from(rgba.buffer, rgba.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

/* ------------------------------------------------------------------ */
/* Rasterizer — 4× supersampling, premultiplied accumulation             */
/* ------------------------------------------------------------------ */
const SS = 4;

function render(width, height, shade) {
  const out = new Uint8Array(width * height * 4);
  const n = SS * SS;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0, g = 0, b = 0, a = 0;

      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const px = x + (sx + 0.5) / SS;
          const py = y + (sy + 0.5) / SS;
          const c = shade(px, py, width, height);
          if (!c) continue;
          const alpha = c[3] / 255;
          r += c[0] * alpha;
          g += c[1] * alpha;
          b += c[2] * alpha;
          a += alpha;
        }
      }

      const oi = (y * width + x) * 4;
      const cov = a / n; // 0..1
      if (cov > 0) {
        // un-premultiply back to straight alpha for PNG
        out[oi] = Math.round(r / n / cov);
        out[oi + 1] = Math.round(g / n / cov);
        out[oi + 2] = Math.round(b / n / cov);
      }
      out[oi + 3] = Math.round(cov * 255);
    }
  }

  return out;
}

/* ------------------------------------------------------------------ */
/* Output helpers                                                       */
/* ------------------------------------------------------------------ */
let written = 0;

function png(file, width, height, shade) {
  const buf = encodePNG(width, height, render(width, height, shade));
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, buf);
  written++;
  console.log(`  ${path.relative(ROOT, file).replace(/\\/g, '/')}  ${width}x${height}  (${buf.length} B)`);
}

/** Multi-image .ico container; every entry carries a PNG payload. */
function writeICO(file, sizes, shadeFor) {
  const images = sizes.map((size) => ({
    size,
    data: encodePNG(size, size, render(size, size, shadeFor(size))),
  }));

  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);

  let offset = 6 + images.length * 16;
  const entries = images.map(({ size, data }) => {
    const e = Buffer.alloc(16);
    e[0] = size >= 256 ? 0 : size; // width
    e[1] = size >= 256 ? 0 : size; // height
    e[2] = 0; // palette colours
    e[3] = 0; // reserved
    e.writeUInt16LE(1, 4); // colour planes
    e.writeUInt16LE(32, 6); // bits per pixel
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += data.length;
    return e;
  });

  const buf = Buffer.concat([header, ...entries, ...images.map((i) => i.data)]);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, buf);
  written++;
  console.log(`  ${path.relative(ROOT, file).replace(/\\/g, '/')}  ${sizes.join('/')}  (${buf.length} B)`);
}

/* ------------------------------------------------------------------ */
/* SVG (favicon + shareable single-file mark)                           */
/* ------------------------------------------------------------------ */
function starPath(cx, cy, R, holeR) {
  const pts = [];
  for (let i = 0; i < 16; i++) {
    const angle = (i * Math.PI) / 8;
    const radius = i % 2 === 0 ? R : R * INNER_RATIO;
    pts.push(`${(cx + radius * Math.cos(angle)).toFixed(2)} ${(cy + radius * Math.sin(angle)).toFixed(2)}`);
  }
  const hole = holeR
    ? ` M${(cx - holeR).toFixed(2)} ${cy}a${holeR.toFixed(2)} ${holeR.toFixed(2)} 0 1 0 ${(holeR * 2).toFixed(2)} 0a${holeR.toFixed(2)} ${holeR.toFixed(2)} 0 1 0 ${(-holeR * 2).toFixed(2)} 0Z`
    : '';
  return `M${pts.join('L')}Z${hole}`;
}

function writeSVG(file) {
  const size = 64;
  const c = size / 2;
  const R = size * 0.4;
  const holeR = R * HOLE_RATIO;
  const dotR = R * DOT_RATIO;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="زاد">
  <rect width="${size}" height="${size}" rx="13" fill="#3A5A40"/>
  <path d="${starPath(c, c, R, holeR)}" fill="#FFFFFF" fill-rule="evenodd"/>
  <circle cx="${c}" cy="${c}" r="${dotR.toFixed(2)}" fill="#D4A017"/>
</svg>
`;
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, svg, 'utf8');
  written++;
  console.log(`  ${path.relative(ROOT, file).replace(/\\/g, '/')}  (svg)`);
}

/* ------------------------------------------------------------------ */
/* Android vector drawable (foreground used by legacy/non-adaptive)     */
/* ------------------------------------------------------------------ */
function writeVectorDrawable(file) {
  const size = 108;
  const c = size / 2;
  const R = size * 0.33; // star outer radius inside the 72dp safe zone
  const holeR = R * HOLE_RATIO;
  const dotR = R * DOT_RATIO;
  const xml = `<?xml version="1.0" encoding="utf-8"?>
<!-- Generated by scripts/generate-icons.mjs — Rub el Hizb (۞) mark. -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="${size}dp"
    android:height="${size}dp"
    android:viewportWidth="${size}"
    android:viewportHeight="${size}">
    <path
        android:fillColor="#FFFFFF"
        android:fillType="evenOdd"
        android:pathData="${starPath(c, c, R, holeR)}" />
    <path
        android:fillColor="#D4A017"
        android:pathData="M${(c - dotR).toFixed(2)} ${c}a${dotR.toFixed(2)} ${dotR.toFixed(2)} 0 1 0 ${(dotR * 2).toFixed(2)} 0a${dotR.toFixed(2)} ${dotR.toFixed(2)} 0 1 0 ${(-dotR * 2).toFixed(2)} 0Z" />
</vector>
`;
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, xml, 'utf8');
  written++;
  console.log(`  ${path.relative(ROOT, file).replace(/\\/g, '/')}  (vector)`);
}

/* ================================================================== */
/* 1. PWA + apple-touch icons                                          */
/* ================================================================== */
console.log('PWA icons');
mkdirSync(ICONS_DIR, { recursive: true });

const pwa = [
  { file: 'icon-192.png', size: 192, tile: true, markR: 0.335 },
  { file: 'icon-512.png', size: 512, tile: true, markR: 0.335 },
  { file: 'icon-maskable-192.png', size: 192, tile: false, markR: 0.32 },
  { file: 'icon-maskable-512.png', size: 512, tile: false, markR: 0.32 },
  { file: 'apple-touch-icon.png', size: 180, tile: false, markR: 0.31 },
];

for (const t of pwa) {
  png(path.join(ICONS_DIR, t.file), t.size, t.size, makeShade({
    tile: t.tile,
    tileRadius: 0.2,
    markR: t.markR,
    detail: detailFor(t.size),
  }));
}

/* ================================================================== */
/* 2. Favicon — .ico (16/32/48) + .svg                                 */
/* ================================================================== */
console.log('Favicon');

// Tabs are tiny and sit on both light and dark chrome, so the favicon is a
// full-bleed tile (no transparent corners) for maximum ink coverage.
writeICO(path.join(PUBLIC_DIR, 'favicon.ico'), [16, 32, 48], (size) =>
  makeShade({
    tile: false,
    markR: size <= 16 ? 0.42 : 0.4,
    detail: detailFor(size),
  })
);
writeSVG(path.join(PUBLIC_DIR, 'favicon.svg'));

/* ================================================================== */
/* 3. Android launcher icons                                           */
/* ================================================================== */
console.log('Android launcher');

// Legacy (pre-API 26) launcher bitmaps, mdpi → xxxhdpi.
const LEGACY = [
  ['mipmap-mdpi', 48],
  ['mipmap-hdpi', 72],
  ['mipmap-xhdpi', 96],
  ['mipmap-xxhdpi', 144],
  ['mipmap-xxxhdpi', 192],
];

for (const [dir, size] of LEGACY) {
  png(path.join(RES_DIR, dir, 'ic_launcher.png'), size, size, makeShade({
    tile: true,
    tileRadius: 0.18,
    markR: 0.33,
    detail: detailFor(size),
  }));
  png(path.join(RES_DIR, dir, 'ic_launcher_round.png'), size, size, makeShade({
    round: true,
    markR: 0.32,
    detail: detailFor(size),
  }));
  // Adaptive foreground: transparent, mark confined to the 66dp safe zone.
  const fg = Math.round((size * 108) / 48);
  png(path.join(RES_DIR, dir, 'ic_launcher_foreground.png'), fg, fg, makeShade({
    bg: null,
    markR: 0.29,
    detail: 'full',
  }));
}

writeVectorDrawable(path.join(RES_DIR, 'drawable-v24', 'ic_launcher_foreground.xml'));

/* ================================================================== */
/* 4. Android splash screens (cream field, green mark)                 */
/* ================================================================== */
console.log('Android splash');

const SPLASH = [
  ['drawable', 480, 320],
  ['drawable-land-mdpi', 480, 320],
  ['drawable-land-hdpi', 800, 480],
  ['drawable-land-xhdpi', 1280, 720],
  ['drawable-land-xxhdpi', 1600, 960],
  ['drawable-land-xxxhdpi', 1920, 1280],
  ['drawable-port-mdpi', 320, 480],
  ['drawable-port-hdpi', 480, 800],
  ['drawable-port-xhdpi', 720, 1280],
  ['drawable-port-xxhdpi', 960, 1600],
  ['drawable-port-xxxhdpi', 1280, 1920],
];

for (const [dir, w, h] of SPLASH) {
  png(path.join(RES_DIR, dir, 'splash.png'), w, h, makeShade({
    bg: CREAM,
    ink: GREEN,
    markR: 0.17,
    detail: 'full',
  }));
}

console.log(`\n${written} files written.`);
