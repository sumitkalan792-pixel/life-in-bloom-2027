'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseRequest, LIMITS, PLATFORMS } = require('../lib/params');
const P = (s) => parseRequest(new URLSearchParams(s));
const fails = (s, re) => assert.throws(() => P(s), (e) => e.code === 'BAD_PARAM' && re.test(e.message), s);

test('the old iPhone Shortcuts URL (no parameters, or only date/cache-buster) is the legacy request', () => {
  for (const q of ['', 'date=2027-04-01', 't=12345', 'date=2027-04-01&t=9']) {
    const r = P(q); assert.equal(r.legacy, true); assert.equal(r.outWidth, 1179); assert.equal(r.outHeight, 2556); assert.equal(r.theme, 'light'); assert.equal(r.format, 'png');
  }
});
test('platform alone gives that platform\'s default size', () => {
  for (const [name, d] of Object.entries(PLATFORMS)) { const r = P(`platform=${name}`); assert.equal(r.legacy, false); assert.equal(r.outWidth, d.width); assert.equal(r.outHeight, d.height); assert.equal(r.platform, name); }
  assert.equal(P('platform=Mac').platform, 'macos'); assert.equal(P('platform=WIN11').platform, 'windows'); assert.equal(P('platform=iPhone').platform, 'ios');
});
test('width/height/theme/format/date are read', () => {
  const r = P('platform=windows&width=2560&height=1440&theme=light&format=jpeg&date=2027-06-01');
  assert.deepEqual([r.width, r.height, r.theme, r.format, r.date], [2560, 1440, 'light', 'jpg', '2027-06-01']);
  assert.equal(P('platform=windows').theme, 'light');
  assert.equal(P('width=1000&height=800').platform, null);
});
test('bad input is rejected with a clear message', () => {
  fails('platform=playstation', /Unknown platform/);
  fails('width=1920', /both width and height/);
  fails('height=1080', /both width and height/);
  fails('width=abc&height=1080', /whole numbers/); fails('width=19.5&height=1080', /whole numbers/); fails('width=-5&height=1080', /whole numbers/);
  fails('width=100&height=1080', /at least/); fails('width=1920&height=100', /at least/);
  fails('width=9000&height=1080', /at most/); fails('width=1920&height=99999', /whole numbers|at most/);
  fails('width=7000&height=800', /shape/); fails('width=400&height=3000', /shape/);
  fails('theme=pink', /light theme/); fails('theme=dark', /Only the light theme/); fails('theme=DARK', /Only the light theme/); fails('format=gif', /format/);
  fails('width=3840&height=2160&format=png', /PNG is only available/);
});
test('huge screens are drawn smaller with exactly the same shape', () => {
  const r = P('platform=macos&width=7680&height=4320');
  assert.equal(r.scaledDown, true); assert.ok(r.outWidth <= LIMITS.maxOutLongEdge && r.outHeight <= LIMITS.maxOutLongEdge);
  assert.ok(r.outWidth * r.outHeight <= LIMITS.maxOutPixels);
  assert.ok(Math.abs(r.outWidth / r.outHeight - 16 / 9) < 0.002);
  const five = P('width=5120&height=2880'); assert.equal(five.outWidth, 3840); assert.equal(five.outHeight, 2160);
  const small = P('width=1920&height=1080'); assert.equal(small.scaledDown, false);
});
test('format auto: PNG for phone-size images, JPEG for big ones', () => {
  assert.equal(P('platform=ios').format, 'png'); assert.equal(P('platform=android').format, 'png');
  assert.equal(P('width=3840&height=2160').format, 'jpg'); assert.equal(P('width=1440&height=3120').format, 'jpg');
});
test('every accepted size stays inside the server resource limits', () => {
  for (const [w, h] of [[320, 568], [3840, 2160], [7680, 7680 / 3.6 | 0], [4500, 1250], [2000, 5000]]) {
    try { const r = P(`width=${w}&height=${h}`); assert.ok(r.outWidth * r.outHeight <= LIMITS.maxOutPixels); assert.ok(Math.max(r.outWidth, r.outHeight) <= LIMITS.maxOutLongEdge); } catch (e) { assert.equal(e.code, 'BAD_PARAM'); }
  }
});
