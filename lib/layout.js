'use strict';
const { TOTAL_DAYS } = require('./dates');

const WIDTH = 1179;
const HEIGHT = 2556;
const COLS = 18;
const PITCH = 50;
const GRID_TOP = 1195;
const ART = 100; // plant artwork box size (units)
const ART_SCALE = 0.46;
const SEED_SCALE = 0.92;

/** Fixed centre position of every one of the 365 plants. Never depends on the date. */
function plantPositions() {
  const rows = Math.ceil(TOTAL_DAYS / COLS);
  const left = (WIDTH - COLS * PITCH) / 2;
  const out = [];
  for (let i = 0; i < TOTAL_DAYS; i++) {
    const r = Math.floor(i / COLS), c = i % COLS;
    const inRow = r === rows - 1 ? TOTAL_DAYS - COLS * (rows - 1) : COLS;
    const offset = ((COLS - inRow) * PITCH) / 2; // centre the short last row
    out.push({ index: i, row: r, col: c, x: left + offset + c * PITCH + PITCH / 2, y: GRID_TOP + r * PITCH + PITCH / 2 });
  }
  return out;
}

/** Deterministic pseudo-random number (0..1) from an integer. */
function hash01(n, salt = 0) {
  let h = (n * 374761393 + salt * 668265263 + 1274126177) | 0;
  h = (h ^ (h >>> 13)) * 1274126177 | 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return h / 4294967296;
}

module.exports = { WIDTH, HEIGHT, COLS, PITCH, GRID_TOP, ART, ART_SCALE, SEED_SCALE, plantPositions, hash01 };
