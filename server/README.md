# SVR Group website — form handler

Receives the two forms on `contact.html` and delivers each submission to:

1. **Zoho Mail**: a notification email to your team inbox. The pitch deck is attached, and *Reply* goes straight to the sender.
2. **Zoho CRM**: a new **Lead**. Sector, business model, summary and so on go in the description (or in custom fields), and the pitch deck is attached to the lead.

| Endpoint | Form |
|---|---|
| `POST /api/contact` | Send a message |
| `POST /api/pitch` | Submit a business plan (optional PDF/PPT deck, up to 4 MB) |
| `GET /api/health` | Shows whether email and CRM are configured |

Built in: server-side validation (including checking that uploaded files really are PDF/PowerPoint), a spam honeypot, a per-IP rate limit (5 per 10 minutes), and an **outbox fallback**. If email or the CRM is down, the submission is saved to `server/outbox/` so nothing is lost.

## Run it locally

Requires Node.js 22.9 or newer.

```powershell
cd server
npm install
copy .env.example .env
npm start
```

Open http://localhost:8787. The server also serves the website from `../site`. With `.env` left empty it runs in **dry-run mode**: submissions are only saved to `server/outbox/`.

## 1. Connect Zoho Mail (≈ 5 minutes)

1. Pick (or create) the mailbox that will *send* notifications, e.g. `website@svrgroupinc.com`.
2. In Zoho Mail go to **My Account → Security → App Passwords** and generate a password named "Website".
3. In `.env`, set `SMTP_USER` to that mailbox and `SMTP_PASS` to the app password.
4. Set `TEAM_INBOX` to where notifications should arrive. Optionally send business plans elsewhere with `PITCH_INBOX`.
5. Make sure `ZOHO_DC` matches your account: `in` if you log in at zoho.**in**, `com` for zoho.**com**.

## 2. Connect Zoho CRM (≈ 10 minutes)

The server uses a Zoho **Self Client** refresh token, which never expires unless you revoke it.

1. Go to the API console for your data centre (https://api-console.zoho.in for India) → **Add Client → Self Client**. Copy the **Client ID** and **Client Secret** into `.env`.
2. In the Self Client's **Generate Code** tab, enter the scope
   `ZohoCRM.modules.leads.CREATE,ZohoCRM.modules.leads.UPDATE,ZohoCRM.modules.attachments.CREATE`
   (or `ZohoCRM.modules.ALL`), choose a 10-minute duration, and copy the generated code.
3. Within 10 minutes, exchange the code for a refresh token:

   ```powershell
   curl.exe -X POST "https://accounts.zoho.in/oauth/v2/token" -d "grant_type=authorization_code" -d "client_id=YOUR_CLIENT_ID" -d "client_secret=YOUR_CLIENT_SECRET" -d "code=THE_CODE"
   ```

   Put the `refresh_token` from the response into `ZOHO_REFRESH_TOKEN` in `.env`.

**Optional CRM tidy-ups**
- **Lead Source:** add picklist options such as "Website - Business Plan" in Zoho (Setup → Modules → Leads → Lead Source), then set `ZOHO_LEAD_SOURCE_PITCH` / `ZOHO_LEAD_SOURCE_CONTACT`.
- **Custom fields:** create fields like *Sector* or *Market Size* on Leads and map them with `ZOHO_FIELD_MAP`, e.g. `{"sector":"Sector","market_size":"Market_Size"}`.
- **Assignment rules and alerts** run automatically, because leads are created with the `workflow` trigger.

Restart the server and check http://localhost:8787/api/health. It should show `"email":true,"crm":true`. Then send one test submission from each form.

## Deploying on Vercel (current setup)

The site is deployed to the Vercel project **svrgroupinc-site**. The static site is served from `site/`, and the forms run as serverless functions in `/api` (`api/contact.js`, `api/pitch.js`, `api/health.js`), which use the same code as this server (`server/lib/handler.js`).

- **Connect Zoho:** in the Vercel dashboard → svrgroupinc-site → Settings → Environment Variables, add the same variables as in `.env.example` (`SMTP_USER`, `SMTP_PASS`, `TEAM_INBOX`, `ZOHO_DC`, `ZOHO_CLIENT_ID`, `ZOHO_CLIENT_SECRET`, `ZOHO_REFRESH_TOKEN`, …) for Production and Preview, then redeploy. Until then the forms reply "Our online form isn't connected yet. Please email info@svrgroupinc.com instead." On Vercel, submissions are never saved to disk instead of being sent, because there's no durable disk.
- **Check:** `https://<deployment>/api/health` shows `"email":true,"crm":true` once connected.
- **Upload limit:** pitch decks are capped at 4 MB because Vercel rejects request bodies over 4.5 MB.
- **Deploy a preview** (from the project root): `vercel deploy`
- **Publish to production:** `vercel deploy --prod`. The first deployment was made with `--skip-domain`, so `svrgroupinc-site.vercel.app` isn't assigned yet; run `vercel promote <deployment-url>` or deploy with `--prod` when the site is ready to go public.
- **Access:** Vercel Authentication protects every `*.vercel.app` address of this project, so only people signed in to your Vercel team can open them. Custom domains (e.g. www.svrgroupinc.com, once added) are public.

## Deploying elsewhere

The server is a single Node.js process with one dependency (`nodemailer`), so it runs anywhere Node does: Render, Railway, a VPS, AWS Lightsail, or an office server.

- **Same domain (simplest):** deploy this server and let it serve the site (`SERVE_STATIC=true`). The forms already post to `/api/contact` and `/api/pitch`.
- **Site hosted elsewhere** (e.g. static hosting): deploy this server at, say, `forms.svrgroupinc.com` with `SERVE_STATIC=false` and `ALLOWED_ORIGINS=https://www.svrgroupinc.com`. Then change `data-endpoint` on both forms in `site/contact.html` to the full URL, e.g. `https://forms.svrgroupinc.com/api/pitch`.
- Behind a proxy, set `TRUST_PROXY=true` so rate limiting sees real visitor IPs.
- Set the secrets as environment variables on the host instead of uploading `.env`.

## Privacy note

Submissions contain personal data. `server/outbox/` is excluded from git; clear it after following up on anything saved there. The consent checkbox text and the Privacy page should describe this processing.
