// Creates a Lead in Zoho CRM for each submission (and attaches the pitch deck).
// Auth: OAuth 2.0 "Self Client" refresh token → short-lived access token (cached).
import { rows, SECTORS } from './submissions.js';

const env = (k, d = '') => process.env[k] || d;
const dc = () => env('ZOHO_DC', 'in');
const accountsBase = () => env('ZOHO_ACCOUNTS_BASE', `https://accounts.zoho.${dc()}`);
const apiBase = () => env('ZOHO_API_BASE', `https://www.zohoapis.${dc()}`);

export const zohoConfigured = () =>
  Boolean(env('ZOHO_CLIENT_ID') && env('ZOHO_CLIENT_SECRET') && env('ZOHO_REFRESH_TOKEN'));

let cached = { token: '', expires: 0 };
async function accessToken() {
  if (cached.token && Date.now() < cached.expires - 60_000) return cached.token;
  const res = await fetch(`${accountsBase()}/oauth/v2/token`, {
    method: 'POST',
    body: new URLSearchParams({
      refresh_token: env('ZOHO_REFRESH_TOKEN'),
      client_id: env('ZOHO_CLIENT_ID'),
      client_secret: env('ZOHO_CLIENT_SECRET'),
      grant_type: 'refresh_token',
    }),
  });
  const json = await res.json().catch(() => ({}));
  if (!json.access_token) throw new Error(`Zoho token refresh failed (${res.status}): ${json.error || 'no access_token'}`);
  cached = { token: json.access_token, expires: Date.now() + (json.expires_in || 3600) * 1000 };
  return cached.token;
}

function splitName(full) {
  const parts = full.trim().split(/\s+/);
  return parts.length > 1 ? { first: parts.slice(0, -1).join(' '), last: parts.at(-1) } : { first: '', last: parts[0] };
}

/** Optional mapping of form fields to Zoho custom fields, e.g. {"sector":"Sector","market_size":"Market_Size"} */
function customFieldMap() {
  try { return JSON.parse(env('ZOHO_FIELD_MAP', '{}')); } catch { console.warn('[zoho] ZOHO_FIELD_MAP is not valid JSON, ignoring'); return {}; }
}

export function toLead(sub) {
  const f = sub.fields;
  const description = [
    sub.kind === 'pitch' ? 'Business plan submitted via svrgroupinc.com' : 'Message sent via svrgroupinc.com contact form',
    '',
    ...rows(sub).filter(([k]) => !['Name', 'First name', 'Last name', 'Email', 'Phone', 'Company'].includes(k)).map(([k, v]) => `${k}: ${v}`),
    '',
    ...(sub.file ? [`Pitch deck attached: ${sub.file.name}`] : []),
    `Submission ID: ${sub.id}`,
  ].join('\n');

  let lead;
  if (sub.kind === 'pitch') {
    lead = {
      First_Name: f.last_name ? f.first_name : undefined,
      Last_Name: f.last_name || f.first_name, // Last_Name is mandatory in Zoho
      Email: f.email,
      Phone: f.phone || undefined,
      Company: f.company,
      City: f.location || undefined,
      Description: description,
    };
  } else {
    const n = splitName(f.name);
    lead = {
      First_Name: n.first || undefined,
      Last_Name: n.last,
      Email: f.email,
      // Company is mandatory on Zoho Leads; contact-form senders don't give one
      Company: env('ZOHO_CONTACT_COMPANY', 'Website enquiry'),
      Description: description,
    };
  }

  const source = env(sub.kind === 'pitch' ? 'ZOHO_LEAD_SOURCE_PITCH' : 'ZOHO_LEAD_SOURCE_CONTACT', env('ZOHO_LEAD_SOURCE'));
  if (source) lead.Lead_Source = source;

  for (const [field, apiName] of Object.entries(customFieldMap())) {
    if (f[field]) lead[apiName] = field === 'sector' ? SECTORS[f[field]] : f[field];
  }
  return JSON.parse(JSON.stringify(lead)); // drop undefined keys
}

export async function createLead(sub) {
  const token = await accessToken();
  const auth = { Authorization: `Zoho-oauthtoken ${token}` };

  const res = await fetch(`${apiBase()}/crm/v6/Leads`, {
    method: 'POST',
    headers: { ...auth, 'Content-Type': 'application/json' },
    // "workflow" lets the CRM's own assignment rules / alerts run on the new lead
    body: JSON.stringify({ data: [toLead(sub)], trigger: ['workflow'] }),
  });
  const json = await res.json().catch(() => ({}));
  const row = json.data?.[0];
  if (!res.ok || row?.code !== 'SUCCESS') {
    if (res.status === 401) cached = { token: '', expires: 0 };
    throw new Error(`Zoho lead create failed (${res.status}): ${row?.code || json.code || ''} ${row?.message || json.message || ''}`.trim());
  }
  const id = row.details.id;

  if (sub.file) {
    const fd = new FormData();
    fd.append('file', new Blob([sub.file.buffer], { type: sub.file.type }), sub.file.name);
    const up = await fetch(`${apiBase()}/crm/v6/Leads/${id}/Attachments`, { method: 'POST', headers: auth, body: fd });
    if (!up.ok) throw new Error(`Zoho lead ${id} created, but attaching the deck failed (${up.status})`);
  }
  return `lead ${id}`;
}
