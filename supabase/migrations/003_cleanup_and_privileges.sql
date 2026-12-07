-- Cleanup state and explicit privileges, step 3 of 4. Run after 002.

-- Records whether the storage files were removed, so the cleanup job never handles a page twice.
alter table public.ngarolings
  add column if not exists media_deleted boolean not null default false;

-- Pages start inactive. Only the finalize step makes them public.
alter table public.ngarolings alter column is_active set default false;

create index if not exists ngarolings_cleanup_idx
  on public.ngarolings (media_deleted, published_at, expires_at);

-- RLS is on with no policies, which already denies anon and authenticated.
-- Revoking the table privileges as well means a policy added by mistake later
-- still cannot expose data. Only the service role (used by Edge Functions) has access.
revoke all on public.ngarolings from anon, authenticated;
revoke all on public.rate_limits from anon, authenticated;

-- Storage: buckets are public for playback, but storage.objects has no SELECT policy for
-- anon or authenticated, so files cannot be listed. Do not add a SELECT policy on storage.objects.

-- The service role (Edge Functions only) gets explicit access, so the schema does not depend
-- on Supabase's default privileges being in place.
grant select, insert, update, delete on public.ngarolings to service_role;
grant select, insert, update, delete on public.rate_limits to service_role;
grant execute on function public.hit_rate_limit(text, int, int) to service_role;
grant execute on function public.increment_view(text) to service_role;
