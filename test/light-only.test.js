'use strict';
// Release rule: Life in Bloom 2027 is light-theme only on every platform.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const E = require('../lib/engine');
const { renderWallpaper } = require('../lib/render');
const { parseRequest } = require('../lib/params');
const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const walk = (d) => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);

test('no client detects the system theme or offers a theme setting', () => {
  const files = walk('clients').filter((f) => /\.(ps1|sh|command|kt|xml|md|bat|kts)$/.test(f));
  assert.ok(files.length > 15);
  const banned = [/AppleInterfaceStyle/, /SystemUsesLightTheme/, /AppsUseLightTheme/, /UI_MODE_NIGHT/, /uiMode/, /-Theme\b/, /\bTHEME=(auto|dark)/, /theme=dark/i, /"system"/, /Follow my phone/, /Night garden/i, /Dark \(/];
  for (const f of files) { const s = read(f); for (const re of banned) assert.ok(!re.test(s), `${f} contains ${re}`); }
  // every download address in the clients asks for the light theme explicitly
  for (const f of ['clients/windows/LifeInBloom-Update.ps1', 'clients/macos/lifeinbloom-update.sh', 'clients/android-app/app/src/main/java/app/lifeinbloom/wallpaper/WallpaperUpdater.kt']) assert.match(read(f), /theme=(\$theme|\$THEME_USED)/i, f);
  assert.match(read('clients/windows/LifeInBloom-Update.ps1'), /\$theme = 'light'/);
  assert.match(read('clients/macos/lifeinbloom-update.sh'), /THEME_USED=light/);
  assert.match(read('clients/android-app/app/src/main/java/app/lifeinbloom/wallpaper/WallpaperUpdater.kt'), /val theme = "light"/);
  assert.match(read('clients/android-macrodroid/README.md'), /theme=light/);
});
test('no user-facing theme selector in the preview page, Android screen or documentation', () => {
  assert.ok(!/id="theme"/.test(read('public/index.html')) && !/Dark/.test(read('public/index.html')));
  const main = read('clients/android-app/app/src/main/java/app/lifeinbloom/wallpaper/MainActivity.kt');
  assert.ok(!/theme/i.test(main.replace(/Theme\./g, '')), 'MainActivity must not mention themes');
  assert.ok(!/theme/i.test(read('clients/android-app/app/src/main/java/app/lifeinbloom/wallpaper/Prefs.kt')));
  for (const f of walk('docs').concat(['README.md'])) { const s = read(f); assert.ok(!/theme=dark|dark theme|dark mode|-Theme dark|THEME=auto/i.test(s.replace(/whatever[^.]*Dark Mode[^.]*\./gi, '').replace(/the dark[^.]*kept[^.]*\./gi, '').replace(/dark-theme[^)]*\)/gi, '').replace(/dark drawing code[^)]*\)/gi, '')), `${f} still advertises a dark theme`); }
});
test('the API serves light only and refuses anything else', () => {
  assert.equal(parseRequest(new URLSearchParams('platform=windows')).theme, 'light');
  assert.throws(() => parseRequest(new URLSearchParams('theme=dark')), (e) => e.code === 'BAD_PARAM');
});
test('the dark drawing code is still inside the project for a future release', () => {
  const svg = E.buildSVG(require('../lib/dates').getCalendarState(new Date('2027-01-01T00:00:00Z'), '2027-07-01'), E.computeLayout(1179, 2556), 'dark', 1179, 2556);
  assert.ok(svg.includes('data-theme="dark"'));
  assert.ok(fs.existsSync(path.join(ROOT, 'assets/sprites/paper-dark.png')));
});
test('approved light design is unchanged (pixel-for-pixel fingerprints recorded before this release)', () => {
  const sha = (b) => crypto.createHash('sha256').update(b).digest('hex').slice(0, 16);
  const NOW = new Date('2027-01-01T00:00:00Z');
  const expected = JSON.parse(fs.readFileSync(path.join(__dirname, 'light-design-fingerprints.json'), 'utf8'));
  assert.equal(sha(renderWallpaper(new Date(), '2027-04-01').png), expected.legacy);
  const cases = { ios: [1179, 2556, 'ios', 'png'], win: [1920, 1080, 'windows', 'jpg'], mac: [2560, 1600, 'macos', 'jpg'], and: [1080, 2400, 'android', 'png'], tab: [1536, 2048, null, 'jpg'] };
  for (const [k, [w, h, platform, format]] of Object.entries(cases)) assert.equal(sha(E.renderCustom({ now: NOW, date: '2027-07-01', platform, outWidth: w, outHeight: h, theme: 'light', format }).buffer), expected[k], k);
});
