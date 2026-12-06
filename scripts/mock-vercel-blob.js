// Minimal local stand-in for the Vercel Blob REST API — for real local
// upload testing only. Implements PUT (upload), POST /delete, and GET
// (list), matching what src/lib/storage/blob.ts actually calls.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const PORT = 8090;
const STORE_DIR = '/tmp/mock-blob-store';
fs.mkdirSync(STORE_DIR, { recursive: true });

// pathname -> { size, uploadedAt, contentType }
const blobs = new Map();

function pathnameToFile(pathname) {
  return path.join(STORE_DIR, pathname.replace(/\//g, '__'));
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (req.method === 'PUT') {
    const pathname = decodeURIComponent(url.pathname.slice(1));
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const buffer = Buffer.concat(chunks);
      fs.writeFileSync(pathnameToFile(pathname), buffer);
      blobs.set(pathname, {
        size: buffer.length,
        uploadedAt: new Date().toISOString(),
        contentType: req.headers['content-type'] || 'application/octet-stream',
      });
      const publicUrl = `http://localhost:${PORT}/${pathname}`;
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        url: publicUrl,
        downloadUrl: publicUrl,
        pathname,
        contentType: blobs.get(pathname).contentType,
        contentDisposition: `inline; filename="${path.basename(pathname)}"`,
      }));
    });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/delete') {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const { urls } = JSON.parse(Buffer.concat(chunks).toString() || '{}');
      for (const u of urls || []) {
        const pathname = decodeURIComponent(new URL(u).pathname.slice(1));
        blobs.delete(pathname);
        try { fs.unlinkSync(pathnameToFile(pathname)); } catch {}
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({}));
    });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/') {
    const prefix = url.searchParams.get('prefix') || '';
    const matching = [...blobs.entries()].filter(([p]) => p.startsWith(prefix));
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      cursor: undefined,
      hasMore: false,
      blobs: matching.map(([pathname, meta]) => ({
        url: `http://localhost:${PORT}/${pathname}`,
        downloadUrl: `http://localhost:${PORT}/${pathname}`,
        pathname,
        size: meta.size,
        uploadedAt: meta.uploadedAt,
      })),
    }));
    return;
  }

  // Serve the actual uploaded file content (so an uploaded image could be
  // viewed directly, e.g. via curl -o, confirming the bytes really landed).
  if (req.method === 'GET') {
    const pathname = decodeURIComponent(url.pathname.slice(1));
    const file = pathnameToFile(pathname);
    if (blobs.has(pathname) && fs.existsSync(file)) {
      res.writeHead(200, { 'Content-Type': blobs.get(pathname).contentType });
      fs.createReadStream(file).pipe(res);
      return;
    }
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'not_found' }));
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[mock-blob] listening on http://localhost:${PORT}`);
});
