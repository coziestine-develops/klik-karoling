-- Owner password, step 5. Run after 004.
-- Lets the creator open the dashboard from any device with slug + password.
-- Stored as a salted PBKDF2 hash. Existing pages keep working with their manage token.

alter table public.ngarolings
  add column if not exists password_hash text,
  add column if not exists password_salt text;
