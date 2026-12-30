'use strict';
const { renderWallpaper } = require('../lib/render');
const { renderCustom } = require('../lib/engine');
const { parseRequest } = require('../lib/params');
const { getCalendarState } = require('../lib/dates');

// GET /api/wallpaper                                   -> the original iPhone wallpaper (unchanged, for existing Shortcuts)
// GET /api/wallpaper?platform=windows&width=1920&height=1080&theme=dark&date=2027-04-01
//   platform: ios | android | windows | macos      (optional; gives sensible default sizes)
//   width, height: your screen size in pixels      (optional; both or neither)
//   theme: light | dark                            (default light)
//   format: auto | png | jpg                       (default auto)
//   date: YYYY-MM-DD                               (optional, for testing)
function send(res, status, headers, body) {
  res.statusCode = status;
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(body);
}
const NO_CACHE = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0', 'CDN-Cache-Control': 'no-store',
  'Vercel-CDN-Cache-Control': 'no-store', Pragma: 'no-cache', Expires: '0',
};
const ymd = (s) => `${s.date.year}-${String(s.date.month).padStart(2, '0')}-${String(s.date.day).padStart(2, '0')}`;

// Cache only public daily images. A one-minute buffer accounts for response transit.
function dailyHeaders(req, url, state, completedAt) {
  if (url.searchParams.has('date') || req.headers?.authorization || req.headers?.range) return NO_CACHE;
  const seen = new Set();
  for (const key of url.searchParams.keys()) {
    if (!['platform','width','height','theme','format'].includes(key) || seen.has(key)) return NO_CACHE;
    seen.add(key);
  }
  const { year, month, day } = state.date;
  // Midnight in India is 18:30 UTC on this same calendar date.
  const expires = Date.UTC(year, month - 1, day, 18, 30);
  const ttl = Math.floor((expires - completedAt) / 1000) - 60;
  if (ttl <= 0) return NO_CACHE;
  return {
    'Cache-Control': 'public, max-age=0, must-revalidate',
    'Vercel-CDN-Cache-Control': 'public, max-age=' + ttl + ', must-revalidate',
  };
}

module.exports = (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return send(res, 405, { Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' }, 'Method not allowed. Use GET.');
  }
  try {
    const url = new URL(req.url, 'http://localhost');
    const p = parseRequest(url.searchParams);
    const now = new Date();
    const state = getCalendarState(now, p.date); // also validates the date
    const info = {
      'X-Days-Bloomed': String(state.bloomed), 'X-Days-Left': String(state.remaining), 'X-Percent-Left': String(state.percentRemaining),
      'X-Calendar-Date': ymd(state), 'X-Layout-Size': `${p.outWidth}x${p.outHeight}`, 'X-Theme': p.theme,
    };
    if (p.scaledDown) info['X-Size-Note'] = `Requested ${p.width}x${p.height}; drawn at ${p.outWidth}x${p.outHeight} (same shape) to save server resources`;
    if (req.method === 'HEAD') { // cheap: answer without drawing
      return send(res, 200, { 'Content-Type': p.format === 'jpg' ? 'image/jpeg' : 'image/png', ...NO_CACHE, ...info }, undefined);
    }
    let out;
    if (p.legacy) {
      const r = renderWallpaper(now, p.date);
      out = { buffer: r.png, contentType: 'image/png' };
    } else {
      out = renderCustom({ now, date: p.date, platform: p.platform, outWidth: p.outWidth, outHeight: p.outHeight, theme: p.theme, format: p.format });
    }
    const finished = Date.now();
    // Discard an image if the day changed while rendering it.
    if (!p.date && ymd(getCalendarState(new Date(finished))) !== ymd(state)) {
      if (!req.bloomRetried) {
        req.bloomRetried = true;
        return module.exports(req, res);
      }
      return send(res, 503, { ...NO_CACHE, 'Retry-After': '1' }, 'Please retry.');
    }
    const ext = out.contentType === 'image/jpeg' ? 'jpg' : 'png';
    send(res, 200, {
      'Content-Type': out.contentType, 'Content-Length': out.buffer.length,
      'Content-Disposition': `inline; filename="life-in-bloom-2027.${ext}"`, ...dailyHeaders(req, url, state, finished), ...info,
    }, out.buffer);
  } catch (err) {
    const bad = err && (err.code === 'BAD_DATE' || err.code === 'BAD_PARAM');
    send(res, bad ? 400 : 500, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
      bad ? err.message : 'Could not create the wallpaper.');
  }
};
