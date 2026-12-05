'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../lib/dates');

const at = (iso, param) => D.getCalendarState(new Date(iso), param);

test('January 1 2027 has exactly one bloomed flower', () => {
  const s = at('2027-01-01T05:00:00Z');
  assert.equal(s.phase, 'during'); assert.equal(s.bloomed, 1); assert.equal(s.remaining, 364); assert.equal(s.todayIndex, 0);
});
test('December 31 2027 shows all 365 flowers', () => {
  const s = at('2027-12-31T05:00:00Z');
  assert.equal(s.bloomed, 365); assert.equal(s.remaining, 0); assert.equal(s.percentRemaining, 0); assert.equal(s.phase, 'during');
});
test('before 2027 the garden is unbloomed', () => {
  for (const d of ['2026-12-31', '2026-06-01', '2020-01-01']) {
    const s = at('2026-12-31T05:00:00Z', d);
    assert.equal(s.bloomed, 0); assert.equal(s.remaining, 365); assert.equal(s.phase, 'before'); assert.equal(s.percentRemaining, 100); assert.equal(s.todayIndex, -1);
  }
});
test('after 2027 the completed garden is kept', () => {
  for (const d of ['2028-01-01', '2028-06-30', '2035-03-03']) {
    const s = at('2027-01-01T00:00:00Z', d);
    assert.equal(s.bloomed, 365); assert.equal(s.remaining, 0); assert.equal(s.phase, 'after'); assert.equal(s.monthName, 'December');
  }
});
test('every day of 2027 counts up by exactly one', () => {
  let prev = 0;
  for (let i = 0; i < 365; i++) {
    const dt = new Date(Date.UTC(2027, 0, 1 + i));
    const ymd = dt.toISOString().slice(0, 10);
    const s = at('2027-01-01T00:00:00Z', ymd);
    assert.equal(s.bloomed, prev + 1, ymd); assert.equal(s.bloomed + s.remaining, 365); assert.equal(s.dayNumber, i + 1);
    prev = s.bloomed;
  }
  assert.equal(prev, 365);
});
test('2027 is not a leap year: Feb has 28 days, Mar 1 is day 60', () => {
  assert.equal(at('2027-01-01T00:00:00Z', '2027-02-28').dayNumber, 59);
  assert.equal(at('2027-01-01T00:00:00Z', '2027-03-01').dayNumber, 60);
  assert.throws(() => at('2027-01-01T00:00:00Z', '2027-02-29'), /Invalid date/);
});
test('invalid date parameters are rejected', () => {
  for (const bad of ['abc', '2027-13-01', '2027-00-10', '2027-04-31', '27-04-01', '2027/04/01', '2027-4-1']) {
    assert.throws(() => at('2027-01-01T00:00:00Z', bad), (e) => e.code === 'BAD_DATE', bad);
  }
});
test('Asia/Kolkata timezone: day changes at 18:30 UTC (midnight IST)', () => {
  assert.equal(at('2026-12-31T18:29:59Z').bloomed, 0);          // still Dec 31 2026 in India
  assert.equal(at('2026-12-31T18:30:00Z').bloomed, 1);          // Jan 1 2027 00:00 IST
  assert.equal(at('2027-12-31T18:29:59Z').bloomed, 365);        // last second of Dec 31 in India
  assert.equal(at('2027-12-31T18:29:59Z').phase, 'during');
  assert.equal(at('2027-12-31T18:30:00Z').phase, 'after');      // Jan 1 2028 in India
  // 20:00 UTC on 14 June is already 15 June in India (01:30 IST)
  assert.deepEqual(D.istDateOf(new Date('2027-06-14T20:00:00Z')), { year: 2027, month: 6, day: 15 });
  assert.equal(at('2027-06-14T20:00:00Z').dayNumber, 166);
  assert.equal(at('2027-06-14T18:00:00Z').dayNumber, 165);
});
test('timezone result does not depend on the server timezone', () => {
  const before = process.env.TZ;
  const out = [];
  for (const tz of ['UTC', 'America/Los_Angeles', 'Pacific/Auckland']) { process.env.TZ = tz; out.push(at('2027-03-10T23:00:00Z').dayNumber); }
  if (before === undefined) delete process.env.TZ; else process.env.TZ = before;
  assert.deepEqual(out, [out[0], out[0], out[0]]);
  assert.equal(out[0], 70); // 11 March in India
});
test('percentage remaining is accurate and never shows a false 100% or 0%', () => {
  assert.equal(D.percentRemaining(365), 100);
  assert.equal(D.percentRemaining(364), 99);
  assert.equal(D.percentRemaining(274), 75);
  assert.equal(D.percentRemaining(183), 50);
  assert.equal(D.percentRemaining(91), 25);
  assert.equal(D.percentRemaining(1), 1);
  assert.equal(D.percentRemaining(0), 0);
  for (let r = 0; r <= 365; r++) { const p = D.percentRemaining(r); assert.ok(p >= 0 && p <= 100); if (r > 0 && r < 365) assert.ok(p >= 1 && p <= 99); }
});
test('plants map to the right months (31/28/31/30/31/30/31/31/30/31/30/31)', () => {
  const counts = new Array(12).fill(0);
  for (let i = 0; i < 365; i++) counts[D.monthOfPlant(i)]++;
  assert.deepEqual(counts, [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]);
  assert.equal(D.monthOfPlant(0), 0); assert.equal(D.monthOfPlant(30), 0); assert.equal(D.monthOfPlant(31), 1);
  assert.equal(D.monthOfPlant(59), 2); assert.equal(D.monthOfPlant(364), 11);
});
test('twelve different monthly quotes', () => {
  assert.equal(D.QUOTES.length, 12); assert.equal(new Set(D.QUOTES).size, 12);
  assert.equal(at('2027-01-01T00:00:00Z', '2027-06-20').quote, 'In my blooming era.');
  assert.equal(at('2027-01-01T00:00:00Z', '2026-05-01').monthName, 'January');
});
