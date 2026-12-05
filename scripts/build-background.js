'use strict';
// Builds assets/background.png: ivory textured plaster paper, sunlight, cast leaf shadows and the
// bottom-corner foliage. Run once with:  npm run build:background   (the result is committed).
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');
const { rng, branch, render, GRADIENT_DEFS } = require('./foliage');
const { WIDTH: W, HEIGHT: H } = require('../lib/layout');

const R = rng(20270101);
const foliage = [];   // { art } drawn on top
const castShadows = []; // items whose silhouettes throw soft shadows on the wall

function add(P, o, cast = true) {
  const K = o.K || 1.25; // make the foliage lush
  o = { ...o, leafLen: [o.leafLen[0] * K, o.leafLen[1] * K], leaves: Math.round(o.leaves * 1.35), flowerScale: (o.flowerScale || 1) * 1.25,
    flowerCount: Math.round((o.flowerCount || 0) * 1.7), twig: (o.twig || 5) * 1.3 };
  const b = branch(P, o, R);
  foliage.push(b);
  if (cast) castShadows.push(b);
}

// ----- bottom-left: bougainvillea -----
add([[-30, 2600], [60, 2480], [180, 2420], [250, 2345]], { leaves: 15, leafLen: [58, 92], leafW: .42, flower: 'bract', flowerCount: 20, flowerScale: 1.5, twig: 7, spread: 55 });
add([[-30, 2560], [30, 2400], [60, 2300], [120, 2275]], { leaves: 12, leafLen: [52, 84], leafW: .4, flower: 'bract', flowerCount: 17, flowerScale: 1.45, twig: 6, spread: 58 });
add([[-20, 2600], [150, 2560], [260, 2590], [400, 2520]], { leaves: 12, leafLen: [48, 76], leafW: .4, flower: 'bract', flowerCount: 10, flowerScale: 1.3, twig: 5 });
add([[40, 2570], [70, 2490], [130, 2470], [200, 2420]], { leaves: 9, leafLen: [44, 70], leafW: .38, flower: 'bract', flowerCount: 9, flowerScale: 1.35, twig: 4, spread: 60 });
// ----- bottom-right: jasmine -----
add([[1210, 2600], [1120, 2500], [1000, 2470], [940, 2375]], { leaves: 16, leafLen: [46, 72], leafW: .38, flower: 'jas', flowerCount: 16, flowerScale: 2.0, twig: 6, spread: 50 });
add([[1210, 2560], [1170, 2420], [1130, 2330], [1095, 2290]], { leaves: 13, leafLen: [42, 66], leafW: .36, flower: 'jas', flowerCount: 14, flowerScale: 2.0, twig: 5, spread: 52 });
add([[1210, 2600], [1060, 2580], [940, 2600], [790, 2530]], { leaves: 13, leafLen: [40, 64], leafW: .36, flower: 'jas', flowerCount: 7, flowerScale: 1.8, twig: 5 });
// ----- low leafy vine along the bottom between the corners -----
add([[380, 2620], [470, 2540], [560, 2575], [640, 2535]], { leaves: 9, leafLen: [34, 52], leafW: .38, twig: 3, skip: .2 }, false);
add([[760, 2620], [700, 2545], [650, 2580], [590, 2548]], { leaves: 8, leafLen: [32, 48], leafW: .38, twig: 3, skip: .2 }, false);
// ----- top-left sprig (large leaves) -----
add([[-30, 40], [30, 20], [90, 90], [170, 215]], { leaves: 10, leafLen: [78, 125], leafW: .4, twig: 5, spread: 50, taper: .35, K: .75 });
add([[-20, 130], [30, 190], [60, 260], [40, 330]], { leaves: 6, leafLen: [70, 108], leafW: .4, twig: 4, spread: 48, K: .7 });

