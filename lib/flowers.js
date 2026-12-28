'use strict';
// Procedural botanical illustrations (original vector artwork, no external assets).
// Every plant is drawn in a 100x100 box, stem base at (50,97), flower head near (50,38).

const f1 = (n) => Math.round(n * 100) / 100;

// ---------- palettes: 3 muted colour variants per month ----------
const PALETTES = [
  /* Jan carnation */ [{ a: '#f8d3d9', b: '#e48fa3', c: '#b04566' }, { a: '#fadbd0', b: '#ee9c88', c: '#c0533f' }, { a: '#fcf3ee', b: '#efcbca', c: '#c78d99' }],
  /* Feb violet */ [{ a: '#cdb8ea', b: '#8f6dc2', c: '#5a3d8a' }, { a: '#bfaeea', b: '#7059b8', c: '#43307a' }, { a: '#eadcf5', b: '#b996d8', c: '#7d55a6' }],
  /* Mar daffodil */ [{ a: '#fff7c4', b: '#f7d94f', c: '#c9a41f', cup: '#f29a2e' }, { a: '#fffaf0', b: '#f6e9b4', c: '#d1b865', cup: '#f5b53a' }, { a: '#ffe27a', b: '#f2b81f', c: '#b88410', cup: '#e87a1f' }],
  /* Apr daisy */ [{ a: '#ffffff', b: '#f3eee6', c: '#c9bda9', ctr: '#f2b705' }, { a: '#fff4f6', b: '#f6cdd6', c: '#d493a4', ctr: '#f0a500' }, { a: '#fffdf0', b: '#f7ecc2', c: '#d3bd76', ctr: '#e8921a' }],
  /* May lily of the valley */ [{ a: '#ffffff', b: '#f1efe4', c: '#b9b9a0' }, { a: '#fffdf4', b: '#f4eed6', c: '#c4bc94' }, { a: '#fff8f6', b: '#f6e3e0', c: '#c9a9a6' }],
  /* Jun rose */ [{ a: '#e8606a', b: '#c42a3c', c: '#7e1424' }, { a: '#f6b2c4', b: '#e8708f', c: '#a63a5c' }, { a: '#fbd2b6', b: '#f19a7a', c: '#c25f48' }],
  /* Jul delphinium */ [{ a: '#9fbaf0', b: '#5b7fd6', c: '#3350a0' }, { a: '#c4acf0', b: '#8a68d4', c: '#5a3fa0' }, { a: '#d8e5fa', b: '#9fbdea', c: '#5f86c4' }],
  /* Aug poppy */ [{ a: '#f58a63', b: '#e04a2a', c: '#9a2412' }, { a: '#ffb067', b: '#f2761f', c: '#a84a0c' }, { a: '#f9a8a0', b: '#e8645f', c: '#a7342f' }],
  /* Sep aster */ [{ a: '#dbc7f2', b: '#a580d6', c: '#6e46a8' }, { a: '#f5c8e2', b: '#d878b4', c: '#9c3f7c' }, { a: '#c9d4f6', b: '#8497de', c: '#4b5ca8' }],
  /* Oct marigold */ [{ a: '#ffd36b', b: '#f59b1b', c: '#b8560a' }, { a: '#ffe08a', b: '#f2b21e', c: '#b07a0a' }, { a: '#ffb35c', b: '#e8710f', c: '#a23c06' }],
  /* Nov chrysanthemum */ [{ a: '#ea9fc8', b: '#c43d8f', c: '#7c1f5b' }, { a: '#f2b682', b: '#c9743a', c: '#8a4217' }, { a: '#fff6dc', b: '#f2dc8f', c: '#c4a63e' }],
  /* Dec narcissus */ [{ a: '#ffffff', b: '#f4f1e8', c: '#c4bda6', cup: '#f6c335' }, { a: '#fffdf2', b: '#f6eecb', c: '#d3c586', cup: '#f2a93b' }, { a: '#fffbe0', b: '#f8e9a0', c: '#d3bc56', cup: '#ee8f2c' }],
];

