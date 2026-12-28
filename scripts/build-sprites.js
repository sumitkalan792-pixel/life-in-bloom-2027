'use strict';
// Builds the corner foliage sprites, leaf-shadow sprites and seamless paper tiles used by the
// cross-platform engine (assets/sprites/*.png).  Run once with:  npm run build:sprites
// The results are committed, so you never need to run this yourself.
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');
const { rng, branch, render, GRADIENT_DEFS } = require('./foliage');

const OUT = path.join(__dirname, '..', 'assets', 'sprites');
fs.mkdirSync(OUT, { recursive: true });
const FULL_H = 2556; // coordinates below are in the original 1179 x 2556 phone layout
const meta = {};

function boundsPad(items) { return items; }

function makeBranches(list, seed, castShadow = true, K = 1.25) {
  const R = rng(seed);
  const out = [];
  for (const [P, o0] of list) {
    const k = o0.K || K;
    const o = { ...o0, leafLen: [o0.leafLen[0] * k, o0.leafLen[1] * k], leaves: Math.round(o0.leaves * 1.35), flowerScale: (o0.flowerScale || 1) * 1.25,
      flowerCount: Math.round((o0.flowerCount || 0) * 1.7), twig: (o0.twig || 5) * 1.3 };
    out.push(branch(P, o, R));
  }
  return out;
}
const art = (bs) => bs.map((b) => render(b.twig, 'art') + render(b.leaves, 'art') + render(b.flowers, 'art')).join('');
const shadow = (bs) => bs.map((b) => render(b.twig, 'shadow') + render(b.leaves, 'shadow') + render(b.flowers, 'shadow')).join('');

function rasterize(svg, name, zoom) {
  const png = new Resvg(svg, { fitTo: { mode: 'zoom', value: zoom }, font: { loadSystemFonts: false } }).render().asPng();
  fs.writeFileSync(path.join(OUT, name), png);
  console.log(`${name}: ${(png.length / 1024).toFixed(0)} KB`);
}

