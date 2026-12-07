# Virtual Karoling

A Christmas platform for sharing a Filipino caroling video with a public link and QR code. Viewers watch the video, then can voluntarily send a gift through GCash. The app only displays the creator's GCash QR code. It never processes or verifies payments.

**Stack:** React + Vite, Tailwind CSS, styled-components, React Router, Font Awesome (CDN), qrcode · **Supabase** (Postgres with RLS, Storage, Edge Functions, pg_cron, Vault) · **Vercel** (frontend and the link-preview function).

No Docker is needed at any step.

## Security model

- **No accounts.** Creation is anonymous, so it is protected by input validation, rate limits, and single-use upload links.
- **Row Level Security on every table, with no policies.** `ngarolings` and `rate_limits` have RLS enabled and all privileges revoked from `anon` and `authenticated`. Only the Edge Functions (service role) read or write rows. The browser never talks to tables directly.
- **Only the server writes storage.** Buckets have no anonymous insert, update, delete, or list policies. Uploads go through single-use signed URLs issued by the server.
- **Unguessable paths.** Each file lives at `slug/kind-<16 hex>.ext`. Slugs are 12 characters from a 32-character alphabet (about 60 bits). Storage paths are never returned to the browser.
- **Manage tokens are hashed.** The creator's dashboard token is 256 bits, shown once, and stored only as a SHA-256 hash, compared in constant time.
- **Pages activate only after verification.** A page starts inactive. Finalize checks each file's first bytes against its type signature (MP4, MOV, WebM, PNG, JPEG) and size, then activates it. Failed files are deleted.
- **Pausing never deletes media.** Only uploads that were never published, and pages past their 180-day expiry, are cleaned up.
- **Rate limits.** A Postgres fixed-window limiter, keyed by a hashed client IP taken from the last `X-Forwarded-For` entry (the one the proxy appends). Limits: 10 creations per hour, 30 finalizes per hour, 300 views per hour, 120 reads per minute, 120 dashboard calls per hour.
- **CORS allow list.** Only origins listed in `ALLOWED_ORIGINS` can call the functions from a browser.
- **Owner password.** Each page gets a password at creation (salted PBKDF2-SHA256 hash, stored only as a hash). With the page's slug and password, the creator can open the dashboard from any device. Password guesses are limited to 10 per 15 minutes per client and page.
- **Creator dashboard tokens stay on the creator's device.** After creation, the manage token is saved in this browser's `localStorage` so the creator can reopen the dashboard from "Mga Pahina Ko". The token only allows renaming, pausing, and resuming the page. Anyone with access to that browser profile can use it, so creators on shared computers should use "Alisin sa Device" when finished.

## Project layout

```
api/og.js                       Link-preview HTML for social crawlers
api/v1/ngarolings/[slug].js     Public read API (see "Public API" below)
public/                         Favicon and og-image.png
src/
  pages/        Landing, Create, Success (/success/:slug), Ngaroling (/n/:slug),
                Manage (/manage/:slug), MyPages (/my), Privacy, Terms, NotFound
  components/   Layout, Navbar, Footer, Button, Toast, FileDropzone, QRPanel, ShareBar, GiftPopup, ...
  hooks/        useCreateNgaroling, useNgaroling, useObjectUrl
  lib/          api (Edge Function client, signed uploads), validation (MIME rules), creatorPages (device storage), qr, share, format
supabase/
  config.toml                   Function settings (verify_jwt off, see below)
  migrations/
    001_ngarolings.sql          Tables, buckets, rate limiter
    002_manage_and_views.sql    Dashboard columns, view counter
    003_cleanup_and_privileges.sql  Cleanup state, revoked privileges
    004_schedule_cleanup.sql    Hourly cleanup via pg_cron and Vault
  functions/
    create-ngaroling/           init and finalize
    get-ngaroling/              public read
    record-view/                play counter
    manage-ngaroling/           creator dashboard (get, update)
    cleanup/                    scheduled expiry (secret-protected)
    _shared/                    service-role client, HTTP and CORS, security, media
```

## Deploy

### 1. Create the Supabase project

Create a project at supabase.com. Note the **project ref** (the part of the URL before `.supabase.co`) and the **publishable key** under Project Settings → API Keys.

### 2. Run the migrations

Open **SQL Editor** in the Supabase dashboard and run the five files in order, one at a time:

