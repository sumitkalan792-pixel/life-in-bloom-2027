'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const handler = require('../api/wallpaper');
const { readPng } = require('./helpers');

function call(url, method = 'GET') {
  return new Promise((resolve) => {
    const res = { headers: {}, statusCode: 0, setHeader(k, v) { this.headers[k.toLowerCase()] = String(v); }, end(body) { resolve({ status: this.statusCode, headers: this.headers, body }); } };
    handler({ url, method }, res);
  });
}

test('/api/wallpaper returns a real PNG image (not HTML)', async () => {
  const r = await call('/api/wallpaper?date=2027-04-01');
  assert.equal(r.status, 200);
  assert.equal(r.headers['content-type'], 'image/png');
  assert.equal(r.body[0], 0x89); assert.equal(r.body.toString('ascii', 1, 4), 'PNG');
  const info = readPng(r.body); assert.equal(info.width, 1179); assert.equal(info.height, 2556);
  assert.equal(r.headers['content-length'], String(r.body.length));
  assert.equal(r.headers['x-days-bloomed'], '91'); assert.equal(r.headers['x-days-left'], '274'); assert.equal(r.headers['x-calendar-date'], '2027-04-01');
});
test('responses are never cached', async () => {
  const r = await call('/api/wallpaper?date=2027-01-01');
  assert.match(r.headers['cache-control'], /no-store/); assert.match(r.headers['cache-control'], /max-age=0/);
  assert.equal(r.headers['cdn-cache-control'], 'no-store'); assert.equal(r.headers['vercel-cdn-cache-control'], 'no-store');
  assert.equal(r.headers['pragma'], 'no-cache');
});
test('no date parameter = today in India, and a cache-busting parameter is ignored', async () => {
  const r = await call('/api/wallpaper?t=123456');
  assert.equal(r.status, 200);
  const { getCalendarState } = require('../lib/dates');
  const s = getCalendarState(new Date());
  assert.equal(r.headers['x-days-bloomed'], String(s.bloomed));
});
test('bad dates give a clear 400 message, wrong methods give 405', async () => {
  const bad = await call('/api/wallpaper?date=2027-02-30');
  assert.equal(bad.status, 400); assert.match(String(bad.body), /YYYY-MM-DD/); assert.match(bad.headers['content-type'], /text\/plain/);
  const post = await call('/api/wallpaper', 'POST');
  assert.equal(post.status, 405);
});
test('dates outside 2027 are accepted: before = empty garden, after = full garden', async () => {
  assert.equal((await call('/api/wallpaper?date=2026-12-31')).headers['x-days-bloomed'], '0');
  assert.equal((await call('/api/wallpaper?date=2028-01-01')).headers['x-days-bloomed'], '365');
});
