'use strict';
// Runs the website on your own computer for testing:  npm run dev   ->  http://localhost:3000
const http = require('http');
const fs = require('fs');
const path = require('path');
const wallpaper = require('../api/wallpaper');
const status = require('../api/status');
const port = Number(process.env.PORT) || 3000;
const server = http.createServer((req, res) => {
  const p = new URL(req.url, 'http://localhost').pathname;
  if (p === '/api/wallpaper') return wallpaper(req, res);
  if (p === '/api/status') return status(req, res);
  if (p === '/' || p === '/index.html') { res.setHeader('Content-Type', 'text/html; charset=utf-8'); return res.end(fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'))); }
  res.statusCode = 404; res.end('Not found');
});
if (require.main === module) server.listen(port, () => console.log(`Life in Bloom running at http://localhost:${port}`));
module.exports = server;