// ---------- shape helpers ----------
// Petal pointing up from (0,0). tip: 'round' | 'point' | 'spoon' | 'fringe' | 'ruffle'
function petalD(len, w, tip) {
  const L = len, W = w;
  if (tip === 'point') return `M0 0 C${f1(-W)} ${f1(-L * .3)} ${f1(-W * .7)} ${f1(-L * .75)} 0 ${f1(-L)} C${f1(W * .7)} ${f1(-L * .75)} ${f1(W)} ${f1(-L * .3)} 0 0Z`;
  if (tip === 'spoon') return `M0 0 C${f1(-W * .25)} ${f1(-L * .35)} ${f1(-W * 1.15)} ${f1(-L * .6)} ${f1(-W * .8)} ${f1(-L * .9)} C${f1(-W * .5)} ${f1(-L * 1.04)} ${f1(W * .5)} ${f1(-L * 1.04)} ${f1(W * .8)} ${f1(-L * .9)} C${f1(W * 1.15)} ${f1(-L * .6)} ${f1(W * .25)} ${f1(-L * .35)} 0 0Z`;
  if (tip === 'fringe') {
    const teeth = 5, y0 = -L * .86, y1 = -L;
    let d = `M0 0 C${f1(-W * .5)} ${f1(-L * .3)} ${f1(-W)} ${f1(-L * .6)} ${f1(-W)} ${f1(y0)}`;
    for (let i = 0; i < teeth; i++) {
      const xa = -W + (2 * W * (i + .5)) / teeth, xb = -W + (2 * W * (i + 1)) / teeth;
      d += ` L${f1(xa)} ${f1(y1)} L${f1(xb)} ${f1(y0)}`;
    }
    return d + ` C${f1(W)} ${f1(-L * .6)} ${f1(W * .5)} ${f1(-L * .3)} 0 0Z`;
  }
  if (tip === 'ruffle') {
    return `M0 0 C${f1(-W * .6)} ${f1(-L * .2)} ${f1(-W * 1.1)} ${f1(-L * .55)} ${f1(-W * .95)} ${f1(-L * .85)} Q${f1(-W * .6)} ${f1(-L * 1.08)} ${f1(-W * .3)} ${f1(-L * .93)} Q0 ${f1(-L * 1.1)} ${f1(W * .3)} ${f1(-L * .93)} Q${f1(W * .6)} ${f1(-L * 1.08)} ${f1(W * .95)} ${f1(-L * .85)} C${f1(W * 1.1)} ${f1(-L * .55)} ${f1(W * .6)} ${f1(-L * .2)} 0 0Z`;
  }
  // round
  return `M0 0 C${f1(-W * .8)} ${f1(-L * .15)} ${f1(-W * 1.15)} ${f1(-L * .6)} ${f1(-W * .85)} ${f1(-L * .88)} C${f1(-W * .5)} ${f1(-L * 1.05)} ${f1(W * .5)} ${f1(-L * 1.05)} ${f1(W * .85)} ${f1(-L * .88)} C${f1(W * 1.15)} ${f1(-L * .6)} ${f1(W * .8)} ${f1(-L * .15)} 0 0Z`;
}

function petal(len, w, rot, tip, fill, edge, vein = true, extra = '') {
  const v = vein ? `<path d="M0 ${f1(-len * .08)} L0 ${f1(-len * .78)}" stroke="${edge}" stroke-width=".45" opacity=".35" fill="none"/>` : '';
  return `<g transform="rotate(${f1(rot)})${extra}"><path d="${petalD(len, w, tip)}" fill="${fill}" stroke="${edge}" stroke-width=".5" stroke-opacity=".55"/>${v}</g>`;
}

function ring(n, len, w, offset, tip, fill, edge, vein = true, jitter = 0) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const j = jitter ? Math.sin(i * 12.9898 + n) * jitter : 0;
    s += petal(len * (1 + j * .02), w, offset + (360 / n) * i + j, tip, fill, edge, vein);
  }
  return s;
}

// Leaf pointing up from (0,0)
function leaf(x, y, rot, len, w, id = 'lf', veins = true) {
  const ve = veins ? `<path d="M0 ${f1(-len * .05)} L0 ${f1(-len * .92)}" stroke="#41592f" stroke-width=".6" opacity=".55" fill="none"/>` +
    [.3, .5, .7].map((t) => `<path d="M0 ${f1(-len * t)} L${f1(w * .42)} ${f1(-len * (t + .12))} M0 ${f1(-len * t)} L${f1(-w * .42)} ${f1(-len * (t + .12))}" stroke="#41592f" stroke-width=".35" opacity=".35" fill="none"/>`).join('') : '';
  return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)})"><path d="M0 0 C${f1(w * .75)} ${f1(-len * .22)} ${f1(w * .6)} ${f1(-len * .72)} 0 ${f1(-len)} C${f1(-w * .6)} ${f1(-len * .72)} ${f1(-w * .75)} ${f1(-len * .22)} 0 0Z" fill="url(#${id})" stroke="#3f5a2e" stroke-width=".5" stroke-opacity=".6"/>${ve}</g>`;
}

