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
