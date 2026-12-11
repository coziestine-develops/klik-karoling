import { admin } from '../_shared/admin.js';
import { HttpError, handleError, json, preflight } from '../_shared/http.js';
import { removeMedia } from '../_shared/media.js';
import { clientKey, enforceRateLimit, hashPassword, safeEqual, sha256Hex } from '../_shared/security.js';

const DEFAULT_GREETING =
  'Maligayang Pasko! Maraming salamat sa panonood ng aming virtual karoling. Anumang pamasko ay lubos naming pasasalamatan!';
const SLUG_PATTERN = /^[a-z0-9]{12}$/;
const TOKEN_PATTERN = /^[a-f0-9]{64}$/;
const NOT_FOUND = 'Hindi namin mahanap ang ngaroling na ito. Suriin ang inyong link o password.';
const COLUMNS =
  'slug, creator_name, greeting, is_active, is_listed, published_at, expires_at, created_at, view_count, video_path, gcash_qr_path, manage_token_hash, password_hash, password_salt';

const clean = (value, max) =>
  typeof value === 'string' ? value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, max) : '';

const isExpired = (row) => Boolean(row.expires_at) && new Date(row.expires_at) <= new Date();

function toDto(row) {
  return {
    slug: row.slug,
    creatorName: row.creator_name,
    greeting: row.greeting,
    isActive: row.is_active,
    isListed: Boolean(row.is_listed),
    published: Boolean(row.published_at),
    expired: isExpired(row),
    viewCount: row.view_count,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
  };
}

/**
 * Creator-only actions. The owner proves identity with either:
 *  - "token":    the manage token returned at creation (kept on the creator's device), or
 *  - "password": the owner password set at creation, which works from any device.
 *  action "get":    returns the page details.
 * action "update": changes creatorName, greeting, isActive, and/or isListed.
 *  action "delete": permanently removes the video, QR code, and row.
 */
Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;
  if (req.method !== 'POST') return json({ error: 'Hindi suportado ang paraang ito.' }, 405, req);

  try {
    await enforceRateLimit(`manage:${await clientKey(req)}`, 120, 60 * 60);
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') throw new HttpError(400, 'Hindi wastong kahilingan.');

    const slug = typeof body.slug === 'string' ? body.slug : '';
    const token = typeof body.token === 'string' ? body.token : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!SLUG_PATTERN.test(slug)) throw new HttpError(404, NOT_FOUND);

    const usesToken = TOKEN_PATTERN.test(token);
    if (!usesToken && (!password || password.length > 72)) throw new HttpError(404, NOT_FOUND);

    // Password guesses get a much tighter limit than ordinary dashboard calls.
    if (!usesToken) await enforceRateLimit(`pw:${await clientKey(req)}:${slug}`, 10, 15 * 60);

    const { data: row, error } = await admin
      .from('ngarolings')
      .select(COLUMNS)
      .eq('slug', slug)
      .maybeSingle();
    if (error) throw error;

    const authorized = await isAuthorized(row, { usesToken, token, password });
    if (!authorized) throw new HttpError(404, NOT_FOUND);

    if (body.action === 'get') return json(toDto(row), 200, req);
    if (body.action === 'update') return json(await update(slug, row, body), 200, req);
    if (body.action === 'delete') return json(await remove(slug, row), 200, req);
    throw new HttpError(400, 'Hindi kilalang aksyon.');
  } catch (err) {
    return handleError(err, 'manage-ngaroling', req);
  }
});

/** Constant-time comparison on hashes. A row missing the matching secret never authorizes. */
async function isAuthorized(row, { usesToken, token, password }) {
  if (!row) return false;
  if (usesToken) {
    if (!row.manage_token_hash) return false;
    return safeEqual(row.manage_token_hash, await sha256Hex(token));
  }
  if (!row.password_hash || !row.password_salt) return false;
  return safeEqual(row.password_hash, await hashPassword(password, row.password_salt));
}

async function update(slug, row, body) {
  const patch = {};

  if (body.creatorName !== undefined) {
    const name = clean(body.creatorName, 80);
    if (!name) throw new HttpError(400, 'Pakilagay ang pangalan ng creator o grupo.');
    patch.creator_name = name;
  }

  if (body.greeting !== undefined) {
    patch.greeting = clean(body.greeting, 300) || DEFAULT_GREETING;
  }

  if (body.isActive !== undefined) {
    if (typeof body.isActive !== 'boolean') throw new HttpError(400, 'Hindi wastong kahilingan.');
    // Reactivation must not bypass upload verification or expiry.
    if (body.isActive && !row.published_at) {
      throw new HttpError(409, 'Hindi pa tapos ang pag-upload ng ngaroling na ito.');
    }
    if (body.isActive && isExpired(row)) {
      throw new HttpError(409, 'Nag-expire na ang ngaroling na ito.');
    }
    patch.is_active = body.isActive;
  }

  if (body.isListed !== undefined) {
    if (typeof body.isListed !== 'boolean') throw new HttpError(400, 'Hindi wastong kahilingan.');
    patch.is_listed = body.isListed;
  }

  if (Object.keys(patch).length === 0) throw new HttpError(400, 'Walang binago.');

  const { data, error } = await admin
    .from('ngarolings')
    .update(patch)
    .eq('slug', slug)
    .select(COLUMNS)
    .single();
  if (error) throw new HttpError(500, 'Hindi namin ma-save ang mga pagbabago. Subukan muli.');
  return toDto(data);
}

/**
 * Permanently deletes a page: the video and QR files first, then the row.
 * The row is hidden before it is removed, so a failed step never leaves a live page with missing media.
 * If storage fails, nothing is hidden or removed and the owner can try again.
 */
async function remove(slug, row) {
  const filesRemoved = await removeMedia(row.video_path, row.gcash_qr_path);
  if (!filesRemoved) throw new HttpError(500, 'Hindi namin ma-delete ang mga file. Subukan muli.');

  const { error: hideError } = await admin
    .from('ngarolings')
    .update({ is_active: false, media_deleted: true })
    .eq('slug', slug);
  if (hideError) throw new HttpError(500, 'Hindi namin ma-delete ang page. Subukan muli.');

  const { error } = await admin.from('ngarolings').delete().eq('slug', slug);
  if (error) throw new HttpError(500, 'Hindi namin ma-delete ang page. Subukan muli.');
  return { ok: true };
}
