import { createServer } from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const index = resolve(root, 'index.html');
const port = Number(process.env.PORT || 10000);
if (!existsSync(index)) throw new Error('Build missing: run npm run build first.');
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT');

const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
  '.wasm': 'application/wasm', '.txt': 'text/plain; charset=utf-8',
};
const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const reply = (code, body) => {
    res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(req.method === 'HEAD' ? undefined : body);
  };
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return reply(405, 'Method not allowed');
  }
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (path.includes('\\') || path.includes('\0')) return reply(400, 'Invalid path');
    if (path === '/health') return reply(200, 'ok');
    let file = resolve(root, '.' + path);
    if (file !== resolve(root) && !file.startsWith(resolve(root) + sep)) return reply(403, 'Forbidden');
    let info = await stat(file).catch(() => null);
    if (!info?.isFile()) {
      if (path !== '/' && (extname(path) || path.startsWith('/assets/') || path.startsWith('/data/'))) {
        return reply(404, 'Not found');
      }
      file = index;
      info = await stat(file);
    }
    const immutable = path.startsWith('/assets/') && file !== index;
    res.writeHead(200, {
      'Content-Type': types[extname(file)] || 'application/octet-stream',
      'Content-Length': info.size,
      'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
    });
    if (req.method === 'HEAD') return res.end();
    const stream = createReadStream(file);
    stream.on('error', () => res.destroy());
    res.on('close', () => stream.destroy());
    stream.pipe(res);
  } catch (err) {
    if (res.headersSent) return res.destroy();
    reply(err instanceof URIError ? 400 : 500, err instanceof URIError ? 'Invalid path' : 'Internal server error');
  }
});
server.listen(port, '0.0.0.0', () => console.log(`KOYALI production site listening on 0.0.0.0:${port}`));
process.on('SIGTERM', () => server.close(() => process.exit(0)));