function strapLeaf(x, y, rot, len, w) {
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M${f1(-w)} 0 C${f1(-w)} ${f1(-len * .5)} ${f1(-w * .6)} ${f1(-len * .9)} 0 ${f1(-len)} C${f1(w * .6)} ${f1(-len * .9)} ${f1(w)} ${f1(-len * .5)} ${f1(w)} 0Z" fill="url(#lfB)" stroke="#3f5a2e" stroke-width=".45" stroke-opacity=".6"/><path d="M0 -2 L0 ${f1(-len * .85)}" stroke="#3f5a2e" stroke-width=".4" opacity=".4"/></g>`;
}

const stemPath = (d, w = 2.4, col = '#5d7a49') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>` +
  `<path d="${d}" fill="none" stroke="#8fae78" stroke-width="${f1(w * .3)}" stroke-linecap="round" opacity=".55" transform="translate(-.5 0)"/>`;

const head = (x, y, inner, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot})">${inner}</g>`;
const dot = (x, y, r, fill, extra = '') => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${fill}" ${extra}/>`;

// ---------- the 12 flowers ----------
function carnation(p, id) {
  const fill = `url(#pg${id})`;
  let h = '';
  h += `<path d="M-7 8 L7 8 L5.5 19 L-5.5 19Z" fill="#7f9a62" stroke="#4b6538" stroke-width=".5"/><path d="M-5 11 L5 11 M-4.5 14.5 L4.5 14.5" stroke="#4b6538" stroke-width=".4" opacity=".6"/>`;
  h += ring(13, 25, 8.5, 0, 'fringe', fill, p.c, false, 2);
  h += ring(10, 20, 7.5, 18, 'fringe', fill, p.c, false, 2);
  h += ring(8, 15, 6.5, 6, 'fringe', fill, p.c, false, 2);
  h += ring(6, 10, 5, 30, 'fringe', fill, p.c, false, 1);
  h += dot(0, 0, 3.2, p.c, 'opacity=".55"');
  h += `<path d="M-14 -6 Q0 -16 14 -6" stroke="#fff" stroke-width=".6" opacity=".35" fill="none"/>`;
  return stemPath('M50 97 C47 82 53 68 50 54', 2.3) +
    `<path d="M49 80 l-3 -1.5 M51 66 l3 -1.5" stroke="#4b6538" stroke-width="1.6"/>` +
    strapLeaf(50, 90, -38, 36, 2.6) + strapLeaf(50, 82, 40, 32, 2.4) + strapLeaf(50, 94, -12, 22, 2) +
    head(50, 38, h, 4);
}
function violet(p, id) {
  const fill = `url(#pg${id})`;
  let h = '';
  h += petal(21, 10.5, -78, 'round', fill, p.c) + petal(21, 10.5, 78, 'round', fill, p.c);
  h += petal(23, 11, -30, 'round', fill, p.c) + petal(23, 11, 30, 'round', fill, p.c);
  h += `<g transform="rotate(180)"><path d="${petalD(24, 13, 'round')}" fill="${fill}" stroke="${p.c}" stroke-width=".5" stroke-opacity=".55"/><path d="M0 -4 L0 -14 M-2 -4 L-5 -13 M2 -4 L5 -13" stroke="${p.c}" stroke-width=".6" opacity=".6"/></g>`;
  h += dot(0, 1, 5, '#fff7d6', 'opacity=".9"') + dot(0, 1, 2.6, '#f3b81c');
  const hl = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 0 C14 -6 16 -22 0 -26 C-16 -22 -14 -6 0 0Z" fill="url(#lfA)" stroke="#3f5a2e" stroke-width=".5" stroke-opacity=".6"/><path d="M0 -2 L0 -20" stroke="#41592f" stroke-width=".5" opacity=".5"/></g>`;
  return stemPath('M50 97 C46 84 58 70 52 50', 2) + hl(50, 96, -62).replace('M0 0 C14 -6 16 -22 0 -26 C-16 -22 -14 -6 0 0Z', 'M0 0 C9 -4 10 -15 0 -18 C-10 -15 -9 -4 0 0Z') + hl(50, 94, 58).replace('M0 0 C14 -6 16 -22 0 -26 C-16 -22 -14 -6 0 0Z', 'M0 0 C9 -4 10 -15 0 -18 C-10 -15 -9 -4 0 0Z') +
    head(52, 40, h, 8);
}
function daffodil(p, id) {
  const fill = `url(#pg${id})`;
  let h = '';
  h += ring(6, 27, 10.5, 0, 'point', fill, p.c);
  h += ring(6, 25, 9.5, 30, 'point', fill, p.c, false);
  let cup = `M0 -10`;
  const n = 14;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2, r = i % 2 ? 11.2 : 9.6;
    cup += ` L${f1(Math.sin(a) * r)} ${f1(-Math.cos(a) * r)}`;
  }
  h += `<path d="${cup}Z" fill="${p.cup}" stroke="#a65c10" stroke-width=".5" stroke-opacity=".6"/>`;
  h += dot(0, 0, 7.6, '#fcd37b') + dot(0, 0, 4.8, '#c97812', 'opacity=".85"') + dot(0, 0, 2.4, '#7a3f08', 'opacity=".7"');
  return stemPath('M50 97 C52 80 48 64 50 52', 2.6) + strapLeaf(48, 96, -14, 56, 3.4) + strapLeaf(52, 96, 14, 50, 3) +
    `<path d="M47 50 L53 50 L52 58 L48 58Z" fill="#c8b270" stroke="#8a7a3c" stroke-width=".4"/>` + head(50, 36, h, -4);
}
function daisy(p, id) {
  const fill = `url(#pg${id})`;
  let h = '';
  h += ring(18, 26, 4.3, 0, 'round', fill, p.c, true, 1.5);
  h += ring(14, 21, 4.1, 12, 'round', fill, p.c, true, 1.5);
  h += dot(0, 0, 8, p.ctr) + dot(0, 0, 8, 'url(#ctrShade)');
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 1 + i * .42; h += dot(Math.cos(a) * r, Math.sin(a) * r, .7, '#a86a05', 'opacity=".6"'); }
  const lobed = (x, y, r) => leaf(x, y, r, 17, 7, 'lfA');
  return stemPath('M50 97 C48 82 52 66 50 56', 2.1) + lobed(50, 92, -55) + lobed(50, 84, 52) + lobed(50, 96, -20) + head(50, 36, h, 6);
}
function lily(p, id) {
  const fill = `url(#pg${id})`;
  const bell = (x, y, s, r) => `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${r}) scale(${s})"><path d="M0 0 C-6 -1 -7.5 7 -6 11 L-8 14 L-4 12.8 L-2 15 L0 13 L2 15 L4 12.8 L8 14 L6 11 C7.5 7 6 -1 0 0Z" fill="${fill}" stroke="${p.c}" stroke-width=".55" stroke-opacity=".7"/><path d="M-2.5 3 C-3.5 7 -3.5 10 -3 12 M2.5 3 C3.5 7 3.5 10 3 12" stroke="${p.c}" stroke-width=".4" opacity=".4" fill="none"/></g>`;
  let b = '';
  const pts = [[63, 20, 1.15, 14], [60, 31, 1.2, 10], [57, 41, 1.2, 8], [37, 22, 1.05, -14], [41, 33, 1.12, -10], [45, 43, 1.15, -6]];
  // arching raceme: stem rises, bends over to the left
  b += stemPath('M50 97 C50 76 49 56 52 40 C55 22 56 11 47 9 C41 8 37 12 36 17', 2);
  // hanging bells on pedicels
  const peds = [[53, 35, 61, 36], [54, 27, 62, 28], [53, 20, 60, 19], [49, 10, 44, 14], [44, 9, 38, 14]];
  for (const q of peds) b += `<path d="M${q[0]} ${q[1]} Q${(q[0] + q[2]) / 2} ${q[1] - 3} ${q[2]} ${q[3]}" stroke="#7a9a62" stroke-width=".9" fill="none"/>`;
  b += bell(61, 36, 1.0, 6) + bell(62, 28, 1.0, 8) + bell(60, 19.5, .9, 8) + bell(44, 14, .85, -4) + bell(38, 15, .75, -6);
  b += dot(36, 15.5, 1.6, '#e8f0dc', `stroke="${p.c}" stroke-width=".3"`);
  const bigLeaf = (x, y, r, l, w) => leaf(x, y, r, l, w, 'lfB');
  return bigLeaf(50, 97, -14, 62, 17) + bigLeaf(50, 97, 16, 56, 15) + b;
}
function rose(p, id) {
  const fill = `url(#pg${id})`;
  let h = '';
  h += ring(5, 24, 17, 0, 'round', fill, p.c, false);
  h += ring(5, 19, 14.5, 36, 'round', fill, p.c, false);
  h += ring(5, 14, 11.5, 12, 'round', fill, p.c, false);
  h += ring(4, 9.5, 8.2, 48, 'round', fill, p.c, false);
  h += `<path d="M-3 -1 C-3 -5 3 -5 3 -1 C3 3 -3 3 -3 0" stroke="${p.c}" stroke-width=".8" fill="none" opacity=".8"/>`;
  h += `<circle r="22" fill="url(#roseShade)"/>`;
  h += `<path d="M-14 -8 Q-4 -18 8 -15 M10 6 Q4 14 -6 13" stroke="#fff" stroke-width=".6" opacity=".3" fill="none"/>`;
  const sepal = (r) => `<path d="M0 0 C-3 4 -3 11 0 17 C3 11 3 4 0 0Z" fill="#5d7a49" stroke="#3d5a2c" stroke-width=".4" transform="rotate(${r})"/>`;
  const leaflet = (x, y, r, s) => leaf(x, y, r, 16 * s, 8 * s, 'lfA');
  return stemPath('M50 97 C54 82 47 68 50 56', 2.4, '#587448') +
    `<path d="M51 78 l3 -3 M49 66 l-3 -3" stroke="#3d5a2c" stroke-width="1.4"/>` +
    leaflet(51, 88, 62, 1) + leaflet(51, 88, 28, 1.2) + leaflet(51, 88, 84, .8) + leaflet(49, 76, -62, 1) + leaflet(49, 76, -28, 1.2) + leaflet(49, 76, -84, .8) +
    head(50, 40, `<g transform="translate(0 12)">${sepal(-60)}${sepal(-30)}${sepal(30)}${sepal(60)}</g>` + h, 0);
}
function delphinium(p, id) {
  const fill = `url(#pg${id})`;
  let s = stemPath('M50 97 C49 70 51 40 50 10', 2.4);
  const floret = (x, y, sc, rot) => `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${rot}) scale(${f1(sc)})">${ring(5, 7.5, 4.6, 0, 'round', fill, p.c, false)}${dot(0, 0, 2.6, '#fff', 'opacity=".9"')}${dot(0, 0, 1.3, '#e8c24a')}</g>`;
  const n = 15;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1); // 0 low .. 1 top
    const y = 62 - t * 52, side = i % 2 ? 1 : -1, off = (1 - t * .7) * 6.5;
    s += `<path d="M50 ${f1(y + 2)} L${f1(50 + side * off)} ${f1(y)}" stroke="#6f8c58" stroke-width=".8"/>`;
  }
  for (let i = n - 1; i >= 0; i--) {
    const t = i / (n - 1), y = 62 - t * 52, side = i % 2 ? 1 : -1, off = (1 - t * .7) * 6.5;
    s += floret(50 + side * off * 1.1, y, 1.15 - t * .5, i * 37);
  }
  s += dot(50, 7, 1.8, p.a, `stroke="${p.c}" stroke-width=".3"`);
  const pal = (x, y, r, sc) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${sc})">${[-60, -30, 0, 30, 60].map((a) => leaf(0, 0, a, 22, 7, 'lfA', false)).join('')}</g>`;
  return pal(47, 97, -30, .85) + pal(54, 97, 32, .85) + s;
}
function poppy(p, id) {
  const fill = `url(#pg${id})`;
  let h = '';
  h += ring(4, 25, 21, 0, 'ruffle', fill, p.c, true);
  h += ring(4, 21, 19, 45, 'ruffle', fill, p.c, true);
  h += `<circle r="9" fill="${p.c}" opacity=".55"/>`;
  h += dot(0, 0, 6, '#6b5a3d') + dot(0, 0, 4.5, '#8f9a62');
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    h += `<path d="M${f1(Math.cos(a) * 5)} ${f1(Math.sin(a) * 5)} L${f1(Math.cos(a) * 9.5)} ${f1(Math.sin(a) * 9.5)}" stroke="#2d2a2a" stroke-width=".6"/>` + dot(Math.cos(a) * 9.5, Math.sin(a) * 9.5, .9, '#2d2a2a');
  }
  h += `<path d="M-3 0 L3 0 M0 -3 L0 3" stroke="#51603a" stroke-width=".7"/>`;
  const cut = (x, y, r, l) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 0 L3 -${l * .2} L7 -${l * .3} L3 -${l * .42} L8 -${l * .55} L2 -${l * .65} L5 -${l * .8} L0 -${l} L-5 -${l * .8} L-2 -${l * .65} L-8 -${l * .55} L-3 -${l * .42} L-7 -${l * .3} L-3 -${l * .2}Z" fill="url(#lfB)" stroke="#3f5a2e" stroke-width=".5" stroke-opacity=".6"/><path d="M0 -2 L0 -${l * .9}" stroke="#3f5a2e" stroke-width=".5" opacity=".5"/></g>`;
  let hairs = '';
  for (let i = 0; i < 9; i++) hairs += `<path d="M${50 + Math.sin(i) * 1} ${88 - i * 4} l${i % 2 ? 2.4 : -2.4} -1.2" stroke="#8aa070" stroke-width=".4"/>`;
  return stemPath('M50 97 C52 82 47 68 50 54', 2.2) + hairs + cut(50, 94, -48, 30) + cut(50, 88, 50, 26) + head(50, 38, h, 8);
}
function aster(p, id) {
  const fill = `url(#pg${id})`;
  let h = '';
  h += ring(24, 26, 2.9, 0, 'round', fill, p.c, false, 1.5);
  h += ring(18, 21, 2.9, 7, 'round', fill, p.c, false, 1.5);
  h += ring(12, 15, 2.8, 15, 'round', fill, p.c, false, 1);
  h += dot(0, 0, 6.2, '#f2b705') + dot(0, 0, 6.2, 'url(#ctrShade)');
  for (let i = 0; i < 10; i++) { const a = i * 2.4, r = .8 + i * .5; h += dot(Math.cos(a) * r, Math.sin(a) * r, .6, '#a86a05', 'opacity=".6"'); }
  return stemPath('M50 97 C47 80 53 66 50 56', 2) + leaf(50, 92, -62, 15, 4.5, 'lfA', false) + leaf(50, 84, 58, 15, 4.5, 'lfA', false) + leaf(50, 76, -52, 12, 4, 'lfA', false) + leaf(50, 70, 50, 11, 3.5, 'lfA', false) + head(50, 37, h, 5);
}
function marigold(p, id) {
  const fill = `url(#pg${id})`;
  let h = '';
  h += ring(14, 23, 8.2, 0, 'ruffle', fill, p.c, true, 1.5);
  h += ring(12, 19, 7.4, 13, 'ruffle', fill, p.c, true, 1.5);
  h += ring(9, 14.5, 6.4, 5, 'ruffle', fill, p.c, true);
  h += ring(7, 10.5, 5.4, 25, 'ruffle', fill, p.c, true);
  h += ring(5, 6.5, 4, 8, 'ruffle', fill, p.c, false);
  h += dot(0, 0, 2, p.c, 'opacity=".7"');
  const pin = (x, y, r, sc) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${sc})"><path d="M0 0 L0 -26" stroke="#4b6538" stroke-width=".9"/>${[0, 1, 2, 3, 4].map((i) => leaf(0, -4 - i * 4.8, i % 2 ? 60 : -60, 9 - i, 3, 'lfA', false)).join('')}${leaf(0, -26, 0, 7, 3, 'lfA', false)}</g>`;
  return stemPath('M50 97 C49 82 51 70 50 56', 2.3) + pin(50, 92, -40, 1.1) + pin(50, 86, 44, 1) + head(50, 36, `<path d="M-8 9 L8 9 L5 17 L-5 17Z" fill="#7f9a62" stroke="#4b6538" stroke-width=".4"/>` + h, -3);
}
function chrysanthemum(p, id) {
  const fill = `url(#pg${id})`;
  let h = '';
  h += ring(22, 28, 4.4, 0, 'spoon', fill, p.c, false, 1.5);
  h += ring(18, 23.5, 4.2, 8, 'spoon', fill, p.c, false, 1.5);
  h += ring(14, 18.5, 4, 3, 'spoon', fill, p.c, false, 1);
  h += ring(10, 13, 3.8, 14, 'spoon', fill, p.c, false, 1);
  h += ring(7, 8, 3.2, 20, 'spoon', fill, p.c, false, 1);
  h += dot(0, 0, 2.4, p.c, 'opacity=".6"');
  const lobed = (x, y, r, sc) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${sc})"><path d="M0 0 L5 -4 L3 -7 L9 -10 L5 -14 L10 -18 L4 -21 L6 -26 L0 -29 L-6 -26 L-4 -21 L-10 -18 L-5 -14 L-9 -10 L-3 -7 L-5 -4Z" fill="url(#lfB)" stroke="#3f5a2e" stroke-width=".5" stroke-opacity=".6"/><path d="M0 -2 L0 -26" stroke="#3f5a2e" stroke-width=".5" opacity=".5"/></g>`;
  return stemPath('M50 97 C52 82 48 70 50 58', 2.3) + lobed(50, 92, -50, .9) + lobed(50, 86, 52, .85) + lobed(50, 98, -14, .6) + head(50, 36, h, 2);
}
function narcissus(p, id) {
  const fill = `url(#pg${id})`;
  const bloom = (x, y, sc, rot) => `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${rot}) scale(${sc})">${ring(6, 12, 5.6, 0, 'point', fill, p.c, true)}${ring(6, 11, 5, 30, 'point', fill, p.c, false)}` +
    `<circle r="3.6" fill="${p.cup}" stroke="#b86a14" stroke-width=".4"/><circle r="1.8" fill="#b9650f" opacity=".7"/></g>`;
  let s = stemPath('M50 97 C52 80 48 64 50 46', 2.4) + strapLeaf(48, 97, -12, 56, 3.2) + strapLeaf(52, 97, 12, 52, 3);
  const flowers = [[50, 17, 1.0, 4, [50, 44, 50, 26]], [32, 27, .9, -8, [50, 44, 38, 32]], [68, 27, .9, 10, [50, 44, 62, 32]], [40, 40, .72, -14, [50, 46, 42, 44]], [60, 40, .72, 14, [50, 46, 58, 44]]];
  for (const f of flowers) s += `<path d="M${f[4][0]} ${f[4][1]} Q${f[4][0]} ${(f[4][1] + f[4][3]) / 2} ${f[4][2]} ${f[4][3]}" stroke="#7a9a62" stroke-width="1" fill="none"/>`;
  s += `<path d="M46 50 C45 44 48 40 50 40 C52 40 55 44 54 50Z" fill="#cbb98a" stroke="#8a7a4c" stroke-width=".4"/>`;
  for (const f of flowers.slice().reverse()) s += bloom(f[0], f[1], f[2], f[3]);
  return s;
}

