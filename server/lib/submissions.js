// Validation, formatting and delivery of website form submissions.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { mailConfigured, sendSubmissionEmail } from './mail.js';
import { zohoConfigured, createLead } from './zoho.js';

export const SECTORS = {
  'ai-enterprise': 'AI & Enterprise',
  fintech: 'Fintech',
  agritech: 'AgriTech',
  mobility: 'Green Mobility',
  ecommerce: 'E-commerce',
  consumer: 'Consumer',
  civic: 'Civic',
  'waste-management': 'Waste Management',
  other: 'Other',
};
const SUBJECTS = ['General enquiry', 'Partnership', 'Investor relations', 'Careers', 'Media'];
const MODELS = ['B2C', 'B2B', 'B2B2C', 'Marketplace', 'Government / public sector', 'Other'];

export const LABELS = {
  name: 'Name', first_name: 'First name', last_name: 'Last name', email: 'Email', phone: 'Phone',
  location: 'Location', subject: 'Subject', message: 'Message', company: 'Company',
  sector: 'Sector', business_model: 'Business model', market_size: 'Market size',
  founders: 'Founders', summary: 'Everyday need served',
};

// Pitch-deck limit. Kept at 4 MB because Vercel rejects request bodies over 4.5 MB.
export const MAX_FILE_MB = 4;
const MAX_FILE = MAX_FILE_MB * 1024 * 1024;
const ON_VERCEL = Boolean(process.env.VERCEL);
// Vercel's filesystem is read-only except /tmp, which is temporary: failures there are also logged
const OUTBOX = process.env.OUTBOX_DIR || (ON_VERCEL ? '/tmp/svr-outbox' : fileURLToPath(new URL('../outbox', import.meta.url)));
const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;

const str = (form, key, max) => {
  const v = form.get(key);
  // Strip control characters (except newlines/tabs) so values are safe in email headers and logs
  return typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max) : '';
};
const oneLine = (s) => s.replace(/[\r\n]+/g, ' ');

function checkFile(file, errors) {
  if (!file || typeof file === 'string' || file.size === 0) return null;
  if (file.size > MAX_FILE) { errors.deck = `This file is larger than ${MAX_FILE_MB} MB.`; return null; }
  const name = oneLine(String(file.name || 'business-plan')).replace(/[\\/]/g, '_').slice(0, 150);
  if (!/\.(pdf|pptx?)$/i.test(name)) { errors.deck = 'Please upload a PDF or PowerPoint file.'; return null; }
  return { name, type: file.type || 'application/octet-stream', file };
}

async function readFileChecked(f, errors) {
  if (!f) return null;
  const buffer = Buffer.from(await f.file.arrayBuffer());
  // Check the file's real type from its first bytes, not just its name
  const head = buffer.subarray(0, 8);
  const isPdf = head.subarray(0, 5).toString('latin1') === '%PDF-';
  const isZip = head[0] === 0x50 && head[1] === 0x4b; // .pptx
  const isOle = head.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])); // .ppt
  const ext = f.name.split('.').pop().toLowerCase();
  const ok = (ext === 'pdf' && isPdf) || (ext === 'pptx' && isZip) || (ext === 'ppt' && isOle);
  if (!ok) { errors.deck = 'This file doesn’t look like a valid PDF or PowerPoint file.'; return null; }
  const type = { pdf: 'application/pdf', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', ppt: 'application/vnd.ms-powerpoint' }[ext];
  return { name: f.name, type, buffer };
}

