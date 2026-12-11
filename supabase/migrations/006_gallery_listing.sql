-- Public gallery opt-in.
alter table public.ngarolings
  add column if not exists is_listed boolean not null default false;

create index if not exists ngarolings_gallery_idx
  on public.ngarolings (is_listed, is_active, media_deleted, published_at, expires_at, created_at desc);