1. `supabase/migrations/001_ngarolings.sql`
2. `supabase/migrations/002_manage_and_views.sql`
3. `supabase/migrations/003_cleanup_and_privileges.sql`
4. `supabase/migrations/005_owner_password.sql` (owner dashboard password)
5. `supabase/migrations/004_schedule_cleanup.sql` (after step 5 below)

Migration 004 needs the Vault secrets from step 5, so run it last.

### 3. Deploy the Edge Functions

Install the Supabase CLI (`npm install -g supabase`, or see the Supabase docs). Then from the project root:

```bash
supabase login
supabase link --project-ref opaiybjdfaqxkhjexvyd

supabase functions deploy create-ngaroling --no-verify-jwt --use-api
supabase functions deploy get-ngaroling    --no-verify-jwt --use-api
supabase functions deploy record-view      --no-verify-jwt --use-api
supabase functions deploy manage-ngaroling --no-verify-jwt --use-api
supabase functions deploy cleanup          --no-verify-jwt --use-api
```

`--use-api` bundles the functions on Supabase's side, so Docker is not needed. `--no-verify-jwt` is required because browsers call the functions with the publishable key, which is not a JWT. Each function enforces its own checks.

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided to functions automatically. Never copy the service-role key into the frontend or into `.env`.

### 4. Set the function secrets

Use your Vercel domain and, for local development, `http://localhost:5173`. Separate multiple origins with commas, with no spaces.

```bash
supabase secrets set ALLOWED_ORIGINS=https://YOUR-APP.vercel.app,http://localhost:5173
supabase secrets set CRON_SECRET=$(openssl rand -hex 32)
```

Save the `CRON_SECRET` value. You need the same value in step 5. (On Windows PowerShell, generate a random 64-character hex string another way and use it in both places.)

### 5. Create the Vault secrets and schedule cleanup

In the SQL editor, run these once, with your real values. They are stored encrypted in Supabase Vault:

```sql
select vault.create_secret('https://opaiybjdfaqxkhjexvyd.supabase.co/functions/v1/cleanup', 'cleanup_url');
select vault.create_secret('THE_SAME_CRON_SECRET_VALUE', 'cron_secret');
```

Then run `004_schedule_cleanup.sql`. It checks that both secrets exist and schedules the job to run every hour. Check it with `select * from cron.job;`.

### 6. Verify the database security

Run this in the SQL editor. Every row should show RLS enabled and no policies on the two tables:

```sql
select relname, relrowsecurity as rls_enabled
from pg_class where relname in ('ngarolings', 'rate_limits');

select tablename, policyname from pg_policies where schemaname = 'public';   -- expect no rows

select table_name, grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public' and grantee in ('anon', 'authenticated');     -- expect no rows
```

Test it from outside too. With the publishable key, a direct REST read should return an empty array or a permission error, never rows:

```bash
curl "https://opaiybjdfaqxkhjexvyd.supabase.co/rest/v1/ngarolings?select=*" \
  -H "apikey: sb_publishable_9OFHc6SoRZzJVIbyrrZwBw_1oAsNvxG"
```

### 7. Frontend on Vercel

1. Import the repository in Vercel. It detects Vite automatically.
2. Add two environment variables for Production and Preview:
   - `VITE_SUPABASE_URL` = `https://opaiybjdfaqxkhjexvyd.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = your publishable key
3. Deploy. `api/og.js` reads the same two variables at runtime.
4. Add the Vercel URL to `ALLOWED_ORIGINS` (step 4) and redeploy the functions if you change it.

Preview deployments need their own origin in `ALLOWED_ORIGINS`, or the functions will refuse their browser requests.

**Before launch:** the Privacy and Terms pages are a draft. Have legal counsel review them.

## Local development (no Docker)

The frontend runs against your hosted Supabase project:

```bash
cp .env.example .env          # fill in the URL and publishable key
npm install
npm run dev                   # http://localhost:5173
```

Add `http://localhost:5173` to `ALLOWED_ORIGINS` (step 4). Local development uses the same production backend, so every test page is a real page. Delete test pages from the table in the Supabase dashboard when you are done.

## Public API

A read-only JSON API for each caroling page. It is served by Vercel and is open to any origin.

```
GET https://YOUR-APP.vercel.app/api/v1/ngarolings/{slug}
```

Example response (200):

