'use strict';
const jpeg = require('jpeg-js');
const { LIMITS } = require('./params');

/** Encode RGBA pixels as JPEG, lowering quality step by step until it fits Vercel's response limit. */
function encodeJpeg(width, height, rgba, maxBytes = LIMITS.maxBytes) {
  let out;
  for (const q of [90, 82, 74, 66]) {
    out = { quality: q, data: jpeg.encode({ data: rgba, width, height }, q).data };
    if (out.data.length <= maxBytes) break;
  }
  return out;
}
module.exports = { encodeJpeg };
