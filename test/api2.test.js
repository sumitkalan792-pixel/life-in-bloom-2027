'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const wallpaper = require('../api/wallpaper');
const status = require('../api/status');
const { renderWallpaper } = require('../lib/render');
const { decodeImage, callApi } = require('./helpers');

const get = (q, m) => callApi(wallpaper, '/api/wallpaper' + (q ? '?' + q : ''), m);

test('backward compatible: the old Shortcuts URL returns exactly the original wallpaper', async () => {
  const r = await get('date=2027-04-01');
  const old = renderWallpaper(new Date(), '2027-04-01');
  assert.equal(r.status, 200); assert.equal(r.headers['content-type'], 'image/png'); assert.ok(r.body.equals(old.png));
  const r2 = await get('date=2027-04-01&t=1234567'); assert.ok(r2.body.equals(old.png));
});
test('platform defaults: ios, android, windows, macos', async () => {
  for (const [platform, w, h] of [['ios', 1179, 2556], ['android', 1080, 2400], ['windows', 1920, 1080], ['macos', 2560, 1600]]) {
    const r = await get(`platform=${platform}&date=2027-07-01`);
    assert.equal(r.status, 200, platform); const img = decodeImage(r.body);
    assert.equal(img.width, w); assert.equal(img.height, h); assert.equal(r.headers['x-layout-size'], `${w}x${h}`); assert.equal(r.headers['x-days-bloomed'], '182');
  }
});
test('custom width, height, theme and format', async () => {
  const r = await get('platform=windows&width=1366&height=768&theme=light&format=jpg&date=2027-02-14');
  assert.equal(r.status, 200); assert.equal(r.headers['content-type'], 'image/jpeg'); assert.equal(r.body[0], 0xff);
  const img = decodeImage(r.body); assert.equal(img.width, 1366); assert.equal(img.height, 768);
  assert.equal(r.headers['x-theme'], 'light'); assert.equal(r.headers['x-days-bloomed'], '45'); assert.equal(r.headers['x-calendar-date'], '2027-02-14');
});
test('fixed previews and status are never cached', async () => {
  for (const q of ['date=2027-01-01', 'platform=android&date=2027-01-01']) {
    const r = await get(q); assert.match(r.headers['cache-control'], /no-store/); assert.equal(r.headers['vercel-cdn-cache-control'], 'no-store'); assert.equal(r.headers['cdn-cache-control'], 'no-store');
  }
  const s = await callApi(status, '/api/status'); assert.match(s.headers['cache-control'], /no-store/);
});
test('invalid requests are refused with 400 and a helpful message (no drawing is done)', async () => {
  for (const q of ['platform=xbox', 'width=1920', 'width=99999&height=1080', 'width=50&height=50', 'width=10000&height=100', 'theme=blue', 'theme=dark', 'platform=windows&theme=dark', 'format=bmp', 'width=3840&height=2160&format=png', 'platform=windows&date=2027-02-30', 'date=hello']) {
    const t = Date.now(); const r = await get(q);
    assert.equal(r.status, 400, q); assert.match(r.headers['content-type'], /text\/plain/); assert.ok(String(r.body).length > 10); assert.ok(Date.now() - t < 500, 'refused slowly: ' + q);
  }
});
test('huge screens are accepted but drawn at the capped size (same shape)', async () => {
  const r = await get('platform=macos&width=6016&height=3384&date=2027-03-03');
  assert.equal(r.status, 200); const img = decodeImage(r.body);
  assert.equal(img.width, 3840); assert.equal(img.height, 2160); assert.match(r.headers['x-size-note'], /6016x3384/);
  assert.ok(r.body.length < 4300000);
});
test('HEAD answers instantly without drawing; POST is refused', async () => {
  const t = Date.now(); const h = await get('platform=windows&date=2027-01-01', 'HEAD');
  assert.equal(h.status, 200); assert.equal(h.body, undefined); assert.ok(Date.now() - t < 300); assert.equal(h.headers['x-days-bloomed'], '1');
  assert.equal((await get('', 'POST')).status, 405);
});
test('/api/status gives the India-time calendar day as small JSON', async () => {
  const s = await callApi(status, '/api/status?date=2027-04-01'); assert.equal(s.status, 200);
  const j = JSON.parse(s.body); assert.equal(j.date, '2027-04-01'); assert.equal(j.bloomed, 91); assert.equal(j.remaining, 274); assert.equal(j.percentRemaining, 75); assert.equal(j.phase, 'during');
  const today = JSON.parse((await callApi(status, '/api/status')).body); assert.match(today.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal((await callApi(status, '/api/status?date=bad')).status, 400);
});
