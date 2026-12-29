'use strict';
// Tests for the Windows / macOS / Android helper packages.
// The macOS scripts are run for real (with fake "macOS-only" tools), the Windows scripts need PowerShell 7 ("pwsh")
// and are skipped when it is not installed. Android code is only checked for structure (it cannot be compiled here).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile, spawnSync } = require('child_process');
const server = require('../scripts/dev-server');

const ROOT = path.join(__dirname, '..');
const run = (cmd, args, opts) => new Promise((resolve) => execFile(cmd, args, { timeout: 180000, ...opts }, (err, stdout, stderr) => resolve({ code: err ? (err.code === undefined ? 1 : err.code) : 0, stdout, stderr })));
const has = (cmd) => spawnSync('sh', ['-c', `command -v ${cmd}`]).status === 0;
const PWSH = process.env.PWSH || (has('pwsh') ? 'pwsh' : fs.existsSync('/tmp/pwsh/pwsh') ? '/tmp/pwsh/pwsh' : null);
const jpegSize = (f) => { const b = fs.readFileSync(f); let i = 2; while (i < b.length) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1]; if (m >= 0xc0 && m <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + b.readUInt16BE(i + 2); } return null; };

let port;
test.before(() => new Promise((r) => server.listen(0, () => { port = server.address().port; r(); })));
test.after(() => new Promise((r) => server.close(r)));