// ----- big soft shadows cast from off-canvas branches (top right & top left) -----
const bigShadow = [];
const S = (P, o) => bigShadow.push(branch(P, o, rng(P[0][0] * 7 + P[3][1])));
S([[1320, -60], [1180, 120], [1000, 160], [820, 430]], { leaves: 18, leafLen: [150, 240], leafW: .42, twig: 14, spread: 55, taper: .3 });
S([[1300, 220], [1200, 330], [1130, 380], [1010, 560]], { leaves: 12, leafLen: [130, 210], leafW: .42, twig: 12, spread: 50 });
S([[1000, -80], [900, 60], [760, 90], [640, 250]], { leaves: 14, leafLen: [140, 220], leafW: .42, twig: 12, spread: 52, taper: .3 });
S([[-120, 60], [20, 100], [140, 330], [300, 520]], { leaves: 15, leafLen: [150, 230], leafW: .42, twig: 12, spread: 55, taper: .3 });
S([[-100, 380], [40, 330], [80, 520], [200, 700]], { leaves: 10, leafLen: [120, 190], leafW: .42, twig: 10, spread: 50 });

const layer = (items) => items.map((b) => render(b.twig, 'art') + render(b.leaves, 'art') + render(b.flowers, 'art')).join('');
const shadowOf = (items) => items.map((b) => render(b.twig, 'shadow') + render(b.leaves, 'shadow') + render(b.flowers, 'shadow')).join('');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
${GRADIENT_DEFS}
<linearGradient id="base" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#fbf6ea"/><stop offset=".45" stop-color="#f6eddd"/><stop offset="1" stop-color="#eee2cd"/></linearGradient>
<radialGradient id="sun" cx=".88" cy=".05" r=".85"><stop offset="0" stop-color="#fffaf0" stop-opacity=".95"/><stop offset=".4" stop-color="#fff4de" stop-opacity=".4"/><stop offset="1" stop-color="#fff4de" stop-opacity="0"/></radialGradient>
<radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#7a5a30" stop-opacity="0"/><stop offset="1" stop-color="#7a5a30" stop-opacity=".16"/></radialGradient>
<linearGradient id="fadeTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".26" stop-color="#fff" stop-opacity=".8"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="topMask"><rect width="${W}" height="${H}" fill="url(#fadeTop)"/></mask>
<filter id="blurBig" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="17"/></filter>
<filter id="blurMid" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter>
<filter id="plaster" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="4" seed="11" result="t"/><feDiffuseLighting in="t" lighting-color="#fff8ea" surfaceScale="1.7" diffuseConstant="1.0"><feDistantLight azimuth="232" elevation="62"/></feDiffuseLighting></filter>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="5" result="n"/><feColorMatrix type="matrix" values="0 0 0 0 0.42  0 0 0 0 0.33  0 0 0 0 0.2  1.6 0 0 0 -0.62"/></filter>
<filter id="fibers" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.03 0.07" numOctaves="3" seed="21" result="n"/><feColorMatrix type="matrix" values="0 0 0 0 0.55  0 0 0 0 0.45  0 0 0 0 0.3  0 0 1.4 0 -0.62"/></filter>
<filter id="mottle" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.0035" numOctaves="3" seed="9" result="n"/><feColorMatrix type="matrix" values="0 0 0 0 0.62  0 0 0 0 0.5  0 0 0 0 0.3  0 0 1.2 0 -0.5"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#base)"/>
<rect width="${W}" height="${H}" filter="url(#plaster)" style="mix-blend-mode:multiply" opacity=".22"/>
<rect width="${W}" height="${H}" filter="url(#mottle)" opacity=".26"/>
<rect width="${W}" height="${H}" filter="url(#fibers)" opacity=".10"/>
<rect width="${W}" height="${H}" filter="url(#grain)" opacity=".13"/>
<rect width="${W}" height="${H}" fill="url(#sun)"/>
<g mask="url(#topMask)"><g filter="url(#blurBig)" opacity=".17">${shadowOf(bigShadow)}</g></g>
<g filter="url(#blurMid)" opacity=".26" transform="translate(16 10)">${shadowOf(castShadows)}</g>
<rect width="${W}" height="${H}" fill="url(#vig)"/>
<g>${layer(foliage)}</g>
</svg>`;

const out = path.join(__dirname, '..', 'assets', 'background.png');
const t = Date.now();
const png = new Resvg(svg, { font: { loadSystemFonts: false } }).render().asPng();
fs.writeFileSync(out, png);
console.log(`background.png written: ${(png.length / 1048576).toFixed(2)} MB in ${Date.now() - t} ms`);
