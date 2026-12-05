'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const { Resvg } = require('@resvg/resvg-js');
const { renderWallpaper, buildSVG, FONT_FILES } = require('../lib/render');
const { getCalendarState } = require('../lib/dates');
const { readPng } = require('./helpers');

const NOW = new Date('2027-01-01T00:00:00Z');
const count = (svg, state) => (svg.match(new RegExp(`data-state="${state}"`, 'g')) || []).length;
const svgFor = (date) => buildSVG(getCalendarState(NOW, date));

test('SVG always contains exactly 365 plants: bloomed + seedlings', () => {
  for (let i = 0; i < 365; i += 7) {
    const date = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10);
    const svg = svgFor(date);
    assert.equal(count(svg, 'bloom'), i + 1, date);
    assert.equal(count(svg, 'seed'), 365 - (i + 1), date);
  }
});
test('Jan 1 = 1 flower, Dec 31 = 365 flowers, before = 0, after = 365', () => {
  assert.equal(count(svgFor('2027-01-01'), 'bloom'), 1);
  assert.equal(count(svgFor('2027-12-31'), 'bloom'), 365);
  assert.equal(count(svgFor('2027-12-31'), 'seed'), 0);
  assert.equal(count(svgFor('2026-12-31'), 'bloom'), 0);
  assert.equal(count(svgFor('2026-12-31'), 'seed'), 365);
  assert.equal(count(svgFor('2028-02-01'), 'bloom'), 365);
});
test('bloomed flowers never change or move as the year goes on', () => {
  const group = (svg, day) => { const m = new RegExp(`<g data-day="${day}" data-state="bloom"[^>]*>.*?</g>`, 's').exec(svg); return m && m[0]; };
  const early = svgFor('2027-02-01'), late = svgFor('2027-11-20'), end = svgFor('2027-12-31');
  for (const day of [1, 17, 32]) { assert.ok(group(early, day)); assert.equal(group(early, day), group(late, day)); assert.equal(group(late, day), group(end, day)); }
});
test('each bloom uses its own month\'s flower (Jan carnation ... Dec narcissus)', () => {
  const svg = svgFor('2027-12-31');
  const months = [...svg.matchAll(/data-day="(\d+)" data-state="bloom" data-month="(\d+)"/g)];
  assert.equal(months.length, 365);
  const per = new Array(13).fill(0); for (const m of months) per[+m[2]]++;
  assert.deepEqual(per.slice(1), [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]);
  const ref = (day) => /href="#pl(\d+)_/.exec(new RegExp(`data-day="${day}" data-state="bloom"[^>]*>.*?</g>`, 's').exec(svg)[0])[1];
  assert.equal(ref(1), '0'); assert.equal(ref(59), '1'); assert.equal(ref(60), '2'); assert.equal(ref(365), '11');
});
test('typography shows the right numbers', () => {
  const svg = svgFor('2027-10-01');
  assert.ok(svg.includes('LIFE IN BLOOM')); assert.ok(svg.includes('>2027<')); assert.ok(svg.includes('>25%<'));
  assert.ok(svg.includes('274 DAYS BLOOMED')); assert.ok(svg.includes('91 DAYS LEFT')); assert.ok(svg.includes('Golden days, gentle growth.'));
  assert.ok(svgFor('2027-01-01').includes('1 DAY BLOOMED')); assert.ok(svgFor('2027-01-01').includes('364 DAYS LEFT'));
  assert.ok(svgFor('2027-12-30').includes('1 DAY LEFT')); assert.ok(svgFor('2027-12-31').includes('365 DAYS BLOOMED')); assert.ok(svgFor('2027-12-31').includes('0 DAYS LEFT'));
  assert.ok(svgFor('2026-12-31').includes('0 DAYS BLOOMED')); assert.ok(svgFor('2026-12-31').includes('>100%<'));
});
test('bundled fonts exist and render real text', () => {
  for (const f of FONT_FILES) assert.ok(fs.statSync(f).size > 20000, f);
  const mk = (txt) => new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="120"><rect width="400" height="120" fill="#fff"/><text x="10" y="80" font-family="Cormorant Garamond" font-size="64" fill="#000">${txt}</text></svg>`,
    { font: { fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: 'Cormorant Garamond' } }).render().pixels;
  const dark = (px) => { let n = 0; for (let i = 0; i < px.length; i += 4) if (px[i] < 128) n++; return n; };
  assert.ok(dark(mk('Bloom')) > 500); assert.equal(dark(mk('')), 0);
});
test('background, artwork and licence files are present', () => {
  assert.ok(fs.statSync('assets/background.png').size > 100000);
  assert.ok(fs.existsSync('assets/fonts/OFL-CormorantGaramond.txt'));
});
test('PNG output: valid, 1179 x 2556, within the Vercel response limit, fast enough', () => {
  for (const date of ['2027-01-01', '2027-04-01', '2027-07-01', '2027-10-01', '2027-12-31']) {
    const t = Date.now();
    const { png } = renderWallpaper(NOW, date);
    const ms = Date.now() - t;
    const info = readPng(png);
    assert.equal(info.width, 1179); assert.equal(info.height, 2556);
    assert.equal(info.bitDepth, 8); assert.equal(info.colorType, 2);
    assert.equal(info.rawLength, (1179 * 3 + 1) * 2556);
    assert.ok(png.length < 4300000, `${date} is ${png.length} bytes`);
    assert.ok(ms < 8000, `${date} took ${ms} ms`);
  }
});
test('the PNG can be decoded again by an independent decoder (not corrupt)', () => {
  const { png } = renderWallpaper(NOW, '2027-04-01');
  const wrapper = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1179" height="2556"><image width="1179" height="2556" xlink:href="data:image/png;base64,${png.toString('base64')}"/></svg>`;
  const img = new Resvg(wrapper).render();
  assert.equal(img.width, 1179); assert.equal(img.height, 2556);
  const px = img.pixels; let nonBlank = 0; for (let i = 0; i < px.length; i += 4000) if (px[i] !== px[0] || px[i + 1] !== px[1]) nonBlank++;
  assert.ok(nonBlank > 100);
});
test('different days produce different pictures', () => {
  assert.notDeepEqual(renderWallpaper(NOW, '2027-04-01').png, renderWallpaper(NOW, '2027-04-02').png);
});