```json
{
  "slug": "abcdefghjkmn",
  "pageUrl": "https://YOUR-APP.vercel.app/n/abcdefghjkmn",
  "creatorName": "Pamilya Reyes",
  "greeting": "Maligayang Pasko!",
  "videoUrl": "https://YOUR-PROJECT-REF.supabase.co/storage/v1/object/public/ngaroling-videos/...",
  "qrUrl": "https://YOUR-PROJECT-REF.supabase.co/storage/v1/object/public/ngaroling-qr/...",
  "createdAt": "2026-12-01T00:00:00+00:00",
  "viewCount": 7
}
```

- `404` when the page does not exist, is paused, or has expired.
- `502` when the backend is unavailable. `503` when the server is missing its configuration.
- Responses are cached at the edge for 60 seconds. Dashboard tokens and storage paths are never returned.

The API uses the same two Vercel variables as the rest of the app, so there is nothing extra to configure. To use it locally, run `npx vercel dev` (plain `npm run dev` does not serve `/api` routes).

## Link previews

`vercel.json` routes requests from known crawlers (Facebook, Messenger, Twitter, WhatsApp, and others) for `/n/:slug` to `api/og.js`. It returns Open Graph tags, including the creator's name. Browsers receive the single-page app as usual. The preview image is `public/og-image.png` (1200×630).

## Limits and notes

- Video limit is 150 MB and QR limit is 5 MB. Change `MAX_BYTES` in `_shared/media.js`, `LIMITS` in `src/config.js`, and the bucket `file_size_limit` in migration 001 together.
- Supabase's free plan caps uploads at 50 MB per file. A 150 MB video requires a paid plan.
- Pages cannot be deleted by their creators from the dashboard. The dashboard can rename, change the greeting, and pause or resume a page.
- Dashboard tokens are saved per device. Opening a dashboard on a different device needs the full dashboard link from the success page.
- Facebook sharing uses the public sharer URL. Messenger on desktop needs `VITE_FB_APP_ID`.

## Video and snow

- **HEVC videos.** iPhones record HEVC (H.265) `.mov` files by default. Many desktop browsers play the sound but show a black box for these. The creator sees a warning on the Create page when their browser cannot show the picture. The watch page shows a clear message with an "Buksan ang Video" link and the gift button, instead of a black box.
- **Snow.** A full-screen layer fixed to the viewport. The number of flakes depends on screen width (36 on phones, 64 on larger screens). Each flake has a faint outline so it shows on cream and green sections. Users with "reduce motion" enabled see the snow in place without the falling animation.

## Testing

```bash
npm test
```

This runs three suites. The backend suite needs Deno (`npm i -g deno`); the other two need only Node.

- `test:functions`: the Edge Functions, with an in-memory Supabase stand-in and a real local HTTP server for Storage. It covers CORS, validation, the creation flow, file-signature checks, public reads, view counts, the dashboard, rate limits, and cleanup, including a regression test for the paused-page data loss.
- `test:api`: the public read API, with the upstream mocked.
- `test:frontend`: the bundled app mounted in jsdom. It covers file-type rules, device page storage, every route, My Pages, the dashboard token fallback, and the full upload sequence.

The SQL migrations were also applied to PostgreSQL 16 and checked: anonymous access is denied on both tables and both functions, and the service role works. Migration 004 (pg_cron and Vault) needs Supabase itself and was not tested here.

The Edge Functions are tested with Deno against an in-memory stand-in for the Supabase client, with a real local HTTP server standing in for Storage. The suite covers CORS, validation, the full creation flow, file-signature checks, public reads, view counts, the dashboard, rate limits, and the cleanup job, including a regression test for the paused-page data loss. Install Deno (`npm i -g deno` or `curl -fsSL https://deno.land/install.sh | sh`), then run `npm run test:functions`. Run the frontend build with `npm run build`.

### Browser tests (optional)

These check real video playback and the snow layer in Chromium. They need Python Playwright (`pip install playwright && python -m playwright install chromium`), the built app running (`npm run build && npx vite preview --port 4173`), and a media server that supports HTTP Range requests for the test files. Put `good.mp4` (H.264), `hevc.mov` (HEVC), and `qr.png` in one folder and serve it, for example with `python3 -m http.server` plus a range-capable server.

```bash
BASE_URL=http://localhost:4173 MEDIA_URL=http://127.0.0.1:8765 python3 tests/browser/check.py ./media
python3 tests/browser/landing.py    # landing page video and layering
```

