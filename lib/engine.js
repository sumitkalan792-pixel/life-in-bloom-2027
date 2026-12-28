'use strict';
// Cross-platform wallpaper engine: dedicated portrait and landscape layouts, light and dark themes.
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');
const { getCalendarState, monthOfPlant, YEAR, TOTAL_DAYS } = require('./dates');
const { hash01 } = require('./layout');
const { buildDefs } = require('./flowers');
const { plantStyle, encodePng, FONT_FILES } = require('./render');
const { encodeJpeg } = require('./jpeg');

const SPRITES = path.join(__dirname, '..', 'assets', 'sprites');
const HDR_H = 395, FTR_H = 135;           // header / footer heights of the original phone design
const ART_PER_PITCH = 0.46 / 50;          // flower art scale per unit of grid pitch
const SEED_PER_PITCH = 0.92 / 50;
const PORTRAIT_BELOW = 0.78;              // width/height below this = portrait layout

/** Pick the number of columns that makes the plants as large as possible inside the free area. */
function bestGrid(areaW, areaH, pmax) {
  let best = null;
  for (let c = 8; c <= 64; c++) {
    const rows = Math.ceil(TOTAL_DAYS / c), last = TOTAL_DAYS - (rows - 1) * c;
    if (last < 3) continue; // never leave one or two orphan plants on the last row
    const p = Math.min(areaW / c, areaH / rows, pmax);
    if (!best || p > best.p + 1e-9 || (Math.abs(p - best.p) < 1e-9 && last > best.last)) best = { c, rows, last, p };
  }
  return best;
}

/** All geometry for a screen, in "design units" (portrait: 1179 wide; landscape: 1080 tall). */
function computeLayout(W, H, platform) {
  const portrait = W / H < PORTRAIT_BELOW;
  let Wd, Hd, fs, availTop, availH, Wg, pmax;
  if (portrait) {
    Wd = 1179; Hd = (H * 1179) / W; fs = 1;
    const tablet = W / H > 0.62;         // tablets have a smaller lock-screen clock and more width
    availTop = (tablet ? 0.22 : 0.313) * Hd; // empty space for the native clock and widgets
    availH = Hd - availTop - 170;
    Wg = tablet ? 1010 : 906; pmax = 50;
  } else {
    Hd = 1080; Wd = (W * 1080) / H; fs = 0.7;
    const top = platform === 'macos' ? 64 : platform === 'windows' ? 40 : 48;       // menu bar
    const bottom = platform === 'macos' ? 110 : platform === 'windows' ? 100 : 90;  // dock / taskbar
    availTop = top; availH = Hd - top - bottom;
    Wg = Math.min(0.56 * Wd, 1250);      // garden stays in the middle: icon columns at both sides stay free
    pmax = 56;
  }
  const hdr = HDR_H * fs, ftr = FTR_H * fs;
  const grid = bestGrid(Wg, Math.max(120, availH - hdr - ftr), pmax);
  const p = grid.p;
  const blockH = hdr + grid.rows * p + ftr;
  const blockTop = availTop + Math.max(0, (availH - blockH) / 2);
  const gridTop = blockTop + hdr;
  const left = (Wd - grid.c * p) / 2;
  const positions = [];
  for (let i = 0; i < TOTAL_DAYS; i++) {
    const r = Math.floor(i / grid.c), col = i % grid.c;
    const inRow = r === grid.rows - 1 ? TOTAL_DAYS - grid.c * (grid.rows - 1) : grid.c;
    positions.push({ index: i, row: r, col, x: left + ((grid.c - inRow) * p) / 2 + col * p + p / 2, y: gridTop + r * p + p / 2 });
  }
  const gridBottom = gridTop + grid.rows * p;
  return {
    W, H, Wd, Hd, portrait, orientation: portrait ? 'portrait' : 'landscape', fs, cols: grid.c, rows: grid.rows, pitch: p,
    positions, blockTop, gridTop, gridBottom, gridLeft: left, gridRight: left + grid.c * p,
    blockBottom: gridBottom + ftr,
    foliageScale: portrait ? 1 : 0.8, shadowScale: portrait ? 1 : 1.15,
  };
}

