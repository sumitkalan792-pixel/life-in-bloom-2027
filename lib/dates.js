'use strict';
// Date logic for Life in Bloom 2027. All "today" decisions use Asia/Kolkata.

const TIMEZONE = 'Asia/Kolkata';
const YEAR = 2027;
const TOTAL_DAYS = 365;

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

const QUOTES = [
  'A new year, a tender beginning.',
  'Soft hearts bloom quietly.',
  'Bloom at your own pace.',
  'Good things grow slowly.',
  'Becoming takes time.',
  'In my blooming era.',
  'Grow toward the light.',
  'Wild, bright and unafraid.',
  'Every petal has its season.',
  'Golden days, gentle growth.',
  'Rest is part of the bloom.',
  'Still time to grow.',
];

const dtf = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit',
});

/** Calendar date (year, month, day) of an instant, as seen in Asia/Kolkata. */
function istDateOf(instant) {
  const parts = {};
  for (const p of dtf.formatToParts(instant)) parts[p.type] = p.value;
  return { year: +parts.year, month: +parts.month, day: +parts.day };
}

/** Parse "YYYY-MM-DD". Returns {year,month,day} or null if invalid/not a real date. */
function parseDateParam(text) {
  if (typeof text !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
  if (!m) return null;
  const year = +m[1], month = +m[2], day = +m[3];
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return null;
  return { year, month, day };
}

function daysBetween(a, b) {
  return Math.round((Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / 86400000);
}

/** Whole-number percent of the year remaining, never showing 100% / 0% unless truly so. */
function percentRemaining(remaining) {
  if (remaining >= TOTAL_DAYS) return 100;
  if (remaining <= 0) return 0;
  const p = Math.round((remaining / TOTAL_DAYS) * 100);
  return Math.min(99, Math.max(1, p));
}

/**
 * Work out everything the wallpaper needs.
 * @param {Date} now - current instant
 * @param {string|undefined} dateParam - optional "YYYY-MM-DD" override
 */
function getCalendarState(now, dateParam) {
  let ymd;
  if (dateParam !== undefined && dateParam !== null && dateParam !== '') {
    ymd = parseDateParam(dateParam);
    if (!ymd) {
      const err = new Error('Invalid date. Use the format YYYY-MM-DD, for example 2027-04-01.');
      err.code = 'BAD_DATE';
      throw err;
    }
  } else {
    ymd = istDateOf(now);
  }
  const dayNumber = daysBetween({ year: YEAR, month: 1, day: 1 }, ymd) + 1; // Jan 1 2027 = 1
  const bloomed = Math.min(TOTAL_DAYS, Math.max(0, dayNumber));
  const remaining = TOTAL_DAYS - bloomed;
  const phase = dayNumber < 1 ? 'before' : dayNumber > TOTAL_DAYS ? 'after' : 'during';
  let monthIndex = 0;
  if (phase === 'during') monthIndex = ymd.month - 1;
  else if (phase === 'after') monthIndex = 11;
  return {
    date: ymd, dayNumber, phase, bloomed, remaining,
    percentRemaining: percentRemaining(remaining),
    monthIndex, monthName: MONTH_NAMES[monthIndex], quote: QUOTES[monthIndex],
    todayIndex: phase === 'during' ? dayNumber - 1 : -1,
  };
}

/** Month (0-11) that a plant index (0-364) belongs to in 2027. */
function monthOfPlant(index) {
  const d = new Date(Date.UTC(YEAR, 0, 1 + index));
  return d.getUTCMonth();
}

module.exports = { TIMEZONE, YEAR, TOTAL_DAYS, MONTH_NAMES, QUOTES, istDateOf, parseDateParam,
  daysBetween, percentRemaining, getCalendarState, monthOfPlant };
