'use strict';
const zlib = require('zlib');
function readPng(buf) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (!buf.subarray(0, 8).equals(sig)) throw new Error('Not a PNG (bad signature)');
  const width = buf.readUInt32BE(16), height = buf.readUInt32BE(20);
  let off = 8; const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off), type = buf.toString('ascii', off + 4, off + 8);
    if (type === 'IDAT') idat.push(buf.subarray(off + 8, off + 8 + len));
    off += 12 + len;
    if (type === 'IEND') break;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  return { width, height, bitDepth: buf[24], colorType: buf[25], rawLength: raw.length };
}
module.exports = { readPng };

// ---- extra helpers for the cross-platform tests ----
const { Resvg } = require('@resvg/resvg-js');
const jpeg = require('jpeg-js');

/** Decode a PNG or JPEG buffer to RGBA pixels with an independent decoder. */
function decodeImage(buf) {
  if (buf[0] === 0xff && buf[1] === 0xd8) { const d = jpeg.decode(buf, { useTArray: true }); return { width: d.width, height: d.height, pixels: d.data, kind: 'jpeg' }; }
  const info = readPng(buf);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${info.width}" height="${info.height}"><image width="${info.width}" height="${info.height}" xlink:href="data:image/png;base64,${buf.toString('base64')}"/></svg>`;
  const r = new Resvg(svg).render();
  return { width: r.width, height: r.height, pixels: r.pixels, kind: 'png' };
}
function meanLuma(img) {
  let sum = 0, n = 0;
  for (let i = 0; i < img.pixels.length; i += 4 * 97) { sum += 0.2126 * img.pixels[i] + 0.7152 * img.pixels[i + 1] + 0.0722 * img.pixels[i + 2]; n++; }
  return sum / n;
}
/** Call an api handler with a fake request/response (no network needed). */
function callApi(handler, url, method = 'GET') {
  return new Promise((resolve) => {
    const res = { headers: {}, statusCode: 0, setHeader(k, v) { this.headers[k.toLowerCase()] = String(v); }, end(body) { resolve({ status: this.statusCode, headers: this.headers, body }); } };
    handler({ url, method }, res);
  });
}
module.exports.decodeImage = decodeImage; module.exports.meanLuma = meanLuma; module.exports.callApi = callApi;
