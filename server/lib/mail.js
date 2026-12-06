// Sends submission notifications to the team inbox through Zoho Mail SMTP.
import nodemailer from 'nodemailer';
import { rows, SECTORS } from './submissions.js';

const env = (k, d = '') => process.env[k] || d;
export const mailConfigured = () => Boolean(env('SMTP_USER') && env('SMTP_PASS'));

let transport;
function getTransport() {
  if (!transport) {
    const port = Number(env('SMTP_PORT', '465'));
    transport = nodemailer.createTransport({
      // Zoho data centre: smtp.zoho.in (India), smtp.zoho.com (US), smtp.zoho.eu (EU) …
      host: env('SMTP_HOST', `smtp.zoho.${env('ZOHO_DC', 'in')}`),
      port,
      secure: port === 465,
      auth: { user: env('SMTP_USER'), pass: env('SMTP_PASS') },
    });
  }
  return transport;
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function subjectLine(sub) {
  const f = sub.fields;
  return sub.kind === 'pitch'
    ? `[Website] Business plan: ${f.company} (${SECTORS[f.sector]})`
    : `[Website] ${f.subject}: ${f.name}`;
}

export async function sendSubmissionEmail(sub) {
  const data = rows(sub);
  const title = sub.kind === 'pitch' ? 'New business plan submission' : 'New website message';
  const text = `${title}\n\n${data.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nReceived ${sub.receivedAt} · ID ${sub.id}`;
  const html = `
<div style="font-family:Arial,Helvetica,sans-serif;color:#1F1F1D;max-width:640px">
  <p style="font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#8C7240;margin:0 0 8px">SVR Group Inc. · Website</p>
  <h2 style="margin:0 0 20px;font-size:22px">${esc(title)}</h2>
  <table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:14px">
    ${data.map(([k, v]) => `<tr><td style="padding:10px 12px 10px 0;border-bottom:1px solid #E5DFD5;color:#76736E;vertical-align:top;width:170px">${esc(k)}</td><td style="padding:10px 0;border-bottom:1px solid #E5DFD5;white-space:pre-wrap">${esc(v)}</td></tr>`).join('')}
  </table>
  ${sub.file ? `<p style="font-size:14px;margin:18px 0 0">Attachment: <strong>${esc(sub.file.name)}</strong></p>` : ''}
  <p style="font-size:12px;color:#76736E;margin-top:24px">Received ${esc(sub.receivedAt)} · ID ${esc(sub.id)} · Reply to this email to answer the sender directly.</p>
</div>`;

  const info = await getTransport().sendMail({
    from: { name: env('MAIL_FROM_NAME', 'SVR Group Website'), address: env('MAIL_FROM', env('SMTP_USER')) },
    to: env(sub.kind === 'pitch' ? 'PITCH_INBOX' : 'CONTACT_INBOX', env('TEAM_INBOX', 'info@svrgroupinc.com')),
    replyTo: { name: sub.fields.name || [sub.fields.first_name, sub.fields.last_name].filter(Boolean).join(' '), address: sub.fields.email },
    subject: subjectLine(sub),
    text,
    html,
    attachments: sub.file ? [{ filename: sub.file.name, content: sub.file.buffer, contentType: sub.file.type }] : [],
  });
  return info.messageId;
}
