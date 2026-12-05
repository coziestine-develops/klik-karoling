import { admin } from '../_shared/admin.js';
import { HttpError, handleError, json, preflight } from '../_shared/http.js';
import { clientKey, enforceRateLimit, safeEqual, sha256Hex } from '../_shared/security.js';

const DEFAULT_GREETING =
  'Maligayang Pasko! Maraming salamat sa panonood ng aming virtual ngaroling. Anumang pamasko ay lubos naming pasasalamatan!';
const SLUG_PATTERN = /^[a-z0-9]{12}$/;
const TOKEN_PATTERN = /^[a-f0-9]{64}$/;
const NOT_FOUND = 'Hindi namin mahanap ang ngaroling na ito. Suriin ang inyong link.';
const COLUMNS = 'slug, creator_name, greeting, is_active, published_at, expires_at, created_at, view_count, manage_token_hash';

const clean = (value, max) =>
  typeof value === 'string' ? value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, max) : '';

const isExpired = (row) => Boolean(row.expires_at) && new Date(row.expires_at) <= new Date();

function toDto(row) {
  return {
    slug: row.slug,
    creatorName: row.creator_name,
    greeting: row.greeting,
    isActive: row.is_active,
    published: Boolean(row.published_at),
    expired: isExpired(row),
    viewCount: row.view_count,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
  };
}

/**
 * Creator-only actions. The manage token is returned once at creation and only its hash is stored.
 *  action "get":    returns the page details.
 *  action "update": changes creatorName, greeting, and/or isActive (pause or resume the link).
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
    if (!SLUG_PATTERN.test(slug) || !TOKEN_PATTERN.test(token)) throw new HttpError(404, NOT_FOUND);

    const { data: row, error } = await admin
      .from('ngarolings')
      .select(COLUMNS)
      .eq('slug', slug)
      .maybeSingle();
    if (error) throw error;

    // Hash comparison in constant time. A row without a token hash never matches.
    const tokenHash = await sha256Hex(token);
    if (!row || !row.manage_token_hash || !safeEqual(row.manage_token_hash, tokenHash)) {
      throw new HttpError(404, NOT_FOUND);
    }

    if (body.action === 'get') return json(toDto(row), 200, req);
    if (body.action === 'update') return json(await update(slug, row, body), 200, req);
    throw new HttpError(400, 'Hindi kilalang aksyon.');
  } catch (err) {
    return handleError(err, 'manage-ngaroling', req);
  }
});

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
