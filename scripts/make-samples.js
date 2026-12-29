'use strict';
// Writes the five sample wallpapers into /samples.  Run:  npm run samples
const fs = require('fs');
const path = require('path');
const { renderWallpaper } = require('../lib/render');
const dir = path.join(__dirname, '..', 'samples');
fs.mkdirSync(dir, { recursive: true });
const days = { 'january-1': '2027-01-01', 'april-1': '2027-04-01', 'july-1': '2027-07-01', 'october-1': '2027-10-01', 'december-31': '2027-12-31' };
for (const [name, date] of Object.entries(days)) {
  const { png, state } = renderWallpaper(new Date(), date);
  fs.writeFileSync(path.join(dir, `sample-${name}.png`), png);
  console.log(`${name}: ${state.bloomed} bloomed, ${state.remaining} left, ${state.percentRemaining}% left, ${(png.length / 1048576).toFixed(2)} MB`);
}

// ---- one sample for every supported screen shape (landscape + portrait, light + dark) ----
const { renderCustom } = require('../lib/engine');
const { parseRequest } = require('../lib/params');
const shapes = [
  ['phone-19.5x9-iphone', 1179, 2556, 'ios', 'light', '2027-07-01'],
  ['phone-20x9-android', 1080, 2400, 'android', 'light', '2027-10-01'],
  ['phone-16x9-portrait', 1080, 1920, 'android', 'light', '2027-04-01'],
  ['tablet-3x4-portrait', 1536, 2048, null, 'light', '2027-07-01'],
  ['desktop-16x9-1080p', 1920, 1080, 'windows', 'light', '2027-07-01'],
  ['desktop-16x9-4k', 3840, 2160, 'windows', 'light', '2027-12-31'],
  ['desktop-16x10-mac', 2560, 1600, 'macos', 'light', '2027-10-01'],
  ['desktop-3x2-surface', 2256, 1504, 'windows', 'light', '2027-01-01'],
  ['desktop-4x3', 1600, 1200, null, 'light', '2027-04-01'],
  ['desktop-21x9-ultrawide', 2560, 1080, 'windows', 'light', '2027-07-01'],
  ['desktop-32x9-superwide', 3840, 1080, 'windows', 'light', '2027-10-01'],
];
const dir2 = path.join(dir, 'aspect-ratios');
fs.mkdirSync(dir2, { recursive: true });
for (const [name, w, h, platform, theme, date] of shapes) {
  const q = new URLSearchParams({ width: String(w), height: String(h), theme }); if (platform) q.set('platform', platform);
  const p = parseRequest(q);
  const r = renderCustom({ now: new Date(), date, platform, outWidth: p.outWidth, outHeight: p.outHeight, theme, format: 'jpg' });
  const file = `${name}_${w}x${h}_${theme}_${date}.${r.contentType === 'image/jpeg' ? 'jpg' : 'png'}`;
  fs.writeFileSync(path.join(dir2, file), r.buffer);
  console.log(`${file}: ${r.layout.orientation} ${r.layout.cols}x${r.layout.rows}, ${(r.buffer.length / 1048576).toFixed(2)} MB`);
}
