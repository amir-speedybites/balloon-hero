// Balloon Hero — zero-dependency static server for Unity WebGL (Railway-ready)
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8080;
const ROOT = __dirname;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.wasm': 'application/wasm',
  '.data': 'application/octet-stream',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
};

const server = http.createServer((req, res) => {
  let urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  if (urlPath === '/' || urlPath === '') urlPath = '/index.html';
  if (urlPath === '/healthz') { res.writeHead(200, {'Content-Type':'text/plain'}); return res.end('ok'); }

  const filePath = path.normalize(path.join(ROOT, urlPath));
  if (!filePath.startsWith(ROOT)) { res.writeHead(403); return res.end('Forbidden'); }

  const ext = path.extname(filePath).toLowerCase();
  const type = TYPES[ext] || 'application/octet-stream';
  const acceptGzip = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  const gzPath = filePath + '.gz';

  const send = (fp, headers) => {
    fs.stat(fp, (err, st) => {
      if (err || !st.isFile()) { res.writeHead(404, {'Content-Type':'text/plain'}); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Length': st.size, ...headers });
      if (req.method === 'HEAD') return res.end();
      fs.createReadStream(fp).pipe(res);
    });
  };

  const cache = urlPath.startsWith('/Build/')
    ? 'public, max-age=86400'
    : 'no-cache';

  if (acceptGzip && fs.existsSync(gzPath)) {
    send(gzPath, {
      'Content-Type': type,
      'Content-Encoding': 'gzip',
      'Cache-Control': cache,
      'Vary': 'Accept-Encoding',
    });
  } else {
    send(filePath, { 'Content-Type': type, 'Cache-Control': cache });
  }
});

server.listen(PORT, () => console.log('Balloon Hero listening on ' + PORT));
