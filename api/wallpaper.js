'use strict';
const { renderWallpaper } = require('../lib/render');

// GET /api/wallpaper            -> today's wallpaper (Asia/Kolkata date)
// GET /api/wallpaper?date=2027-04-01 -> wallpaper as it looks on that day (for testing)
module.exports = (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET, HEAD');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Method not allowed. Use GET.');
    return;
  }
  try {
    const url = new URL(req.url, 'http://localhost');
    const date = url.searchParams.get('date') || undefined;
    const { png, state } = renderWallpaper(new Date(), date);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Length', png.length);
    res.setHeader('Content-Disposition', 'inline; filename="life-in-bloom-2027.png"');
    // Never cache: every request must be calculated fresh, in the browser, on Vercel's CDN and in Shortcuts.
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    res.setHeader('CDN-Cache-Control', 'no-store');
    res.setHeader('Vercel-CDN-Cache-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('X-Days-Bloomed', String(state.bloomed));
    res.setHeader('X-Days-Left', String(state.remaining));
    res.setHeader('X-Percent-Left', String(state.percentRemaining));
    res.setHeader('X-Calendar-Date', `${state.date.year}-${String(state.date.month).padStart(2, '0')}-${String(state.date.day).padStart(2, '0')}`);
    res.end(req.method === 'HEAD' ? undefined : png);
  } catch (err) {
    const bad = err && err.code === 'BAD_DATE';
    res.statusCode = bad ? 400 : 500;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(bad ? err.message : 'Could not create the wallpaper: ' + (err && err.message));
  }
};