test('macOS: scripts are valid bash and are executable', { skip: !has('bash') }, async () => {
  for (const f of fs.readdirSync(path.join(ROOT, 'clients/macos'))) {
    const p = path.join(ROOT, 'clients/macos', f);
    const r = await run('bash', ['-n', p]); assert.equal(r.code, 0, `${f}: ${r.stderr}`);
    assert.ok(fs.statSync(p).mode & 0o100, `${f} should be executable`);
  }
});
test('macOS: install, daily update logic, skip when current, resolution/theme change, uninstall', { skip: !has('bash') || !has('curl') || !has('awk') }, async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lib-mac-'));
  const stub = path.join(tmp, 'stub'); fs.mkdirSync(stub);
  fs.writeFileSync(path.join(stub, 'system_profiler'), `#!/bin/bash
cat <<'OUT'
      Displays:
        DELL U2723QE:
          Resolution: 3840 x 2160 (2160p/4K UHD 1 - Ultra High Definition)
          Main Display: No
        Color LCD:
          Resolution: 3024 x 1964 Retina
          UI Looks like: 1512 x 982 @ 120.00Hz
          Main Display: Yes
OUT
`, { mode: 0o755 });
  fs.writeFileSync(path.join(stub, 'defaults'), '#!/bin/bash\necho Dark\n', { mode: 0o755 });
  const appDir = path.join(tmp, 'app'), agents = path.join(tmp, 'agents');
  const env = { ...process.env, PATH: `${stub}:${process.env.PATH}`, LIB_ROOT: appDir, LIB_AGENTS_DIR: agents, LIB_NO_APPLY: '1', LIB_NO_LAUNCHCTL: '1', LIB_SKIP_OS_CHECK: '1', LIB_FAST: '1', HOME: tmp };
  const base = `http://localhost:${port}`;
  let r = await run('bash', [path.join(ROOT, 'clients/macos/install.sh'), base, 'auto'], { env });
  assert.equal(r.code, 0, r.stdout + r.stderr);
  const plist = fs.readFileSync(path.join(agents, 'com.lifeinbloom.wallpaper.plist'), 'utf8');
  for (const k of ['RunAtLoad', 'StartInterval', 'StartCalendarInterval', 'lifeinbloom-update.sh']) assert.ok(plist.includes(k), k);
  let pics = fs.readdirSync(path.join(appDir, 'wallpapers')).filter((f) => f.endsWith('.jpg'));
  assert.equal(pics.length, 1); assert.match(pics[0], /3024x1964-light/); // main display, real pixels; always light even though the stubbed `defaults` says Dark Mode
  assert.deepEqual(jpegSize(path.join(appDir, 'wallpapers', pics[0])), [3024, 1964]);
  const upd = path.join(appDir, 'lifeinbloom-update.sh');
  r = await run('bash', [upd], { env: { ...env, LIB_VERBOSE: '1' } }); assert.match(r.stdout, /Already up to date/);
  fs.writeFileSync(path.join(appDir, 'config'), `BASE_URL=${base}\nTHEME=dark\n`); // an old THEME line must be ignored
  r = await run('bash', [upd], { env: { ...env, LIB_WIDTH: '2880', LIB_HEIGHT: '1800', LIB_VERBOSE: '1' } }); assert.equal(r.code, 0, r.stdout + r.stderr); assert.match(r.stdout, /2880x1800, light/); assert.ok(!/dark/.test(r.stdout));
  fs.writeFileSync(path.join(appDir, 'config'), 'BASE_URL=http://localhost:1\n');
  r = await run('bash', [upd], { env: { ...env, LIB_WIDTH: '1440', LIB_HEIGHT: '900', LIB_VERBOSE: '1' } }); assert.equal(r.code, 1); assert.match(r.stdout, /could not reach/);
  assert.ok(fs.readdirSync(path.join(appDir, 'wallpapers')).filter((f) => f.endsWith('.jpg')).length >= 2); // old wallpaper kept when offline
  r = await run('bash', [path.join(ROOT, 'clients/macos/uninstall.sh')], { env }); assert.equal(r.code, 0);
  assert.ok(!fs.existsSync(appDir)); assert.ok(!fs.existsSync(path.join(agents, 'com.lifeinbloom.wallpaper.plist')));
});
test('Windows: PowerShell scripts have no syntax errors', { skip: !PWSH }, async () => {
  for (const f of ['LifeInBloom-Update', 'Install-LifeInBloom', 'Uninstall-LifeInBloom']) {
    const p = path.join(ROOT, 'clients/windows', `${f}.ps1`);
    const r = await run(PWSH, ['-NoProfile', '-Command', `$e=$null;$t=$null;[void][System.Management.Automation.Language.Parser]::ParseFile('${p}',[ref]$t,[ref]$e); if($e.Count){$e|%{$_.Message};exit 1}`], { env: { ...process.env, DOTNET_SYSTEM_GLOBALIZATION_INVARIANT: '1' } });
    assert.equal(r.code, 0, `${f}: ${r.stdout}${r.stderr}`);
  }
});
test('Windows: updater downloads the right size, skips when current, re-downloads on a size change', { skip: !PWSH }, async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lib-win-'));
  fs.writeFileSync(path.join(tmp, 'config.json'), JSON.stringify({ baseUrl: `http://localhost:${port}`, theme: 'dark' }));
  const script = path.join(ROOT, 'clients/windows/LifeInBloom-Update.ps1');
  const env = { ...process.env, DOTNET_SYSTEM_GLOBALIZATION_INVARIANT: '1', LIB_ROOT: tmp, LIB_NO_APPLY: '1', LIB_WIDTH: '1920', LIB_HEIGHT: '1080' };
  let r = await run(PWSH, ['-NoProfile', '-File', script, '-Interactive'], { env }); assert.equal(r.code, 0, r.stdout + r.stderr); assert.match(r.stdout, /1920 x 1080, light/);
  assert.ok(!/dark/.test(r.stdout));
  let pics = fs.readdirSync(path.join(tmp, 'wallpapers')).filter((f) => f.endsWith('.jpg')); assert.equal(pics.length, 1);
  assert.deepEqual(jpegSize(path.join(tmp, 'wallpapers', pics[0])), [1920, 1080]);
  r = await run(PWSH, ['-NoProfile', '-File', script, '-Interactive'], { env }); assert.match(r.stdout, /Already up to date/);
  r = await run(PWSH, ['-NoProfile', '-File', script, '-Interactive'], { env: { ...env, LIB_WIDTH: '2560', LIB_HEIGHT: '1440' } }); assert.match(r.stdout, /2560 x 1440/);
  assert.equal(fs.readdirSync(path.join(tmp, 'wallpapers')).filter((f) => f.endsWith('.jpg')).length, 2);
  fs.writeFileSync(path.join(tmp, 'config.json'), JSON.stringify({ baseUrl: 'http://localhost:1' }));
  r = await run(PWSH, ['-NoProfile', '-File', script], { env: { ...env, LIB_WIDTH: '1280', LIB_HEIGHT: '720' } }); assert.equal(r.code, 1); assert.match(fs.readFileSync(path.join(tmp, 'update.log'), 'utf8'), /ERROR/);
});
test('Windows/macOS/Android packages contain every file the guides mention', () => {
  const need = ['windows/Install.bat', 'windows/Uninstall.bat', 'windows/Install-LifeInBloom.ps1', 'windows/Uninstall-LifeInBloom.ps1', 'windows/LifeInBloom-Update.ps1',
    'macos/Install.command', 'macos/Uninstall.command', 'macos/install.sh', 'macos/uninstall.sh', 'macos/lifeinbloom-update.sh',
    'android-app/settings.gradle.kts', 'android-app/app/build.gradle.kts', 'android-app/app/src/main/AndroidManifest.xml',
    'android-app/app/src/main/java/app/lifeinbloom/wallpaper/MainActivity.kt', 'android-app/app/src/main/java/app/lifeinbloom/wallpaper/WallpaperUpdater.kt',
    'android-macrodroid/README.md'];
  for (const f of need) assert.ok(fs.existsSync(path.join(ROOT, 'clients', f)), f);
});
test('Android app asks for only two permissions and has no ads/tracking libraries', () => {
  const manifest = fs.readFileSync(path.join(ROOT, 'clients/android-app/app/src/main/AndroidManifest.xml'), 'utf8');
  const perms = [...manifest.matchAll(/uses-permission android:name="([^"]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(perms, ['android.permission.INTERNET', 'android.permission.SET_WALLPAPER']);
  const gradle = fs.readFileSync(path.join(ROOT, 'clients/android-app/app/build.gradle.kts'), 'utf8');
  const deps = [...gradle.matchAll(/implementation\("([^"]+)"\)/g)].map((m) => m[1]);
  assert.deepEqual(deps.map((d) => d.split(':').slice(0, 2).join(':')).sort(), ['androidx.core:core-ktx', 'androidx.work:work-runtime-ktx']);
  assert.ok(manifest.includes('usesCleartextTraffic="false"'));
});
