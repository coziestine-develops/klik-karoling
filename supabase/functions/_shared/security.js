import { admin } from './admin.js';
import { HttpError } from './http.js';

// 32 characters (24 letters, 8 digits). 32 divides 256 evenly, so there is no modulo bias.
const SLUG_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

export function randomSlug(length = 12) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  let out = '';
  for (const b of bytes) out += SLUG_ALPHABET[b % SLUG_ALPHABET.length];
  return out;
}

export function randomHex(bytes = 8) {
  return [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function sha256Hex(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Hashed client identifier for rate limiting. Raw IPs are never stored. */
export async function clientKey(req) {
  const ip = (req.headers.get('x-forwarded-for') ?? 'unknown').split(',')[0].trim();
  return sha256Hex(`ip:${ip}`);
}

export async function enforceRateLimit(key, limit, windowSeconds) {
  // Local testing shares one key for every request (no forwarded IP), so the limits
  // would block a tester after a few tries. Production always enforces them.
  if (Deno.env.get('LOCAL_DEV') === 'true') return;
  const { data, error } = await admin.rpc('hit_rate_limit', {
    p_key: key,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) throw new HttpError(503, 'Abala ang serbisyo ngayon. Subukan muli sa ilang sandali.');
  if (!data) {
    throw new HttpError(429, 'Masyado nang maraming kahilingan. Maghintay ng ilang minuto bago subukan muli.');
  }
}
