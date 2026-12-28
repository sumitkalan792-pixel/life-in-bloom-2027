'use strict';
const { getCalendarState } = require('../lib/dates');

// GET /api/status[?date=YYYY-MM-DD] -> tiny JSON: which calendar day it is (India time) and the counts.
// The Windows, macOS and Android updaters use it to skip downloading when nothing has changed.
module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('CDN-Cache-Control', 'no-store');
  res.setHeader('Vercel-CDN-Cache-Control', 'no-store');
  try {
    const url = new URL(req.url, 'http://localhost');
    const s = getCalendarState(new Date(), url.searchParams.get('date') || undefined);
    const pad = (n) => String(n).padStart(2, '0');
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ date: `${s.date.year}-${pad(s.date.month)}-${pad(s.date.day)}`, phase: s.phase, bloomed: s.bloomed, remaining: s.remaining, percentRemaining: s.percentRemaining, timezone: 'Asia/Kolkata' }));
  } catch (e) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end(e.message);
  }
};
