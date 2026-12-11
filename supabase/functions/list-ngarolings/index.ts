// Editor-only declaration: tells TypeScript about Deno's global. It emits no code, so the runtime is unchanged.
// If you install the Deno extension for VS Code, delete this line to avoid a duplicate declaration.
declare const Deno: {
  serve(handler: (req: Request) => Response | Promise<Response>): unknown;
};

import { admin } from '../_shared/admin.js';
import { HttpError, handleError, json, preflight } from '../_shared/http.js';
import { clientKey, enforceRateLimit, safeEqual, sha256Hex } from '../_shared/security.js';

const KEY_PATTERN = /^[a-f0-9]{64}$/;
const SLUG_PATTERN = /^[a-z0-9]{12}$/;
const MAX_CLAIMS = 50;
const MAX_ITEMS = 200;

// Database rows come back untyped from the Supabase client, so they are typed as loose records here.
type Row = Record<string, any>;

const isExpired = (row: Row): boolean =>
  Boolean(row.expires_at) && new Date(row.expires_at) <= new Date();

function toDto(row: Row) {
  return {
    slug: row.slug,
    creatorName: row.creator_name,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    viewCount: row.view_count,
    published: Boolean(row.published_at),
    isActive: row.is_active,
    isListed: Boolean(row.is_listed),
    expired: isExpired(row),
    videoUrl: row.video_url,
    qrUrl: row.gcash_qr_url,
  };
}

/**
 * Returns every karoling that belongs to this browser's owner key, newest first.
 * Body: { ownerKey: 64 hex chars, claims?: [{ slug, token }] }
 * A claim attaches a page created before this feature, but only when its manage token matches
 * and the page has no owner yet. Pages already owned by another key are never changed.
 */
Deno.serve(async (req: Request): Promise<Response> => {
  const pre = preflight(req);
  if (pre) return pre;
  if (req.method !== 'POST') return json({ error: 'Hindi suportado ang paraang ito.' }, 405, req);

  try {
    await enforceRateLimit(`list:${await clientKey(req)}`, 60, 60 * 60);

    const body: Record<string, any> | null = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') throw new HttpError(400, 'Hindi wastong kahilingan.');
    if (typeof body.ownerKey !== 'string' || !KEY_PATTERN.test(body.ownerKey)) {
      throw new HttpError(400, 'Hindi wastong kahilingan.');
    }
    const ownerHash: string = await sha256Hex(body.ownerKey);

    const claims: Array<{ slug?: unknown; token?: unknown }> = Array.isArray(body.claims)
      ? body.claims.slice(0, MAX_CLAIMS)
      : [];

    for (const claim of claims) {
      if (!claim || typeof claim.slug !== 'string' || typeof claim.token !== 'string') continue;
      if (!SLUG_PATTERN.test(claim.slug) || !KEY_PATTERN.test(claim.token)) continue;

      const { data: row } = await admin
        .from('ngarolings')
        .select('manage_token_hash, owner_key_hash')
        .eq('slug', claim.slug)
        .maybeSingle();
      if (!row || row.owner_key_hash) continue;
      if (!safeEqual(row.manage_token_hash ?? '', await sha256Hex(claim.token))) continue;

      await admin
        .from('ngarolings')
        .update({ owner_key_hash: ownerHash })
        .eq('slug', claim.slug)
        .is('owner_key_hash', null);
    }

    const { data, error } = await admin
      .from('ngarolings')
      .select(
        'slug, creator_name, created_at, expires_at, is_active, is_listed, published_at, view_count, video_url, gcash_qr_url',
      )
      .eq('owner_key_hash', ownerHash)
      .order('created_at', { ascending: false })
      .limit(MAX_ITEMS);
    if (error) throw error;

    const items = ((data ?? []) as Row[]).map(toDto);
    return json({ items }, 200, req);
  } catch (err) {
    return handleError(err, 'list-ngarolings', req);
  }
});