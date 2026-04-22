const http = require('http');
const fs = require('fs');
const path = require('path');
const { deleteMediaAssets, listMediaAssets, loadContent, saveContent, saveUploadedAsset } = require('./lib/content-store');

const root = __dirname;
const port = process.env.PORT || 5500;
const rendererModulePath = path.join(root, 'lib', 'render-site.js');
const cacheableExtensions = new Set([
  '.css',
  '.js',
  '.json',
  '.svg',
  '.png',
  '.jpg',
  '.jpeg',
  '.mp4',
  '.woff',
  '.woff2',
  '.ttf',
  '.otf',
  '.eot',
  '.webp',
  '.gif',
  '.ico'
]);

const mimeTypes = {
  '.html': 'text/html; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.js': 'application/javascript; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.eot': 'application/vnd.ms-fontobject',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon'
};

function getCacheControl(ext) {
  return cacheableExtensions.has(ext) ? 'public, max-age=31536000, immutable' : 'no-cache';
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload, null, 2);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=UTF-8',
    'Cache-Control': 'no-cache',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function readJsonBody(req, limitBytes = 150 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;

    req.on('data', (chunk) => {
      totalBytes += chunk.length;

      if (totalBytes > limitBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }

      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        resolve(raw ? JSON.parse(raw) : {});
      } catch (error) {
        reject(new Error('Invalid JSON payload'));
      }
    });

    req.on('error', reject);
  });
}

function getEtag(stats) {
  return `"${stats.size}-${Math.floor(stats.mtimeMs)}"`;
}

function buildHeaders(filePath, stats) {
  const ext = path.extname(filePath).toLowerCase();
  return {
    'Content-Type': mimeTypes[ext] || 'application/octet-stream',
    'Cache-Control': getCacheControl(ext),
    'Last-Modified': stats.mtime.toUTCString(),
    ETag: getEtag(stats),
    'Accept-Ranges': 'bytes'
  };
}

function isFresh(req, headers) {
  const ifNoneMatch = req.headers['if-none-match'];
  if (ifNoneMatch && ifNoneMatch === headers.ETag) {
    return true;
  }

  const ifModifiedSince = req.headers['if-modified-since'];
  if (!ifModifiedSince) {
    return false;
  }

  return new Date(ifModifiedSince).getTime() >= new Date(headers['Last-Modified']).getTime();
}

function sendFile(req, res, filePath) {
  const stats = fs.statSync(filePath);
  const headers = buildHeaders(filePath, stats);
  const rangeHeader = req.headers.range;

  if (!rangeHeader && isFresh(req, headers)) {
    res.writeHead(304, headers);
    res.end();
    return;
  }

  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
    if (!match) {
      res.writeHead(416, { 'Content-Range': `bytes */${stats.size}` });
      res.end();
      return;
    }

    let start = match[1] ? Number(match[1]) : 0;
    let end = match[2] ? Number(match[2]) : stats.size - 1;

    if (Number.isNaN(start) || Number.isNaN(end) || start < 0 || end < start || end >= stats.size) {
      res.writeHead(416, { 'Content-Range': `bytes */${stats.size}` });
      res.end();
      return;
    }

    res.writeHead(206, {
      ...headers,
      'Content-Length': end - start + 1,
      'Content-Range': `bytes ${start}-${end}/${stats.size}`
    });

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    fs.createReadStream(filePath, { start, end })
      .on('error', () => {
        if (!res.headersSent) {
          res.writeHead(500);
        }
        res.end('Server error');
      })
      .pipe(res);
    return;
  }

  res.writeHead(200, {
    ...headers,
    'Content-Length': stats.size
  });

  if (req.method === 'HEAD') {
    res.end();
    return;
  }

  fs.createReadStream(filePath)
    .on('error', () => {
      if (!res.headersSent) {
        res.writeHead(500);
      }
      res.end('Server error');
    })
    .pipe(res);
}

function getWriteSiteFiles() {
  delete require.cache[require.resolve(rendererModulePath)];
  return require(rendererModulePath).writeSiteFiles;
}

function rebuildSite(content = loadContent()) {
  return getWriteSiteFiles()(root, content);
}

async function handleApiRequest(req, res, requestPath) {
  if (requestPath === '/api/admin/content' && req.method === 'GET') {
    sendJson(res, 200, { ok: true, content: loadContent() });
    return true;
  }

  if (requestPath === '/api/admin/content' && req.method === 'PUT') {
    const payload = await readJsonBody(req);
    const content = saveContent(payload);
    const files = rebuildSite(content).map((filePath) => path.relative(root, filePath).replace(/\\/g, '/'));
    sendJson(res, 200, { ok: true, content, generatedFiles: files });
    return true;
  }

  if (requestPath === '/api/admin/media' && req.method === 'GET') {
    sendJson(res, 200, { ok: true, items: listMediaAssets(root) });
    return true;
  }

  if (requestPath === '/api/admin/media' && req.method === 'POST') {
    const payload = await readJsonBody(req);
    const item = saveUploadedAsset(root, payload);
    sendJson(res, 201, { ok: true, item });
    return true;
  }

  if (requestPath === '/api/admin/media' && req.method === 'DELETE') {
    const payload = await readJsonBody(req);
    const result = deleteMediaAssets(root, Array.isArray(payload.paths) ? payload.paths : []);
    sendJson(res, 200, { ok: true, ...result, items: listMediaAssets(root) });
    return true;
  }

  if (requestPath === '/api/admin/rebuild' && req.method === 'POST') {
    const content = loadContent();
    const files = rebuildSite(content).map((filePath) => path.relative(root, filePath).replace(/\\/g, '/'));
    sendJson(res, 200, { ok: true, generatedFiles: files });
    return true;
  }

  return false;
}

rebuildSite();

http.createServer(async (req, res) => {
  const requestPath = decodeURIComponent((req.url || '/').split('?')[0]);

  if (requestPath.startsWith('/api/')) {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Cache-Control': 'no-cache'
      });
      res.end();
      return;
    }

    try {
      const handled = await handleApiRequest(req, res, requestPath);

      if (!handled) {
        res.writeHead(404);
        res.end('Not found');
      }
    } catch (error) {
      const statusCode = error.message === 'Payload too large' ? 413 : 400;
      sendJson(res, statusCode, { ok: false, error: error.message || 'Request failed' });
    }

    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    res.end('Method not allowed');
    return;
  }

  let filePath = path.resolve(root, `.${requestPath === '/' ? '/index.html' : requestPath}`);

  if (!filePath.startsWith(root)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }

  if (!fs.existsSync(filePath)) {
    const fallback = path.join(root, 'index.html');
    if (path.extname(filePath) === '' && fs.existsSync(fallback)) {
      filePath = fallback;
    } else {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
  }

  sendFile(req, res, filePath);
}).listen(port, () => {
  console.log(`Void Studio local server running at http://localhost:${port}`);
});
