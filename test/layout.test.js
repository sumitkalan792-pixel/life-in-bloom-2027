'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../lib/layout');
const F = require('../lib/flowers');

test('exactly 365 plants with unique positions inside the canvas', () => {
  const p = L.plantPositions();
  assert.equal(p.length, 365);
  assert.equal(new Set(p.map((q) => `${q.x},${q.y}`)).size, 365);
  for (const q of p) {
    assert.ok(q.x > 60 && q.x < L.WIDTH - 60, `x ${q.x}`);
    assert.ok(q.y > 1000 && q.y + 25 < 2300, `y ${q.y}`);
  }
});
test('grid is balanced: 20 full rows of 18 plus a centred last row of 5', () => {
  const p = L.plantPositions();
  const rows = new Map();
  for (const q of p) rows.set(q.row, (rows.get(q.row) || 0) + 1);
  assert.equal(rows.size, 21);
  for (let r = 0; r < 20; r++) assert.equal(rows.get(r), 18);
  assert.equal(rows.get(20), 5);
  const last = p.filter((q) => q.row === 20);
  const centre = (last[0].x + last[4].x) / 2;
  assert.ok(Math.abs(centre - L.WIDTH / 2) < 0.01);
});
test('plants are placed in reading order and never overlap their neighbours', () => {
  const p = L.plantPositions();
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i];
    assert.ok(b.y > a.y || (b.y === a.y && b.x > a.x));
    if (a.y === b.y) assert.ok(b.x - a.x >= L.PITCH - 0.001);
  }
});
test('positions and plant looks are identical on every call (consistent all year)', () => {
  assert.deepEqual(L.plantPositions(), L.plantPositions());
  for (let i = 0; i < 365; i++) assert.equal(L.hash01(i, 1), L.hash01(i, 1));
  const v = new Set(); for (let i = 0; i < 365; i++) v.add(Math.floor(L.hash01(i, 1) * 3));
  assert.deepEqual([...v].sort(), [0, 1, 2]);
});
test('12 monthly flower types x 3 colour variants exist, in the requested order', () => {
  assert.deepEqual(F.FLOWER_NAMES, ['Carnation', 'Violet', 'Daffodil', 'Daisy', 'Lily of the Valley', 'Rose', 'Delphinium', 'Poppy', 'Aster', 'Marigold', 'Chrysanthemum', 'Narcissus']);
  assert.equal(F.PALETTES.length, 12);
  const defs = F.buildDefs();
  for (let m = 0; m < 12; m++) for (let k = 0; k < 3; k++) assert.ok(defs.includes(`id="pl${m}_${k}"`), `missing pl${m}_${k}`);
  assert.ok(defs.includes('id="seedling"'));
});
