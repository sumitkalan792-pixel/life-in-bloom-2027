'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { Resvg } = require('@resvg/resvg-js');
const { getCalendarState, monthOfPlant, YEAR, TOTAL_DAYS } = require('./dates');
const { WIDTH, HEIGHT, ART, ART_SCALE, SEED_SCALE, plantPositions, hash01 } = require('./layout');
const { buildDefs } = require('./flowers');

const ASSETS = path.join(__dirname, '..', 'assets');
const FONT_FILES = ['400-normal', '400-italic', '500-normal', '500-italic', '600-normal', '600-italic']
  .map((n) => path.join(ASSETS, 'fonts', `CormorantGaramond-${n}.ttf`));

const OLIVE = '#5f6638';
const OLIVE_SOFT = '#7b8150';

let cache = null; // reused between requests while the serverless instance stays warm
function assets() {
  if (!cache) {
    cache = {
      background: fs.readFileSync(path.join(ASSETS, 'background.png')).toString('base64'),
      defs: buildDefs(),
      positions: plantPositions(),
    };
  }
  return cache;
}

/** Per-plant look (variant, tilt, size, mirror). Depends only on the plant number, never on the date. */
function plantStyle(i) {
  return {
    variant: Math.floor(hash01(i, 1) * 3),
    rot: (hash01(i, 2) - .5) * 14,
    scale: .94 + hash01(i, 3) * .13,
    flip: hash01(i, 4) < .5 ? -1 : 1,
  };
}

function plantSVG(i, pos, bloomed, isToday) {
  const s = plantStyle(i);
  const sc = ART_SCALE * s.scale;
  // plant artwork has stem base at (50,97); put that point on the bottom of the cell
  const baseX = pos.x, baseY = pos.y + 25;
  let out = '';
  if (!bloomed) {
    return `<g data-day="${i + 1}" data-state="seed" transform="translate(${baseX.toFixed(1)} ${baseY.toFixed(1)}) scale(${SEED_SCALE}) translate(-50 -97)"><use href="#seedling"/></g>`;
  }
  const m = monthOfPlant(i);
  const t = `translate(${baseX.toFixed(1)} ${baseY.toFixed(1)}) rotate(${s.rot.toFixed(1)}) scale(${(sc * s.flip).toFixed(3)} ${sc.toFixed(3)}) translate(-50 -97)`;
  if (isToday) out += `<ellipse cx="${pos.x.toFixed(1)}" cy="${(pos.y - 6).toFixed(1)}" rx="31" ry="31" fill="url(#todayHalo)"/>`;
  out += `<ellipse cx="${(pos.x + 1).toFixed(1)}" cy="${(baseY + .5).toFixed(1)}" rx="12" ry="3" fill="url(#groundShadow)"/>`;
  out += `<g data-day="${i + 1}" data-state="bloom" data-month="${m + 1}" transform="${t}">` +
    `<use href="#sh${m}_${s.variant}" transform="translate(2.2 2.6)" opacity=".17"/><use href="#pl${m}_${s.variant}"/></g>`;
  return out;
}

const T = (x, y, size, weight, style, fill, ls, text, extra = '') =>
  `<text style="font-feature-settings:'lnum' 1,'kern' 1" x="${x}" y="${y}" text-anchor="middle" font-family="Cormorant Garamond" font-size="${size}" font-weight="${weight}" font-style="${style}" fill="${fill}" letter-spacing="${ls}" ${extra}>${text}</text>`;

/** Build the complete wallpaper SVG for a calendar state. */
function buildSVG(state) {
  const a = assets();
  let plants = '';
  for (const pos of a.positions) {
    const bloomed = pos.index < state.bloomed;
    plants += plantSVG(pos.index, pos, bloomed, pos.index === state.todayIndex);
  }
  const cx = WIDTH / 2;
  const lastY = a.positions[a.positions.length - 1].y + 25;
  const footY = Math.round(lastY + 58);
  const plural = (n) => (n === 1 ? 'DAY' : 'DAYS');
  const daysLine = `${state.bloomed} ${plural(state.bloomed)} BLOOMED  ·  ${state.remaining} ${plural(state.remaining)} LEFT`;
  const pct = `${state.percentRemaining}%`;
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
<defs>${a.defs}</defs>
<image x="0" y="0" width="${WIDTH}" height="${HEIGHT}" xlink:href="data:image/png;base64,${a.background}"/>
<g id="header">
${T(cx, 826, 31, 500, 'normal', OLIVE, 15, 'LIFE IN BLOOM')}
${T(cx, 898, 54, 400, 'normal', OLIVE, 20, String(YEAR))}
<line x1="${cx}" y1="934" x2="${cx}" y2="984" stroke="${OLIVE_SOFT}" stroke-width="1.6" opacity=".65"/>
${T(cx + 8, 1118, 190, 500, 'italic', OLIVE, -2, pct)}
${T(cx, 1170, 28, 600, 'normal', OLIVE, 13, 'OF THE YEAR LEFT')}
</g>
<g id="garden" data-plants="${a.positions.length}">${plants}</g>
<g id="footer">
<line x1="${cx - 50}" y1="${footY - 40}" x2="${cx + 50}" y2="${footY - 40}" stroke="${OLIVE_SOFT}" stroke-width="1.6" opacity=".65"/>
${T(cx, footY, 22, 600, 'normal', OLIVE, 3.6, daysLine)}
${T(cx, footY + 62, 38, 500, 'italic', OLIVE, 1.5, state.quote)}
</g>
</svg>`;
}

/** Re-encode raw RGBA pixels as a compact RGB PNG (Vercel limits responses to ~4.5 MB). */
function encodePng(width, height, rgba) {
  const row = width * 3 + 1;
  const raw = Buffer.allocUnsafe(row * height);
  for (let y = 0; y < height; y++) {
    const o = y * row; raw[o] = 1; // filter type 1 = Sub (works well on smooth paper)
    let pr = 0, pg = 0, pb = 0;
    for (let x = 0; x < width; x++) {
      const si = (y * width + x) * 4, di = o + 1 + x * 3;
      const r = rgba[si], g = rgba[si + 1], b = rgba[si + 2];
      raw[di] = (r - pr) & 255; raw[di + 1] = (g - pg) & 255; raw[di + 2] = (b - pb) & 255;
      pr = r; pg = g; pb = b;
    }
  }
  const deflated = zlib.deflateSync(raw, { level: 9 });
  const crcTable = encodePng.table || (encodePng.table = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }));
  const crc = (buf) => { let c = 0xFFFFFFFF; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflated), chunk('IEND', Buffer.alloc(0))]);
}

/** Render the wallpaper PNG for `now`, or for `dateParam` (YYYY-MM-DD) when given. */
function renderWallpaper(now = new Date(), dateParam) {
  const state = getCalendarState(now, dateParam);
  const svg = buildSVG(state);
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'original' },
    font: { fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: 'Cormorant Garamond' },
  });
  const img = resvg.render();
  const png = encodePng(img.width, img.height, img.pixels);
  return { png, state, width: img.width, height: img.height };
}

module.exports = { renderWallpaper, buildSVG, plantStyle, encodePng, FONT_FILES };