const FLOWERS = [carnation, violet, daffodil, daisy, lily, rose, delphinium, poppy, aster, marigold, chrysanthemum, narcissus];
const FLOWER_NAMES = ['Carnation', 'Violet', 'Daffodil', 'Daisy', 'Lily of the Valley', 'Rose', 'Delphinium', 'Poppy', 'Aster', 'Marigold', 'Chrysanthemum', 'Narcissus'];

function gradientsFor(m, k, p) {
  const id = `${m}_${k}`;
  // base darker -> tip lighter, with a soft midtone
  return `<linearGradient id="pg${id}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${p.c}"/><stop offset=".38" stop-color="${p.b}"/><stop offset="1" stop-color="${p.a}"/></linearGradient>`;
}

const SHARED_DEFS = `
<linearGradient id="lfA" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#4f6f3b"/><stop offset=".55" stop-color="#7d9b62"/><stop offset="1" stop-color="#a8bf86"/></linearGradient>
<linearGradient id="lfB" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#436238"/><stop offset=".6" stop-color="#6d8d57"/><stop offset="1" stop-color="#93ad74"/></linearGradient>
<radialGradient id="ctrShade" cx=".38" cy=".35" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#5a3a05" stop-opacity=".4"/></radialGradient>
<radialGradient id="roseShade" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#3a0a14" stop-opacity=".28"/></radialGradient>
<radialGradient id="groundShadow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#5a4630" stop-opacity=".32"/><stop offset="1" stop-color="#5a4630" stop-opacity="0"/></radialGradient>
<radialGradient id="todayHalo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff3c4" stop-opacity=".95"/><stop offset=".55" stop-color="#ffe9a6" stop-opacity=".45"/><stop offset="1" stop-color="#ffe9a6" stop-opacity="0"/></radialGradient>
<linearGradient id="sprout" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#8b9d7e"/><stop offset="1" stop-color="#b3c2a3"/></linearGradient>`;

