import { createClient } from 'npm:@supabase/supabase-js@2';

/**
 * Service-role client, used only inside Edge Functions. Supabase injects these
 * variables automatically, so the key never appears in code or the frontend.
 */
export const admin = createClient(
  Deno.env.get('SUPABASE_URL'),
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
  { auth: { persistSession: false, autoRefreshToken: false } },
);
