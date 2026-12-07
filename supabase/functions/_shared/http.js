// Browser origins allowed to call the functions, comma-separated.
// Example: ALLOWED_ORIGINS=https://your-app.vercel.app,http://localhost:5173
const ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const BASE_HEADERS = {
  'Access-Control-Allow-Headers': 'apikey, authorization, x-client-info, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Max-Age': '86400',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  Vary: 'Origin',
};

/** Echoes the request origin only when it is on the allow list. Other origins get no CORS header. */
export function corsHeaders(req) {
  const headers = { ...BASE_HEADERS };
  const origin = req?.headers.get('origin') ?? '';
  if (origin && ORIGINS.includes(origin)) headers['Access-Control-Allow-Origin'] = origin;
  return headers;
}

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function json(body, status = 200, req = null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req), 'Content-Type': 'application/json' },
  });
}

/** Returns a safe message. Logs only the error class and function name, never bodies, IPs, or paths. */
export function handleError(err, fn, req = null) {
  if (err instanceof HttpError) return json({ error: err.message }, err.status, req);
  console.error(`[${fn}] unexpected failure: ${err?.name ?? 'unknown'}`);
  return json({ error: 'May naganap na problema sa aming panig. Subukan muli.' }, 500, req);
}

export function preflight(req) {
  return req.method === 'OPTIONS' ? new Response(null, { status: 204, headers: corsHeaders(req) }) : null;
}
