'use strict';
// Procedural foliage for the wallpaper background: leaves, bougainvillea, jasmine, and cast shadows.
const f1 = (n) => Math.round(n * 100) / 100;

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const bez = (p, t) => { const u = 1 - t; return [u * u * u * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t * t * t * p[3][0], u * u * u * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t * t * t * p[3][1]]; };
const bezTan = (p, t) => { const e = 0.01; const a = bez(p, Math.max(0, t - e)), b = bez(p, Math.min(1, t + e)); return Math.atan2(b[1] - a[1], b[0] - a[0]); };

const SHADOW = '#5b4a33';

function leafSVG(it, mode) {
  const { x, y, rot, len, w, g } = it;
  const d = `M0 0 C${f1(w * .8)} ${f1(-len * .2)} ${f1(w * .62)} ${f1(-len * .72)} 0 ${f1(-len)} C${f1(-w * .62)} ${f1(-len * .72)} ${f1(-w * .8)} ${f1(-len * .2)} 0 0Z`;
  if (mode === 'shadow') return `<path transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)})" d="${d}" fill="${SHADOW}"/>`;
  const veins = `<path d="M0 0 L0 ${f1(-len * .93)}" stroke="#2f4a22" stroke-width="${f1(Math.max(.8, len * .02))}" opacity=".55" fill="none"/>` +
    [.2, .36, .52, .66].map((t) => `<path d="M0 ${f1(-len * t)} Q${f1(w * .22)} ${f1(-len * (t + .04))} ${f1(w * .38)} ${f1(-len * (t + .1))} M0 ${f1(-len * t)} Q${f1(-w * .22)} ${f1(-len * (t + .04))} ${f1(-w * .38)} ${f1(-len * (t + .1))}" stroke="#2f4a22" stroke-width="${f1(Math.max(.5, len * .011))}" opacity=".3" fill="none"/>`).join('');
  return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)})"><path d="${d}" fill="url(#fl${g})" stroke="#2f4a22" stroke-width="1" stroke-opacity=".5"/>${veins}<path d="M0 0 C${f1(w * .5)} ${f1(-len * .2)} ${f1(w * .4)} ${f1(-len * .6)} 0 ${f1(-len * .9)}" fill="url(#flHi)" opacity=".5"/></g>`;
}

function bractSVG(it, mode) {
  const { x, y, rot, s, g } = it;
  const d = 'M0 0 C-10 -5 -13 -17 -2 -26 C0 -27 1 -27 2 -26 C13 -17 10 -5 0 0Z';
  if (mode === 'shadow') return `<path transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)}) scale(${s})" d="${d}" fill="${SHADOW}"/>`;
  return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)}) scale(${s})"><path d="${d}" fill="url(#bg${g})" stroke="#8a0f4f" stroke-width=".5" stroke-opacity=".55"/><path d="M0 -2 L0 -22 M0 -8 L-5 -15 M0 -8 L5 -15 M0 -14 L-3.5 -19 M0 -14 L3.5 -19" stroke="#8a0f4f" stroke-width=".4" opacity=".4" fill="none"/></g>`;
}

function jasmineSVG(it, mode) {
  const { x, y, rot, s } = it;
  const petal = 'M0 0 C-5 -4 -6 -13 0 -17 C6 -13 5 -4 0 0Z';
  if (mode === 'shadow') {
    let sh = ''; for (let i = 0; i < 5; i++) sh += `<path transform="rotate(${i * 72})" d="${petal}" fill="${SHADOW}"/>`;
    return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)}) scale(${s})">${sh}</g>`;
  }
  let p = '';
  for (let i = 0; i < 5; i++) p += `<path transform="rotate(${i * 72})" d="${petal}" fill="url(#jg)" stroke="#c9bfa6" stroke-width=".4" stroke-opacity=".7"/><path transform="rotate(${i * 72})" d="M0 -2 L0 -12" stroke="#cdbb9f" stroke-width=".35" opacity=".6"/>`;
  return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)}) scale(${s})">${p}<circle r="2.6" fill="#f6dd8a"/><circle r="1.2" fill="#d9a53a"/></g>`;
}

function budSVG(it, mode) {
  const { x, y, rot, s } = it;
  const d = 'M0 0 C-3 -4 -3 -11 0 -17 C3 -11 3 -4 0 0Z';
  if (mode === 'shadow') return `<path transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)}) scale(${s})" d="${d}" fill="${SHADOW}"/>`;
  return `<path transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)}) scale(${s})" d="${d}" fill="url(#budg)" stroke="#d4b8b0" stroke-width=".4"/>`;
}

function render(items, mode) {
  let s = '';
  for (const it of items) {
    if (it.kind === 'leaf') s += leafSVG(it, mode);
    else if (it.kind === 'bract') s += bractSVG(it, mode);
    else if (it.kind === 'jas') s += jasmineSVG(it, mode);
    else if (it.kind === 'bud') s += budSVG(it, mode);
    else if (it.kind === 'twig') s += mode === 'shadow'
      ? `<path d="${it.d}" fill="none" stroke="${SHADOW}" stroke-width="${it.w}" stroke-linecap="round"/>`
      : `<path d="${it.d}" fill="none" stroke="#5b4630" stroke-width="${it.w}" stroke-linecap="round"/><path d="${it.d}" fill="none" stroke="#8a7050" stroke-width="${f1(it.w * .35)}" stroke-linecap="round" transform="translate(-.8 -.6)" opacity=".6"/>`;
  }
  return s;
}

