'use strict';
// Reads and validates the query string of /api/wallpaper.

const PLATFORMS = {
  ios: { width: 1179, height: 2556 },       // iPhone 16
  android: { width: 1080, height: 2400 },
  windows: { width: 1920, height: 1080 },
  macos: { width: 2560, height: 1600 },
};
const ALIASES = { iphone: 'ios', ipad: 'ios', ios: 'ios', android: 'android', windows: 'windows', win: 'windows', win10: 'windows', win11: 'windows',
  macos: 'macos', mac: 'macos', osx: 'macos', darwin: 'macos' };

// This release is light-theme only. The dark-theme drawing code is kept in lib/engine.js and lib/flowers.js
// for a future release; adding 'dark' here is all that is needed to switch it back on in the API.
const SUPPORTED_THEMES = ['light'];

const LIMITS = {
  minSide: 320,            // smallest accepted width or height
  maxSide: 7680,           // largest accepted request (8K)
  minAspect: 0.40,         // width / height, tallest accepted (about 9:22)
  maxAspect: 3.6,          // widest accepted (32:9 super-ultrawide)
  maxOutLongEdge: 3840,    // anything bigger is drawn smaller (same shape) to protect the free server
  maxOutPixels: 9216000,   // 3840 x 2400
  pngMaxPixels: 3300000,   // PNG above this would be too large for Vercel's 4.5 MB response limit
  maxBytes: 4300000,
};

function bad(message) { const e = new Error(message); e.code = 'BAD_PARAM'; return e; }

/**
 * @param {URLSearchParams} q
 * @returns {{legacy:boolean, platform:(string|null), width:number, height:number, outWidth:number, outHeight:number,
 *            scaledDown:boolean, theme:string, format:string, date:(string|undefined)}}
 */
function parseRequest(q) {
  const date = q.get('date') || undefined;
  const has = (k) => q.has(k) && q.get(k) !== '';
  const legacy = !['platform', 'width', 'height', 'theme', 'format'].some(has);
  if (legacy) {
    return { legacy: true, platform: 'ios', width: 1179, height: 2556, outWidth: 1179, outHeight: 2556, scaledDown: false, theme: 'light', format: 'png', date };
  }
  let platform = null;
  if (has('platform')) {
    platform = ALIASES[q.get('platform').trim().toLowerCase()];
    if (!platform) throw bad('Unknown platform. Use one of: ios, android, windows, macos.');
  }
  const wq = has('width'), hq = has('height');
  if (wq !== hq) throw bad('Please give both width and height (for example width=1920&height=1080), or neither.');
  let width, height;
  if (wq) {
    const w = q.get('width').trim(), h = q.get('height').trim();
    if (!/^\d{1,5}$/.test(w) || !/^\d{1,5}$/.test(h)) throw bad('width and height must be whole numbers of pixels, for example width=1920&height=1080.');
    width = +w; height = +h;
    if (width < LIMITS.minSide || height < LIMITS.minSide) throw bad(`width and height must each be at least ${LIMITS.minSide} pixels.`);
    if (width > LIMITS.maxSide || height > LIMITS.maxSide) throw bad(`width and height must each be at most ${LIMITS.maxSide} pixels.`);
    const aspect = width / height;
    if (aspect < LIMITS.minAspect || aspect > LIMITS.maxAspect) throw bad(`That screen shape is not supported (width ÷ height must be between ${LIMITS.minAspect} and ${LIMITS.maxAspect}).`);
  } else {
    const d = PLATFORMS[platform || 'ios'];
    width = d.width; height = d.height;
  }
  let theme = 'light';
  if (has('theme')) {
    theme = q.get('theme').trim().toLowerCase();
    if (!SUPPORTED_THEMES.includes(theme)) throw bad('Only the light theme is available. Leave out the theme parameter or use theme=light.');
  }
  // very large screens are drawn at a capped size with exactly the same shape
  let f = Math.min(1, LIMITS.maxOutLongEdge / Math.max(width, height), Math.sqrt(LIMITS.maxOutPixels / (width * height)));
  let outWidth = Math.round(width * f), outHeight = Math.round(height * f);
  const scaledDown = f < 1;
  let format = 'auto';
  if (has('format')) {
    format = q.get('format').trim().toLowerCase();
    if (format === 'jpeg') format = 'jpg';
    if (!['auto', 'png', 'jpg'].includes(format)) throw bad('format must be auto, png or jpg.');
  }
  const px = outWidth * outHeight;
  if (format === 'png' && px > LIMITS.pngMaxPixels) throw bad('PNG is only available up to about 3.3 megapixels (for example 1179x2556). Use format=jpg for larger screens.');
  if (format === 'auto') format = px <= LIMITS.pngMaxPixels ? 'png' : 'jpg';
  return { legacy: false, platform, width, height, outWidth, outHeight, scaledDown, theme, format, date };
}

module.exports = { PLATFORMS, LIMITS, SUPPORTED_THEMES, parseRequest };