// ---------------- assets (cached while the serverless instance stays warm) ----------------
const cache = { defs: {}, uri: {} };
function spriteUri(name) {
  if (!cache.uri[name]) cache.uri[name] = 'data:image/png;base64,' + fs.readFileSync(path.join(SPRITES, name)).toString('base64');
  return cache.uri[name];
}
function defsFor(theme) { return cache.defs[theme] || (cache.defs[theme] = buildDefs(theme)); }
const SPRITE_SIZE = { 'fol-bl.png': [700, 430], 'fol-br.png': [700, 430], 'fol-tl.png': [420, 440], 'shd-tr.png': [679, 700], 'shd-tl.png': [420, 800] };

const THEMES = {
  light: { ink: '#5f6638', soft: '#7b8150', plantShadow: '.17' },
  dark: { ink: '#f1e8d2', soft: '#b8b293', plantShadow: '.38' },
};

function plantSVG(i, pos, L, bloomed, isToday, theme) {
  const s = plantStyle(i);
  const k = L.pitch / 50;
  const baseX = pos.x, baseY = pos.y + L.pitch / 2;
  const f = (n) => n.toFixed(2);
  if (!bloomed) {
    return `<g data-day="${i + 1}" data-state="seed" transform="translate(${f(baseX)} ${f(baseY)}) scale(${f(SEED_PER_PITCH * L.pitch)}) translate(-50 -97)"><use href="#seedling"/></g>`;
  }
  const m = monthOfPlant(i);
  const sc = ART_PER_PITCH * L.pitch * s.scale;
  let out = '';
  if (isToday) out += `<ellipse cx="${f(pos.x)}" cy="${f(pos.y - 6 * k)}" rx="${f(31 * k)}" ry="${f(31 * k)}" fill="url(#todayHalo)"/>`;
  out += `<ellipse cx="${f(pos.x + k)}" cy="${f(baseY + 0.5 * k)}" rx="${f(12 * k)}" ry="${f(3 * k)}" fill="url(#groundShadow)"/>`;
  out += `<g data-day="${i + 1}" data-state="bloom" data-month="${m + 1}" transform="translate(${f(baseX)} ${f(baseY)}) rotate(${s.rot.toFixed(1)}) scale(${(sc * s.flip).toFixed(4)} ${sc.toFixed(4)}) translate(-50 -97)">` +
    `<use href="#sh${m}_${s.variant}" transform="translate(2.2 2.6)" opacity="${THEMES[theme].plantShadow}"/><use href="#pl${m}_${s.variant}"/></g>`;
  return out;
}

/** Large soft light/dark patches of the plaster wall (vector, so no tile seams ever show). */
function wallPatches(Wd, Hd, light) {
  let out = '';
  const n = 16;
  for (let i = 0; i < n; i++) {
    const cx = hash01(i, 21) * Wd, cy = hash01(i, 22) * Hd, r = (0.18 + hash01(i, 23) * 0.3) * Math.max(Wd, Hd) * 0.5;
    const warm = i % 2 === 0;
    out += `<ellipse cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" rx="${r.toFixed(0)}" ry="${(r * (0.6 + hash01(i, 24) * 0.5)).toFixed(0)}" transform="rotate(${(hash01(i, 25) * 180).toFixed(0)} ${cx.toFixed(0)} ${cy.toFixed(0)})" fill="url(#${(light ? warm : !warm) ? 'patchA' : 'patchB'})"/>`;
  }
  return out;
}

const T = (x, y, size, weight, style, fill, ls, text) =>
  `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-family="Cormorant Garamond" font-size="${size.toFixed(1)}" font-weight="${weight}" font-style="${style}" fill="${fill}" letter-spacing="${ls.toFixed(2)}">${text}</text>`;

