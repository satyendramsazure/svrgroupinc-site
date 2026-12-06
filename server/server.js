// SVR Group Inc. website form handler: local / self-hosted server.
//   POST /api/contact   – "Send a message" form
//   POST /api/pitch     – "Submit a business plan" form (multipart, optional deck ≤ 4 MB)
//   GET  /api/health    – shows whether email and CRM delivery are configured
// Also serves the static site from ../site (set SERVE_STATIC=false if the site is hosted elsewhere).
// On Vercel the same endpoints run as serverless functions from /api (see vercel.json).
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { formEndpoint, healthEndpoint, json } from './lib/handler.js';
import { mailConfigured } from './lib/mail.js';
import { zohoConfigured } from './lib/zoho.js';

const PORT = Number(process.env.PORT || 8787);
const SITE_DIR = resolve(process.env.SITE_DIR || fileURLToPath(new URL('../site', import.meta.url)));
const SERVE_STATIC = process.env.SERVE_STATIC !== 'false';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ico': 'image/x-icon', '.pdf': 'application/pdf',
};

async function serveStatic(req, res) {
  let path = decodeURIComponent(new URL(req.url, 'http://local').pathname);
  if (path.endsWith('/')) path += 'index.html';
  const file = resolve(join(SITE_DIR, path));
  if (file !== SITE_DIR && !file.startsWith(SITE_DIR + sep)) { res.writeHead(403).end(); return; }
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
  }
}

const routes = {
  '/api/contact': formEndpoint('contact'),
  '/api/pitch': formEndpoint('pitch'),
  '/api/health': healthEndpoint,
};

const server = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://local');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (pathname.startsWith('/api/')) {
    const route = routes[pathname];
    if (!route) return json(res, 404, { ok: false, error: 'Not found' });
    return route(req, res);
  }

  if (SERVE_STATIC && (req.method === 'GET' || req.method === 'HEAD')) return serveStatic(req, res);
  res.writeHead(404).end();
});

server.listen(PORT, () => {
  console.log(`[forms] listening on http://localhost:${PORT}`);
  console.log(`[forms] Zoho Mail: ${mailConfigured() ? 'configured' : 'NOT configured'} · Zoho CRM: ${zohoConfigured() ? 'configured' : 'NOT configured'}`);
  if (!mailConfigured() && !zohoConfigured()) console.log('[forms] DRY RUN: submissions are only saved to server/outbox/');
});