function toShadow(svg, col = '#4a3a28') {
  return svg.replace(/fill="(?!none)[^"]*"/g, `fill="${col}"`).replace(/stroke="(?!none)[^"]*"/g, `stroke="${col}"`)
    .replace(/ (?:stroke-)?opacity="[^"]*"/g, '');
}

function seedlingArt(theme = 'light') {
  const dark = theme === 'dark';
  const lf = (rot) => `<path transform="translate(50 86) rotate(${rot})" d="M0 0 C7 -3 12 -9 11 -17 C4 -15 0 -9 0 0Z"/>`;
  const shape = `<path d="M50 96 C50 92 50 89 50 86" stroke-width="1.7" fill="none" stroke-linecap="round"/>` +
    `<path transform="translate(50 86) rotate(8)" d="M0 0 C8 -2 14 -8 14 -17 C5 -16 0 -10 0 0Z"/>` +
    `<path transform="translate(50 86) scale(-1 1) rotate(8)" d="M0 0 C8 -2 14 -8 14 -17 C5 -16 0 -10 0 0Z"/>`;
  const tone = (col, dx, dy, op) => `<g transform="translate(${dx} ${dy})" opacity="${op}" fill="${col}" stroke="${col}">${shape}</g>`;
  if (dark) {
    return tone('#0b0d08', 1, 1.4, .8) + tone('#a9b99a', -.5, -.5, .22) + `<g fill="url(#sprout)" stroke="#6d7c60" stroke-width=".5">${shape}</g>` +
      `<path d="M50 86 L56 77 M50 86 L44 77" stroke="#3c4633" stroke-width=".4" opacity=".7" fill="none"/>`;
  }
  return tone('#fffdf6', 1, 1.4, .9) + tone('#6f7f63', -.4, -.4, .25) + `<g fill="url(#sprout)" stroke="#8a9b7c" stroke-width=".5">${shape}</g>` +
    `<path d="M50 86 L56 77 M50 86 L44 77" stroke="#7d8f70" stroke-width=".4" opacity=".6" fill="none"/>`;
}

