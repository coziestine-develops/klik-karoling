-- Virtual Ngaroling schema. Run in the Supabase SQL editor or with `supabase db push`.

create table if not exists public.ngarolings (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9]{12}$'),
  creator_name  text not null check (char_length(creator_name) between 1 and 80),
  greeting      text check (char_length(greeting) <= 300),
  video_url     text not null,
  gcash_qr_url  text not null,
  -- Storage object paths, used for cleanup. Never returned to the browser.
  video_path    text not null,
  gcash_qr_path text not null,
  created_at    timestamptz not null default now(),
  expires_at    timestamptz default (now() + interval '180 days'),
  -- Pages start inactive and become active only after both uploads are verified.
  is_active     boolean not null default true
);

create index if not exists ngarolings_active_idx on public.ngarolings (is_active, created_at);

-- RLS on and no policies: anon and authenticated roles cannot touch rows directly.
-- All reads and writes go through Edge Functions using the service role.
alter table public.ngarolings enable row level security;

-- Public buckets so videos stream from the CDN. Security comes from:
--  * unguessable object paths (slug plus random suffix),
--  * no anon INSERT/UPDATE/DELETE policies (only the service role writes),
--  * no anon SELECT policy on storage.objects, so the bucket cannot be listed.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('ngaroling-videos', 'ngaroling-videos', true, 157286400,
    array['video/mp4', 'video/quicktime', 'video/webm']),
  ('ngaroling-qr', 'ngaroling-qr', true, 5242880,
    array['image/png', 'image/jpeg'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Fixed-window rate limiter. Keys are hashed client identifiers, never raw IPs.
create table if not exists public.rate_limits (
  key          text primary key,
  window_start timestamptz not null,
  hits         int not null default 0
);
alter table public.rate_limits enable row level security;

create or replace function public.hit_rate_limit(p_key text, p_limit int, p_window_seconds int)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hits int;
begin
  insert into public.rate_limits as rl (key, window_start, hits)
  values (p_key, now(), 1)
  on conflict (key) do update set
    window_start = case when rl.window_start < now() - make_interval(secs => p_window_seconds)
                        then now() else rl.window_start end,
    hits         = case when rl.window_start < now() - make_interval(secs => p_window_seconds)
                        then 1 else rl.hits + 1 end
  returning hits into v_hits;
  return v_hits <= p_limit;
end;
$$;

revoke all on function public.hit_rate_limit(text, int, int) from public, anon, authenticated;

-- Hourly cleanup. Store the secret in Supabase Vault in production.
-- create extension if not exists pg_cron;
-- create extension if not exists pg_net;
-- select cron.schedule('ngaroling-cleanup', '0 * * * *', $$
--   select net.http_post(
--     url := 'https://YOUR-PROJECT-REF.supabase.co/functions/v1/cleanup',
--     headers := jsonb_build_object('x-cron-secret', 'YOUR_CRON_SECRET', 'content-type', 'application/json'),
--     body := '{}'::jsonb
--   );
-- $$);
