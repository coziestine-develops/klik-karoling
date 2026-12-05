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

/** Compares two secrets without stopping at the first mismatch. */
export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * Hashed client identifier for rate limiting. Raw IPs are never stored.
 * X-Forwarded-For is set by the client and then appended to by the proxy, so the
 * last entry is the one to trust. The first entry can be forged to dodge the limit.
 */
export async function clientKey(req) {
  const xff = (req.headers.get('x-forwarded-for') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const ip = xff.at(-1) ?? req.headers.get('x-real-ip') ?? 'unknown';
  return sha256Hex(`ip:${ip}`);
}

/** Fixed-window limit backed by the hit_rate_limit function (service role only). Always enforced. */
export async function enforceRateLimit(key, limit, windowSeconds) {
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