export async function validate(kind, form) {
  const errors = {};
  const need = (key, val, msg) => { if (!val) errors[key] = msg; };
  const email = str(form, 'email', 254);
  if (!email) errors.email = 'Email is required.';
  else if (!EMAIL_RE.test(email)) errors.email = 'Enter a valid email address.';
  if (form.get('consent') == null) errors.consent = 'Please tick this box to continue.';

  let fields;
  let file = null;

  if (kind === 'contact') {
    const subject = str(form, 'subject', 60);
    fields = {
      name: oneLine(str(form, 'name', 120)),
      email,
      subject: SUBJECTS.includes(subject) ? subject : 'General enquiry',
      message: str(form, 'message', 5000),
    };
    need('name', fields.name, 'Name is required.');
    if (fields.message.length < 10) errors.message = fields.message ? 'Please write at least 10 characters.' : 'Message is required.';
  } else {
    const sector = str(form, 'sector', 40);
    const model = str(form, 'business_model', 60);
    fields = {
      first_name: oneLine(str(form, 'first_name', 80)),
      last_name: oneLine(str(form, 'last_name', 80)),
      email,
      phone: oneLine(str(form, 'phone', 40)),
      location: oneLine(str(form, 'location', 120)),
      company: oneLine(str(form, 'company', 200)),
      sector: SECTORS[sector] ? sector : '',
      business_model: MODELS.includes(model) ? model : '',
      market_size: oneLine(str(form, 'market_size', 300)),
      founders: str(form, 'founders', 1000),
      summary: str(form, 'summary', 1500),
    };
    need('first_name', fields.first_name, 'First name is required.');
    need('company', fields.company, 'Company name is required.');
    need('sector', fields.sector, 'Please choose a sector.');
    if (fields.summary.length < 30) errors.summary = fields.summary ? 'Please write at least 30 characters.' : 'This field is required.';
    file = checkFile(form.get('deck'), errors);
  }

  if (Object.keys(errors).length) return { errors };
  file = await readFileChecked(file, errors);
  if (Object.keys(errors).length) return { errors };
  return { fields, file };
}

/** Fields as [label, display value] rows, for emails and CRM descriptions. */
export function rows(sub) {
  return Object.entries(sub.fields)
    .filter(([, v]) => v)
    .map(([k, v]) => [LABELS[k] || k, k === 'sector' ? SECTORS[v] : v]);
}

async function saveToOutbox(sub, reason) {
  await mkdir(OUTBOX, { recursive: true });
  const base = join(OUTBOX, sub.id);
  const record = { ...sub, file: sub.file ? { name: sub.file.name, type: sub.file.type, size: sub.file.buffer.length } : null, savedBecause: reason };
  await writeFile(`${base}.json`, JSON.stringify(record, null, 2));
  if (sub.file) await writeFile(`${base}-${sub.file.name}`, sub.file.buffer);
  return base;
}

/**
 * Deliver a valid submission to every configured channel (Zoho Mail, Zoho CRM).
 * Succeeds if at least one channel accepted it. Anything that failed is also saved
 * to the outbox folder so no submission is lost.
 */
export async function deliver(kind, fields, file, meta) {
  const sub = {
    id: `${new Date().toISOString().replace(/[:.]/g, '-')}-${kind}-${randomBytes(3).toString('hex')}`,
    kind,
    receivedAt: new Date().toISOString(),
    ip: meta.ip,
    fields,
    file,
  };

  const channels = [];
  if (mailConfigured()) channels.push(['email', () => sendSubmissionEmail(sub)]);
  if (zohoConfigured()) channels.push(['zoho-crm', () => createLead(sub)]);

  if (!channels.length) {
    // On Vercel there is no durable disk, so a "dry run" would silently lose the submission.
    // Refuse honestly instead; the site shows the visitor an email fallback.
    if (ON_VERCEL) {
      console.warn(`[forms] ${kind} submission refused: Zoho Mail / Zoho CRM not configured in Vercel environment variables`);
      return { ok: false, notConfigured: true };
    }
    const path = await saveToOutbox(sub, 'dry-run: no Zoho Mail or Zoho CRM credentials configured');
    console.warn(`[forms] DRY RUN: ${kind} submission saved to ${path}.json (nothing was sent)`);
    return { ok: true, id: sub.id, dryRun: true };
  }

  const results = await Promise.allSettled(channels.map(([, run]) => run()));
  const failed = [];
  results.forEach((r, i) => {
    const name = channels[i][0];
    if (r.status === 'fulfilled') console.log(`[forms] ${sub.id}: ${name} ok${r.value ? ` (${r.value})` : ''}`);
    else { failed.push(name); console.error(`[forms] ${sub.id}: ${name} FAILED: ${r.reason?.message || r.reason}`); }
  });

  if (failed.length) {
    const path = await saveToOutbox(sub, `failed: ${failed.join(', ')}`).catch((e) => console.error('[forms] outbox write failed', e));
    if (path) console.warn(`[forms] ${sub.id}: saved to ${path}.json for manual follow-up`);
    // /tmp on Vercel doesn't persist, so also put the text fields in the function log for recovery
    if (ON_VERCEL) console.warn(`[forms] ${sub.id}: undelivered fields ${JSON.stringify({ kind, fields, file: sub.file ? sub.file.name : null })}`);
  }
  return { ok: failed.length < channels.length, id: sub.id };
}
