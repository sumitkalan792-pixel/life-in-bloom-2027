'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const RealDate = Date;
let time, latency;
const draw = () => { time += latency; return Buffer.from('mock'); };
for (const [name, exports] of Object.entries({
  render: { renderWallpaper: () => ({png:draw()}) },
  engine: { renderCustom: () => ({buffer:draw(),contentType:'image/jpeg'}) }
})) {
  const id = require.resolve('../lib/'+name);
  require.cache[id] = {id,filename:id,loaded:true,exports};
}
const api = require('../api/wallpaper');
function call(query='', at='2026-12-31T18:00:00Z', ms=0, method='GET') {
  time=RealDate.parse(at); latency=ms;
  global.Date=class extends RealDate {
    constructor(...a){super(...(a.length?a:[time]));}
    static now(){return time;}
  };
  const r={setHeader(k,v){this[k]=v;},end(){}};
  try { api({url:'/api/wallpaper'+query,method},r); return r; }
  finally {global.Date=RealDate;}
}
const key='Vercel-CDN-Cache-Control';
test('iPhone daily cache accounts for render duration',()=>{
  const r=call('',undefined,3000);
  assert.equal(r[key],'public, max-age=1737, must-revalidate');
  assert.match(r['Cache-Control'],/max-age=0/);
});
test('Android and Windows URLs eligible',()=>{
 for(const q of ['?platform=android&width=1080&height=2408&theme=light&format=jpg','?platform=windows&width=2560&height=1600&format=jpg']) assert.match(call(q)[key],/max-age=1740,/);
});
test('no sharing near midnight',()=>assert.equal(call('','2026-12-31T18:29:00Z')[key],'no-store'));
test('midnight during rendering retries with January 1',()=>{
 const r=call('','2026-12-31T18:29:59Z',2000);
 assert.equal(r['X-Calendar-Date'],'2027-01-01');assert.equal(r['X-Days-Bloomed'],'1');
});
test('365 correct daily transitions',()=>{
 for(let d=0; d<365; d++){
  const t=RealDate.UTC(2026,11,31+d,18,30);
  const r=call('',new RealDate(t).toISOString());
  assert.equal(r['X-Days-Bloomed'],String(d+1));assert.match(r[key],/max-age=86340,/);
 }
});
test('preview, duplicate and unknown keys stay uncached',()=>{
 for(const q of ['?date=2027-07-01','?theme=light&theme=light','?x=1']) assert.equal(call(q)[key],'no-store');
});
test('HEAD and invalid dates stay uncached',()=>{
 assert.equal(call('',undefined,0,'HEAD')[key],'no-store');
 const r=call('?date=2027-02-29');assert.equal(r.statusCode,400);assert.equal(r['Cache-Control'],'no-store');
});