/** SVG <defs> content containing every gradient and every plant/seedling as reusable groups. */
function buildDefs(theme = 'light') {
  const dark = theme === 'dark';
  let defs = SHARED_DEFS;
  if (dark) {
    defs = defs.replace('<stop offset="0" stop-color="#5a4630" stop-opacity=".32"/><stop offset="1" stop-color="#5a4630" stop-opacity="0"/>', '<stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/>')
      .replace('<stop offset="0" stop-color="#8b9d7e"/><stop offset="1" stop-color="#b3c2a3"/>', '<stop offset="0" stop-color="#4c5942"/><stop offset="1" stop-color="#6f7f62"/>')
      .replace('stop-color="#fff3c4" stop-opacity=".95"', 'stop-color="#ffd98a" stop-opacity=".55"').replace('stop-color="#ffe9a6" stop-opacity=".45"', 'stop-color="#f6c76a" stop-opacity=".25"').replace('stop-color="#ffe9a6" stop-opacity="0"', 'stop-color="#f6c76a" stop-opacity="0"');
  }
  for (let m = 0; m < 12; m++) {
    for (let k = 0; k < 3; k++) {
      const p = PALETTES[m][k];
      defs += gradientsFor(m, k, p);
      const art = FLOWERS[m](p, `${m}_${k}`);
      defs += `<g id="pl${m}_${k}">${art}</g><g id="sh${m}_${k}">${toShadow(art, dark ? '#000' : '#4a3a28')}</g>`;
    }
  }
  const sd = seedlingArt(theme);
  defs += `<g id="seedling">${sd}</g>`;
  return defs;
}

module.exports = { PALETTES, FLOWER_NAMES, FLOWERS, buildDefs };
