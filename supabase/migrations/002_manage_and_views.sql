-- Creator dashboard and view counter. Run after 001_ngarolings.sql.

alter table public.ngarolings
  add column if not exists manage_token_hash text,
  add column if not exists view_count int not null default 0 check (view_count >= 0),
  add column if not exists published_at timestamptz;

-- Pages that were already active before this migration count as published.
update public.ngarolings
   set published_at = created_at
 where is_active = true and published_at is null;

create index if not exists ngarolings_manage_idx on public.ngarolings (slug, manage_token_hash);

-- Adds one view to an active page and returns the new total. Only the service role can call it.
create or replace function public.increment_view(p_slug text)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count int;
begin
  update public.ngarolings
     set view_count = view_count + 1
   where slug = p_slug and is_active = true
  returning view_count into v_count;
  return v_count;
end;
$$;

revoke all on function public.increment_view(text) from public, anon, authenticated;
