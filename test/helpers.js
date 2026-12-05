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