function foliageSprite(name, box, tx, ty, list, seed) {
  const [w, h] = box;
  const bs = makeBranches(list, seed);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${GRADIENT_DEFS}
<filter id="blurMid" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter></defs>
<g transform="translate(${tx} ${ty})"><g filter="url(#blurMid)" opacity=".26" transform="translate(16 10)">${shadow(bs)}</g>${art(bs)}</g></svg>`;
  rasterize(svg, name, 2);
  meta[name] = { w, h };
}

// ---- bottom-left: bougainvillea ----
foliageSprite('fol-bl.png', [700, 430], 0, -(FULL_H - 430), [
  [[[-30, 2600], [60, 2480], [180, 2420], [250, 2345]], { leaves: 15, leafLen: [58, 92], leafW: .42, flower: 'bract', flowerCount: 20, flowerScale: 1.5, twig: 7, spread: 55 }],
  [[[-30, 2560], [30, 2400], [60, 2300], [120, 2275]], { leaves: 12, leafLen: [52, 84], leafW: .4, flower: 'bract', flowerCount: 17, flowerScale: 1.45, twig: 6, spread: 58 }],
  [[[-20, 2600], [150, 2560], [260, 2590], [400, 2520]], { leaves: 12, leafLen: [48, 76], leafW: .4, flower: 'bract', flowerCount: 10, flowerScale: 1.3, twig: 5 }],
  [[[40, 2570], [70, 2490], [130, 2470], [200, 2420]], { leaves: 9, leafLen: [44, 70], leafW: .38, flower: 'bract', flowerCount: 9, flowerScale: 1.35, twig: 4, spread: 60 }],
  [[[380, 2620], [470, 2540], [560, 2575], [640, 2535]], { leaves: 9, leafLen: [34, 52], leafW: .38, twig: 3, skip: .2 }],
], 1101);
// ---- bottom-right: jasmine (x offset 479 of the phone layout) ----
foliageSprite('fol-br.png', [700, 430], -479, -(FULL_H - 430), [
  [[[1210, 2600], [1120, 2500], [1000, 2470], [940, 2375]], { leaves: 16, leafLen: [46, 72], leafW: .38, flower: 'jas', flowerCount: 16, flowerScale: 2.0, twig: 6, spread: 50 }],
  [[[1210, 2560], [1170, 2420], [1130, 2330], [1095, 2290]], { leaves: 13, leafLen: [42, 66], leafW: .36, flower: 'jas', flowerCount: 14, flowerScale: 2.0, twig: 5, spread: 52 }],
  [[[1210, 2600], [1060, 2580], [940, 2600], [790, 2530]], { leaves: 13, leafLen: [40, 64], leafW: .36, flower: 'jas', flowerCount: 7, flowerScale: 1.8, twig: 5 }],
  [[[760, 2620], [700, 2545], [650, 2580], [590, 2548]], { leaves: 8, leafLen: [32, 48], leafW: .38, twig: 3, skip: .2 }],
], 2202);
// ---- top-left sprig (portrait layouts only) ----
foliageSprite('fol-tl.png', [420, 440], 0, 0, [
  [[[-30, 40], [30, 20], [90, 90], [170, 215]], { leaves: 10, leafLen: [78, 125], leafW: .4, twig: 5, spread: 50, taper: .35, K: .75 }],
  [[[-20, 130], [30, 190], [60, 260], [40, 330]], { leaves: 6, leafLen: [70, 108], leafW: .4, twig: 4, spread: 48, K: .7 }],
], 3303);

// ---- soft leaf shadows cast on the wall (top corners) ----
function shadowSprite(name, box, tx, list, seedBase, fadeSide) {
  const [w, h] = box;
  const bs = list.map(([P, o]) => branch(P, o, rng(P[0][0] * 7 + P[3][1] + seedBase)));
  const edge = fadeSide === 'left'
    ? '<linearGradient id="fx" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000"/><stop offset=".3" stop-color="#fff"/><stop offset="1" stop-color="#fff"/></linearGradient>'
    : '<linearGradient id="fx" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${GRADIENT_DEFS}${edge}
<linearGradient id="fy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#000"/></linearGradient>
<mask id="mx"><rect width="${w}" height="${h}" fill="url(#fx)"/></mask><mask id="my"><rect width="${w}" height="${h}" fill="url(#fy)"/></mask>
<filter id="blurBig" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="11"/></filter></defs>
<g mask="url(#my)"><g mask="url(#mx)"><g filter="url(#blurBig)" opacity=".15" transform="translate(${tx} 0)">${shadow(bs)}</g></g></g></svg>`;
  rasterize(svg, name, 1);
  meta[name] = { w, h };
}
const S = (P, o) => [P, o];
shadowSprite('shd-tr.png', [679, 700], -500, [
  S([[1320, -60], [1180, 120], [1000, 160], [820, 430]], { leaves: 18, leafLen: [150, 240], leafW: .42, twig: 14, spread: 55, taper: .3 }),
  S([[1300, 220], [1200, 330], [1130, 380], [1010, 560]], { leaves: 12, leafLen: [130, 210], leafW: .42, twig: 12, spread: 50 }),
  S([[1000, -80], [900, 60], [760, 90], [640, 250]], { leaves: 14, leafLen: [140, 220], leafW: .42, twig: 12, spread: 52, taper: .3 }),
], 5, 'left');
shadowSprite('shd-tl.png', [420, 800], 0, [
  S([[-120, 60], [20, 100], [140, 330], [300, 520]], { leaves: 15, leafLen: [150, 230], leafW: .42, twig: 12, spread: 55, taper: .3 }),
  S([[-100, 380], [40, 330], [80, 520], [200, 700]], { leaves: 10, leafLen: [120, 190], leafW: .42, twig: 10, spread: 50 }),
], 9, 'right');

// ---- seamless paper tiles (transparent overlays: grain, fibres, plaster relief, mottling) ----
function paperTile(dark) {
  const N = 1024;
  const shade = dark ? '0 0 0 0 0.0  0 0 0 0 0.0  0 0 0 0 0.0' : '0 0 0 0 0.40  0 0 0 0 0.30  0 0 0 0 0.17';
  const hi = dark ? '0 0 0 0 0.95  0 0 0 0 0.90  0 0 0 0 0.75' : '0 0 0 0 1  0 0 0 0 0.99  0 0 0 0 0.93';
  const grainCol = dark ? '0 0 0 0 0.93  0 0 0 0 0.88  0 0 0 0 0.72' : '0 0 0 0 0.42  0 0 0 0 0.33  0 0 0 0 0.20';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}" viewBox="0 0 ${N} ${N}"><defs>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="5" stitchTiles="stitch"/><feColorMatrix type="matrix" values="${grainCol}  1.6 0 0 0 -0.62"/></filter>
<filter id="fibers" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.03 0.07" numOctaves="3" seed="21" stitchTiles="stitch"/><feColorMatrix type="matrix" values="${dark ? '0 0 0 0 0.8  0 0 0 0 0.75  0 0 0 0 0.6' : '0 0 0 0 0.55  0 0 0 0 0.45  0 0 0 0 0.3'}  0 0 1.4 0 -0.62"/></filter>
</defs>
<rect width="${N}" height="${N}" filter="url(#fibers)" opacity="${dark ? .04 : .06}"/>
<rect width="${N}" height="${N}" filter="url(#grain)" opacity="${dark ? .06 : .07}"/></svg>`;
  rasterize(svg, dark ? 'paper-dark.png' : 'paper-light.png', 1);
}
paperTile(false);
paperTile(true);
fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta, null, 2));
