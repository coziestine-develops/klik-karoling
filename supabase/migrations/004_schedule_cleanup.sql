-- Hourly cleanup, step 4 of 4. Run after 003, and only after the two Vault secrets exist.
--
-- Create the secrets once, in the SQL editor (this file reads them, so they never appear here):
--   select vault.create_secret('https://YOUR-PROJECT-REF.supabase.co/functions/v1/cleanup', 'cleanup_url');
--   select vault.create_secret('YOUR_CRON_SECRET', 'cron_secret');
-- Use the same CRON_SECRET value in the function secrets:
--   supabase secrets set CRON_SECRET=YOUR_CRON_SECRET

do $$
begin
  if not exists (select 1 from vault.decrypted_secrets where name = 'cleanup_url')
     or not exists (select 1 from vault.decrypted_secrets where name = 'cron_secret') then
    raise exception 'Create the Vault secrets cleanup_url and cron_secret before running this migration.';
  end if;
end $$;

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

-- Scheduling with an existing name replaces that job, so this file can be re-run safely.
select cron.schedule(
  'ngaroling-cleanup',
  '0 * * * *',
  $job$
  select net.http_post(
    url     := (select decrypted_secret from vault.decrypted_secrets where name = 'cleanup_url'),
    headers := jsonb_build_object(
      'content-type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    ),
    body    := '{}'::jsonb
  );
  $job$
);