/** Complete SVG for one calendar state, screen size and theme. */
function buildSVG(state, L, theme, outW, outH) {
  const th = THEMES[theme], dark = theme === 'dark';
  const { Wd, Hd, fs } = L;
  const cx = Wd / 2, y0 = L.blockTop;
  const sp = (name, x, y, scale, extra = '') => {
    const [w, h] = SPRITE_SIZE[name];
    return `<image x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(w * scale).toFixed(1)}" height="${(h * scale).toFixed(1)}" xlink:href="${spriteUri(name)}" ${extra}/>`;
  };
  const fsc = L.foliageScale, ssc = L.shadowScale;
  const foliageFilter = dark ? 'filter="url(#dkFoliage)"' : '';
  const shadowFilter = dark ? 'filter="url(#dkShadow)"' : '';
  let art = '';
  art += `<g ${shadowFilter}>${sp('shd-tr.png', Wd - 679 * ssc, 0, ssc)}${sp('shd-tl.png', 0, 0, ssc)}</g>`;
  art += `<rect width="${Wd}" height="${Hd}" fill="url(#vig)"/>`;
  art += `<g ${foliageFilter}>${sp('fol-bl.png', 0, Hd - 430 * fsc, fsc)}${sp('fol-br.png', Wd - 700 * fsc, Hd - 430 * fsc, fsc)}` +
    (L.portrait ? sp('fol-tl.png', 0, 0, fsc) : '') + '</g>';

  let plants = '';
  for (const pos of L.positions) plants += plantSVG(pos.index, pos, L, pos.index < state.bloomed, pos.index === state.todayIndex, theme);

  const plural = (n) => (n === 1 ? 'DAY' : 'DAYS');
  const daysLine = `${state.bloomed} ${plural(state.bloomed)} BLOOMED  ·  ${state.remaining} ${plural(state.remaining)} LEFT`;
  const g0 = L.gridBottom;
  const header = `<g id="header">
${T(cx, y0 + 26 * fs, 31 * fs, 500, 'normal', th.ink, 15 * fs, 'LIFE IN BLOOM')}
${T(cx, y0 + 98 * fs, 54 * fs, 400, 'normal', th.ink, 20 * fs, String(YEAR))}
<line x1="${cx}" y1="${(y0 + 134 * fs).toFixed(1)}" x2="${cx}" y2="${(y0 + 184 * fs).toFixed(1)}" stroke="${th.soft}" stroke-width="${(1.6 * fs).toFixed(2)}" opacity=".65"/>
${T(cx + 8 * fs, y0 + 318 * fs, 190 * fs, 500, 'italic', th.ink, -2 * fs, `${state.percentRemaining}%`)}
${T(cx, y0 + 370 * fs, 28 * fs, 600, 'normal', th.ink, 13 * fs, 'OF THE YEAR LEFT')}
</g>`;
  const footer = `<g id="footer">
<line x1="${(cx - 50 * fs).toFixed(1)}" y1="${(g0 + 18 * fs).toFixed(1)}" x2="${(cx + 50 * fs).toFixed(1)}" y2="${(g0 + 18 * fs).toFixed(1)}" stroke="${th.soft}" stroke-width="${(1.6 * fs).toFixed(2)}" opacity=".65"/>
${T(cx, g0 + 58 * fs, 22 * fs, 600, 'normal', th.ink, 3.6 * fs, daysLine)}
${T(cx, g0 + 120 * fs, 38 * fs, 500, 'italic', th.ink, 1.5 * fs, state.quote)}
</g>`;

  const light = !dark;
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${outW}" height="${outH}" viewBox="0 0 ${Wd.toFixed(2)} ${Hd.toFixed(2)}" data-layout="${L.orientation}" data-theme="${theme}">
<defs>${defsFor(theme)}
<linearGradient id="base" x1="0" y1="0" x2=".7" y2="1">${light
    ? '<stop offset="0" stop-color="#fbf6ea"/><stop offset=".45" stop-color="#f6eddd"/><stop offset="1" stop-color="#eee2cd"/>'
    : '<stop offset="0" stop-color="#2d3224"/><stop offset=".5" stop-color="#232719"/><stop offset="1" stop-color="#1a1d13"/>'}</linearGradient>
<radialGradient id="sun" cx=".88" cy=".05" r=".85">${light
    ? '<stop offset="0" stop-color="#fffaf0" stop-opacity=".95"/><stop offset=".4" stop-color="#fff4de" stop-opacity=".4"/><stop offset="1" stop-color="#fff4de" stop-opacity="0"/>'
    : '<stop offset="0" stop-color="#8d946a" stop-opacity=".42"/><stop offset=".45" stop-color="#5d6444" stop-opacity=".18"/><stop offset="1" stop-color="#5d6444" stop-opacity="0"/>'}</radialGradient>
<radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="${light ? '#7a5a30' : '#000'}" stop-opacity="0"/><stop offset="1" stop-color="${light ? '#7a5a30' : '#000'}" stop-opacity="${light ? .16 : .38}"/></radialGradient>
<radialGradient id="patchA"><stop offset="0" stop-color="${light ? '#a07c46' : '#000'}" stop-opacity="${light ? .075 : .16}"/><stop offset="1" stop-color="${light ? '#a07c46' : '#000'}" stop-opacity="0"/></radialGradient>
<radialGradient id="patchB"><stop offset="0" stop-color="${light ? '#fffdf5' : '#b9bd96'}" stop-opacity="${light ? .35 : .07}"/><stop offset="1" stop-color="${light ? '#fffdf5' : '#b9bd96'}" stop-opacity="0"/></radialGradient>
<pattern id="paper" patternUnits="userSpaceOnUse" width="1024" height="1024"><image width="1024" height="1024" xlink:href="${spriteUri(light ? 'paper-light.png' : 'paper-dark.png')}"/></pattern>
<filter id="dkFoliage"><feColorMatrix type="matrix" values=".70 0 0 0 .01  0 .72 0 0 .012  0 0 .66 0 0  0 0 0 1 0"/></filter>
<filter id="dkShadow"><feColorMatrix type="matrix" values="0 0 0 0 .01  0 0 0 0 .015  0 0 0 0 .005  0 0 0 1.7 0"/></filter>
</defs>
<rect width="${Wd.toFixed(2)}" height="${Hd.toFixed(2)}" fill="url(#base)"/>
<rect width="${Wd.toFixed(2)}" height="${Hd.toFixed(2)}" fill="url(#sun)"/>
${wallPatches(Wd, Hd, light)}
<rect width="${Wd.toFixed(2)}" height="${Hd.toFixed(2)}" fill="url(#paper)"/>
${art}
${header}
<g id="garden" data-plants="${L.positions.length}">${plants}</g>
${footer}
</svg>`;
}

/**
 * Draw a wallpaper.
 * @param {object} o { now, date, platform, outWidth, outHeight, theme, format ('png'|'jpg') }
 */
function renderCustom(o) {
  const state = getCalendarState(o.now || new Date(), o.date);
  const L = computeLayout(o.outWidth, o.outHeight, o.platform);
  const svg = buildSVG(state, L, o.theme, o.outWidth, o.outHeight);
  const img = new Resvg(svg, { fitTo: { mode: 'original' }, font: { fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: 'Cormorant Garamond' } }).render();
  let buffer, contentType, quality;
  if (o.format === 'jpg') {
    const j = encodeJpeg(img.width, img.height, img.pixels); buffer = j.data; quality = j.quality; contentType = 'image/jpeg';
  } else {
    buffer = encodePng(img.width, img.height, img.pixels); contentType = 'image/png';
    if (buffer.length > require('./params').LIMITS.maxBytes) { // safety net for Vercel's response limit
      const j = encodeJpeg(img.width, img.height, img.pixels); buffer = j.data; quality = j.quality; contentType = 'image/jpeg';
    }
  }
  return { buffer, contentType, state, layout: L, width: img.width, height: img.height, quality };
}

module.exports = { computeLayout, buildSVG, renderCustom, bestGrid, THEMES };
