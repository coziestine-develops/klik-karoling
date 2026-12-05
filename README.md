# Virtual Ngaroling (v2)

A Christmas platform for sharing a Filipino caroling video with a public link and QR code. Viewers watch the video, then can voluntarily send a gift through GCash. The app only displays the creator's QR code. It never processes or verifies payments.

**Stack:** React, Vite, JavaScript, Tailwind CSS, styled-components (buttons), React Router, Font Awesome (CDN), qrcode · Supabase (Postgres, public Storage buckets, Edge Functions) · Vercel

## Security model

- **No accounts.** Creation is anonymous, so it is protected by validation and rate limits instead.
- **Only the server writes.** Storage buckets have no anonymous insert, update, delete, or list policies. The table has RLS enabled with no policies. The service-role key exists only inside Edge Functions.
- **Unguessable paths.** Each file lives at `slug/kind-<16 random hex>.ext`. Slugs are 12 characters from a 32-character alphabet, about 60 bits of entropy. Files are public by URL, so nothing lists them.
- **Pages activate only after verification.** A page starts with `is_active = false`. Finalize checks each uploaded file's first bytes against its type signature (MP4/MOV/WebM, PNG/JPEG) and its size, then activates it. Failed files are deleted.
- **Direct-to-storage uploads.** Videos never pass through an Edge Function. Each upload uses a single-use signed URL and a server-generated path. Client file names are ignored.
- **Rate limits.** A Postgres fixed-window limiter, keyed by a hashed client IP. Limits: 10 creations per hour, 120 reads per minute.
- **Cleanup.** An hourly job removes abandoned uploads after 24 hours and expires pages after 180 days, deleting their files.

## Project layout

```
api/og.js                      Link-preview HTML for social crawlers (see "Link previews")
src/
  pages/        Landing, Create, Success/:slug, Ngaroling (/n/:slug), Privacy, Terms, NotFound
  components/   Layout, Navbar, Footer, Button, Toast, Decorations, FileDropzone, QRPanel, ShareBar, GiftPopup
  hooks/        useCreateNgaroling, useNgaroling, useObjectUrl
  lib/          api (Edge Function client, signed uploads), validation, qr, share, format
supabase/
  migrations/001_ngarolings.sql
  functions/
    create-ngaroling/   init and finalize
    get-ngaroling/      public read
    cleanup/            scheduled expiry
    _shared/            admin client, http, security, media
```

## Setup

### 1. Supabase

1. Create a project and run `supabase/migrations/001_ngarolings.sql` in the SQL editor, or use `supabase db push`.
2. Deploy the functions with the Supabase CLI:

```bash
supabase link --project-ref YOUR-PROJECT-REF
supabase functions deploy create-ngaroling
supabase functions deploy get-ngaroling
supabase functions deploy cleanup --no-verify-jwt
```

3. Set the secrets. `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided automatically.

```bash
supabase secrets set ALLOWED_ORIGIN=https://your-domain.vercel.app
supabase secrets set CRON_SECRET=$(openssl rand -hex 32)
```

4. Schedule cleanup. Uncomment the `pg_cron` block at the end of the migration and fill in the URL and secret. In production, keep the secret in Supabase Vault instead of the SQL file.

### 2. Frontend

```bash
cp .env.example .env.local     # fill in the URL and the anon key
npm install
npm run dev
```

Optional: set `VITE_FB_APP_ID` to enable the Facebook Messenger send dialog on desktop.

### 3. Vercel

Import the repository and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. The same two variables are used by `api/og.js` at runtime.

## Local development

Run the whole backend on your machine with the Supabase CLI. Requires Docker, Node 20+, and the [Supabase CLI](https://supabase.com/docs/guides/cli).

```bash
# 1. Start the local stack (Postgres, Storage, Auth, and the functions runtime).
#    This applies every file in supabase/migrations and creates the storage buckets.
supabase start

# 2. Check the anon key. It should match VITE_SUPABASE_ANON_KEY in .env.local.
supabase status

# 3. Serve the Edge Functions. Keep this running in its own terminal.
supabase functions serve --no-verify-jwt

# 4. In another terminal, start the frontend.
npm install
npm run dev              # http://localhost:5173
```

Local URLs: API at `http://127.0.0.1:54321`, Studio at `http://127.0.0.1:54323`.

**Reset the database** (wipes all pages and uploads):

```bash
supabase db reset
```

**Rate limits in local dev:** without a forwarded IP, every request shares one hashed key, so you get 10 page creations per hour. To keep testing, clear the counters in Studio's SQL editor: `delete from public.rate_limits;`

**Env files:**

- `.env.local` (frontend) points Vite at the local API. It takes precedence over `.env`, which still holds the production values.
- `supabase/functions/.env` (functions) sets `PUBLIC_SUPABASE_URL`, so stored video and QR URLs are reachable from the browser. It is gitignored.

**Config:** `supabase/config.toml` raises the local storage upload limit to 150 MB and turns off the gateway JWT check for the public functions. The functions enforce their own checks.

## Link previews

`vercel.json` sends requests from known crawlers (Facebook, Messenger, Twitter, WhatsApp, and others) for `/n/:slug` to `api/og.js`. That handler returns Open Graph tags with the title "May Virtual Ngaroling Para sa Iyo!" and a description that includes the creator's name. Regular browsers receive the single-page app as usual.

**Before launch:** add `public/og-image.png` at 1200×630 pixels with a Christmas theme. The preview references this file, and the repository does not include one.

## Notes

- Video limit is 150 MB and QR limit is 5 MB. Change `MAX_BYTES` in `_shared/media.js`, `LIMITS` in `src/config.js`, and the bucket `file_size_limit` together.
- The Privacy and Terms pages contain a general draft written for this project. Have legal counsel review them before launch.
- Pages cannot be edited or deleted by their creators after publishing. Adding a management link would need a token-based design, as in v1.
- Facebook sharing uses the public sharer URL. Messenger on desktop needs `VITE_FB_APP_ID`.