/**
 * A branch following a cubic curve, with leaves along it. Returns drawable items.
 * opts: leaves, leafLen:[min,max], leafW ratio, side spread, tipFlower: 'bract'|'jas'|null, flowerCount, seed
 */
function branch(P, o, R) {
  const items = [];
  const d = `M${f1(P[0][0])} ${f1(P[0][1])} C${f1(P[1][0])} ${f1(P[1][1])} ${f1(P[2][0])} ${f1(P[2][1])} ${f1(P[3][0])} ${f1(P[3][1])}`;
  items.push({ kind: 'twig', d, w: o.twig || 5 });
  const n = o.leaves;
  const leafItems = [], flowerItems = [];
  for (let i = 0; i < n; i++) {
    const t = .08 + (i / (n - 1)) * .92;
    const [x, y] = bez(P, t); const ang = bezTan(P, t) * 180 / Math.PI + 90; // pointing "up" local = forward
    const taper = 1 - t * (o.taper ?? .45);
    for (const side of [-1, 1]) {
      if (R() < (o.skip ?? .12)) continue;
      const len = (o.leafLen[0] + R() * (o.leafLen[1] - o.leafLen[0])) * taper;
      const spread = (o.spread ?? 52) + (R() - .5) * 30;
      leafItems.push({ kind: 'leaf', x, y, rot: ang + side * spread, len, w: len * (o.leafW ?? .36), g: 1 + Math.floor(R() * 3) });
    }
  }
  // tip leaf
  const [tx, ty] = bez(P, 1); leafItems.push({ kind: 'leaf', x: tx, y: ty, rot: bezTan(P, 1) * 180 / Math.PI + 90 + (R() - .5) * 20, len: o.leafLen[1] * .8, w: o.leafLen[1] * .8 * (o.leafW ?? .36), g: 1 });
  if (o.flower) {
    const nf = o.flowerCount || 8;
    for (let i = 0; i < nf; i++) {
      const t = .3 + R() * .72; const [x, y] = bez(P, t);
      const ang = bezTan(P, t) * 180 / Math.PI + 90 + (R() - .5) * 140;
      const jx = x + (R() - .5) * 26, jy = y + (R() - .5) * 26;
      const sc = (o.flowerScale || 1) * (o.flower === 'bract' ? 1 : .72) * (.8 + R() * .55);
      if (o.flower === 'bract') {
        const base = R() * 360, n3 = 3 + (R() < .4 ? 1 : 0);
        for (let k = 0; k < n3; k++) flowerItems.push({ kind: 'bract', x: jx, y: jy, rot: base + k * (360 / n3) + (R() - .5) * 30, s: sc * (.9 + R() * .25), g: 1 + Math.floor(R() * 3) });
        flowerItems.push({ kind: 'jas', x: jx, y: jy, rot: R() * 70, s: .17 * sc });
      } else {
        flowerItems.push({ kind: 'jas', x: jx, y: jy, rot: ang, s: sc * 1.05 });
        if (R() < .6) flowerItems.push({ kind: 'bud', x: jx + (R() - .5) * 20, y: jy + (R() - .5) * 20, rot: ang + (R() - .5) * 90, s: sc * .9 });
      }
    }
  }
  return { twig: items, leaves: leafItems, flowers: flowerItems };
}

const GRADIENT_DEFS = `
<linearGradient id="fl1" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#355a2a"/><stop offset=".5" stop-color="#4f7a3a"/><stop offset="1" stop-color="#7ea35a"/></linearGradient>
<linearGradient id="fl2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#3f6330"/><stop offset=".5" stop-color="#5f8a45"/><stop offset="1" stop-color="#93b36a"/></linearGradient>
<linearGradient id="fl3" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#2d4f26"/><stop offset=".55" stop-color="#46703a"/><stop offset="1" stop-color="#6d9450"/></linearGradient>
<linearGradient id="flHi" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#e9f5c9" stop-opacity=".55"/></linearGradient>
<linearGradient id="bg1" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#c2145f"/><stop offset=".6" stop-color="#e03b86"/><stop offset="1" stop-color="#f58bb8"/></linearGradient>
<linearGradient id="bg2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#a80f55"/><stop offset=".6" stop-color="#d12a78"/><stop offset="1" stop-color="#ee73a8"/></linearGradient>
<linearGradient id="bg3" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#d21c6b"/><stop offset=".6" stop-color="#ea4f95"/><stop offset="1" stop-color="#f9a3c6"/></linearGradient>
<radialGradient id="jg" cx=".5" cy="1" r="1"><stop offset="0" stop-color="#f1e6c8"/><stop offset=".5" stop-color="#fffdf6"/><stop offset="1" stop-color="#ffffff"/></radialGradient>
<linearGradient id="budg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fbf6ea"/><stop offset=".6" stop-color="#f6e3dd"/><stop offset="1" stop-color="#e9b4b8"/></linearGradient>`;

module.exports = { rng, branch, render, GRADIENT_DEFS };
