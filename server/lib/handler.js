// Shared HTTP handling for the website forms. Used by the local Node server (server/server.js)
// and by the Vercel serverless functions in /api (api/contact.js, api/pitch.js, api/health.js).
import { validate, deliver, MAX_FILE_MB } from './submissions.js';
import { mailConfigured } from './mail.js';
import { zohoConfigured } from './zoho.js';

const ON_VERCEL = Boolean(process.env.VERCEL);
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
// Behind Vercel's (or any) proxy the visitor IP is in x-forwarded-for
const TRUST_PROXY = process.env.TRUST_PROXY === 'true' || ON_VERCEL;
// Deck limit + room for the text fields. Vercel itself rejects request bodies over 4.5 MB.
const MAX_BODY = (MAX_FILE_MB + 0.4) * 1024 * 1024;
const RATE_LIMIT = Number(process.env.RATE_LIMIT || 5); // submissions per IP per window
const RATE_WINDOW_MS = 10 * 60 * 1000;
const FALLBACK_EMAIL = 'info@svrgroupinc.com';

// In-memory, per instance: on serverless this is best-effort (each warm instance keeps its own count)
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 10_000) for (const [k, v] of hits) if (!v.some((t) => now - t < RATE_WINDOW_MS)) hits.delete(k);
  return recent.length > RATE_LIMIT;
}

function clientIp(req) {
  if (TRUST_PROXY && req.headers['x-forwarded-for']) return String(req.headers['x-forwarded-for']).split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}

function cors(req, res) {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');
  }
}

export function json(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(body));
}

function tooLarge() { return Object.assign(new Error('too large'), { status: 413 }); }

function readBody(req) {
  // Some runtimes hand over an already-buffered body
  if (Buffer.isBuffer(req.rawBody)) return Promise.resolve(req.rawBody);
  return new Promise((resolveBody, reject) => {
    const declared = Number(req.headers['content-length'] || 0);
    if (declared > MAX_BODY) return reject(tooLarge());
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) { reject(tooLarge()); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolveBody(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function handleForm(kind, req, res) {
  const ip = clientIp(req);
  if (rateLimited(ip)) return json(res, 429, { ok: false, error: 'Too many submissions. Please wait a few minutes and try again.' });

  const type = req.headers['content-type'] || '';
  if (!/^(multipart\/form-data|application\/x-www-form-urlencoded)/i.test(type)) {
    return json(res, 415, { ok: false, error: 'Unsupported content type.' });
  }

  let form;
  try {
    const body = await readBody(req);
    form = await new Request('http://local/', { method: 'POST', headers: { 'content-type': type }, body }).formData();
  } catch (e) {
    if (e.status === 413) {
      return json(res, 413, {
        ok: false,
        error: `The upload is too large. Files must be ${MAX_FILE_MB} MB or less. For a larger deck, email it to ${FALLBACK_EMAIL}.`,
        errors: { deck: `This file is larger than ${MAX_FILE_MB} MB.` },
      });
    }
    return json(res, 400, { ok: false, error: 'The form data could not be read.' });
  }

  // Honeypot: real people never fill this hidden field. Pretend success so bots move on.
  if (typeof form.get('company_website') === 'string' && form.get('company_website').trim()) {
    console.warn(`[forms] honeypot triggered from ${ip}, dropped`);
    return json(res, 200, { ok: true });
  }

  const { errors, fields, file } = await validate(kind, form);
  if (errors) return json(res, 400, { ok: false, error: 'Please check the highlighted fields.', errors });

  try {
    const result = await deliver(kind, fields, file, { ip });
    if (result.notConfigured) {
      return json(res, 503, { ok: false, error: `Our online form isn’t connected yet. Please email ${FALLBACK_EMAIL} instead.` });
    }
    if (!result.ok) return json(res, 502, { ok: false, error: `We couldn’t deliver your submission just now. Please try again, or email ${FALLBACK_EMAIL}.` });
    return json(res, 200, { ok: true, id: result.id });
  } catch (e) {
    console.error('[forms] unexpected error', e);
    return json(res, 500, { ok: false, error: `Something went wrong on our side. Please try again, or email ${FALLBACK_EMAIL}.` });
  }
}

/** Request handler for one form endpoint ('contact' | 'pitch'): CORS, method checks, then the form. */
export function formEndpoint(kind) {
  return async function (req, res) {
    cors(req, res);
    if (req.method === 'OPTIONS') { res.statusCode = 204; res.end(); return; }
    if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'Method not allowed' });
    return handleForm(kind, req, res);
  };
}

/** GET /api/health: shows whether email and CRM delivery are configured. */
export function healthEndpoint(req, res) {
  if (req.method !== 'GET') return json(res, 405, { ok: false, error: 'Method not allowed' });
  return json(res, 200, { ok: true, email: mailConfigured(), crm: zohoConfigured(), maxUploadMb: MAX_FILE_MB });
}
