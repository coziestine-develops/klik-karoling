// LOCAL_DEV=true is set only in supabase/functions/.env (gitignored, never deployed).
// It opens CORS to any origin, so the app works from localhost, 127.0.0.1 or another port.
export const LOCAL_DEV = Deno.env.get('LOCAL_DEV') === 'true';

export const corsHeaders = {
  'Access-Control-Allow-Origin': LOCAL_DEV ? '*' : (Deno.env.get('ALLOWED_ORIGIN') ?? '*'),
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

/** Returns a safe message. Logs only the error class and function name, never bodies, IPs, or paths. */
export function handleError(err, fn) {
  if (err instanceof HttpError) return json({ error: err.message }, err.status);
  console.error(`[${fn}] unexpected failure: ${err?.name ?? 'unknown'}`);
  return json({ error: 'May naganap na problema sa aming panig. Subukan muli.' }, 500);
}

export function preflight(req) {
  return req.method === 'OPTIONS' ? new Response(null, { headers: corsHeaders }) : null;
}
