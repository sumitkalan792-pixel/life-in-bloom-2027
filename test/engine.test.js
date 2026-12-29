'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../lib/engine');
const { getCalendarState, monthOfPlant } = require('../lib/dates');
const { plantPositions } = require('../lib/layout');
const { encodeJpeg } = require('../lib/jpeg');
const { readPng, decodeImage, meanLuma } = require('./helpers');

const NOW = new Date('2027-01-01T00:00:00Z');
const count = (svg, st) => (svg.match(new RegExp(`data-state="${st}"`, 'g')) || []).length;
// one size of every supported aspect ratio family
const SIZES = [[1179, 2556], [1080, 2400], [1080, 1920], [1290, 2796], [1640, 2360], [1536, 2048], [2048, 1536], [1600, 1200], [1920, 1080], [3840, 2160],
  [1920, 1200], [2560, 1600], [2256, 1504], [2560, 1080], [3440, 1440], [3840, 1080], [1024, 1024], [800, 1600], [480, 854]];

test('every screen shape gets exactly 365 distinct plants inside the picture', () => {
  for (const [w, h] of SIZES) for (const platform of [null, 'windows', 'macos']) {
    const L = E.computeLayout(w, h, platform);
    assert.equal(L.positions.length, 365, `${w}x${h}`);
    assert.equal(new Set(L.positions.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`)).size, 365);
    for (const p of L.positions) {
      assert.ok(p.x - L.pitch / 2 >= 0 && p.x + L.pitch / 2 <= L.Wd, `x out of range ${w}x${h}`);
      assert.ok(p.y - L.pitch / 2 >= 0 && p.y + L.pitch / 2 <= L.Hd, `y out of range ${w}x${h}`);
    }
    assert.ok(L.pitch >= 20, `plants too small on ${w}x${h}: ${L.pitch}`);
    for (let i = 1; i < 365; i++) { const a = L.positions[i - 1], b = L.positions[i]; assert.ok(b.y > a.y || (b.y === a.y && b.x > a.x)); if (a.y === b.y) assert.ok(b.x - a.x >= L.pitch - 1e-6); }
    assert.ok(L.cols * (L.rows - 1) < 365 && L.cols * L.rows >= 365 && 365 - L.cols * (L.rows - 1) >= 3);
  }
});
test('portrait and landscape are different layouts, chosen by screen shape', () => {
  assert.equal(E.computeLayout(1179, 2556).orientation, 'portrait'); assert.equal(E.computeLayout(1080, 1920).orientation, 'portrait');
  assert.equal(E.computeLayout(1536, 2048).orientation, 'portrait'); assert.equal(E.computeLayout(1920, 1080).orientation, 'landscape');
  assert.equal(E.computeLayout(1600, 1200).orientation, 'landscape'); assert.equal(E.computeLayout(3440, 1440).orientation, 'landscape');
  assert.notEqual(E.computeLayout(1179, 2556).cols, E.computeLayout(1920, 1080).cols);
});
test('the iPhone 16 layout matches the original design (18 x 21 grid, pitch 50)', () => {
  const L = E.computeLayout(1179, 2556, 'ios'); const old = plantPositions();
  assert.equal(L.cols, 18); assert.equal(L.rows, 21); assert.ok(Math.abs(L.pitch - 50) < 0.01);
  for (const i of [0, 17, 18, 200, 364]) { assert.ok(Math.abs(L.positions[i].x - old[i].x) < 1, `x ${i}`); assert.ok(Math.abs(L.positions[i].y - old[i].y) < 6, `y ${i}`); }
});
test('phones keep the top ~30% free for the clock; desktops keep the side columns free for icons', () => {
  for (const [w, h] of [[1179, 2556], [1080, 2400], [1080, 1920]]) { const L = E.computeLayout(w, h); assert.ok(L.blockTop >= 0.30 * L.Hd - 1, `${w}x${h} blockTop ${L.blockTop} of ${L.Hd}`); }
  for (const [w, h] of [[1920, 1080], [2560, 1600], [2560, 1080], [3840, 2160], [1600, 1200], [1920, 1200], [3440, 1440]]) for (const pf of ['windows', 'macos']) {
    const L = E.computeLayout(w, h, pf);
    assert.ok(L.gridLeft >= 0.2 * L.Wd - 1, `${w}x${h} left margin ${(L.gridLeft / L.Wd).toFixed(2)}`);
    assert.ok(L.Wd - L.gridRight >= 0.2 * L.Wd - 1, `${w}x${h} right margin`);
    assert.ok(L.blockBottom <= L.Hd - 80, `${w}x${h} bottom (taskbar/dock) ${L.blockBottom}/${L.Hd}`);
    assert.ok(L.blockTop >= (pf === 'macos' ? 60 : 36), `${w}x${h} top (menu bar)`);
  }
});
test('layout never depends on date or theme: positions identical on every call', () => {
  assert.deepEqual(E.computeLayout(1920, 1080, 'windows').positions, E.computeLayout(1920, 1080, 'windows').positions);
});
test('SVG: bloomed + seedlings = 365 for every layout, theme and date', () => {
  for (const [w, h] of [[1179, 2556], [1920, 1080], [1536, 2048], [3440, 1440]]) for (const theme of ['light', 'dark']) {
    const L = E.computeLayout(w, h);
    for (const [date, bloom] of [['2026-12-31', 0], ['2027-01-01', 1], ['2027-04-01', 91], ['2027-07-01', 182], ['2027-10-01', 274], ['2027-12-31', 365], ['2028-03-01', 365]]) {
      const svg = E.buildSVG(getCalendarState(NOW, date), L, theme, w, h);
      assert.equal(count(svg, 'bloom'), bloom, `${w}x${h} ${theme} ${date}`); assert.equal(count(svg, 'seed'), 365 - bloom);
    }
  }
});
test('every bloom uses its month\'s flower; looks never change between days or layouts of the same size', () => {
  const L = E.computeLayout(1920, 1080), svg = E.buildSVG(getCalendarState(NOW, '2027-12-31'), L, 'light', 1920, 1080);
  for (const day of [1, 31, 32, 60, 152, 365]) {
    const m = new RegExp(`data-day="${day}" data-state="bloom" data-month="(\\d+)"[^>]*>.*?href="#pl(\\d+)_`, 's').exec(svg);
    assert.equal(+m[1] - 1, monthOfPlant(day - 1)); assert.equal(+m[2], monthOfPlant(day - 1));
  }
  const grp = (s, d) => new RegExp(`<g data-day="${d}" data-state="bloom"[^>]*>.*?</g>`, 's').exec(s)[0];
  const early = E.buildSVG(getCalendarState(NOW, '2027-03-01'), L, 'light', 1920, 1080);
  for (const d of [1, 20, 59]) assert.equal(grp(early, d), grp(svg, d));
});
test('typography is correct on every layout', () => {
  for (const [w, h] of [[1179, 2556], [1920, 1080]]) {
    const svg = E.buildSVG(getCalendarState(NOW, '2027-10-01'), E.computeLayout(w, h), 'dark', w, h);
    for (const t of ['LIFE IN BLOOM', '>2027<', '>25%<', '274 DAYS BLOOMED', '91 DAYS LEFT', 'Golden days, gentle growth.', 'OF THE YEAR LEFT']) assert.ok(svg.includes(t), t);
  }
});
test('images are real, the right size, and stay under the response limit (light is the product; the internal dark code still works for a future release)', () => {
  const cases = [['png', 1179, 2556, 'ios'], ['png', 1080, 2400, 'android'], ['jpg', 1920, 1080, 'windows'], ['jpg', 2560, 1600, 'macos'], ['jpg', 3840, 2160, 'windows'], ['jpg', 2560, 1080, null], ['jpg', 1536, 2048, null]];
  for (const [format, w, h, platform] of cases) {
    const lum = {};
    for (const theme of ['light', 'dark']) {
      const t = Date.now();
      const r = E.renderCustom({ now: NOW, date: '2027-12-31', platform, outWidth: w, outHeight: h, theme, format });
      assert.ok(Date.now() - t < 15000, `${w}x${h} took ${Date.now() - t} ms`);
      assert.equal(r.width, w); assert.equal(r.height, h);
      assert.ok(r.buffer.length < 4300000, `${w}x${h} ${theme} is ${r.buffer.length} bytes`);
      const img = decodeImage(r.buffer);
      assert.equal(img.width, w); assert.equal(img.height, h);
      assert.equal(img.kind, r.contentType === 'image/jpeg' ? 'jpeg' : 'png');
      if (r.contentType === 'image/png') { const p = readPng(r.buffer); assert.equal(p.width, w); assert.equal(p.height, h); }
      lum[theme] = meanLuma(img);
    }
    assert.ok(lum.light > 190, `light too dark ${lum.light}`); assert.ok(lum.dark < 110, `dark too bright ${lum.dark}`);
  }
});
test('JPEG encoder lowers quality until the picture fits', () => {
  const w = 600, h = 400, px = new Uint8Array(w * h * 4);
  for (let i = 0; i < px.length; i += 4) { px[i] = (i * 7919) & 255; px[i + 1] = (i * 104729) & 255; px[i + 2] = (i * 1299709) & 255; px[i + 3] = 255; }
  const big = encodeJpeg(w, h, px, 1e9), small = encodeJpeg(w, h, px, 20000);
  assert.equal(big.quality, 90); assert.ok(small.quality < 90); assert.ok(small.data.length < big.data.length);
});
test('rendering is deterministic', () => {
  const a = E.renderCustom({ now: NOW, date: '2027-05-05', platform: 'windows', outWidth: 1280, outHeight: 720, theme: 'light', format: 'jpg' });
  const b = E.renderCustom({ now: NOW, date: '2027-05-05', platform: 'windows', outWidth: 1280, outHeight: 720, theme: 'light', format: 'jpg' });
  assert.ok(a.buffer.equals(b.buffer));
});
