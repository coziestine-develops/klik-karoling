import { admin } from '../_shared/admin.js';
import { HttpError, handleError, json, preflight } from '../_shared/http.js';
import { clientKey, enforceRateLimit, hashPassword, randomHex, randomSlug, sha256Hex } from '../_shared/security.js';
import {
  BUCKETS, objectPath, publicUrl, signedUploadFor, validateMeta, verifyUpload,
} from '../_shared/media.js';

const DEFAULT_GREETING =
  'Maligayang Pasko! Maraming salamat sa panonood ng aming virtual karoling. Anumang pamasko ay lubos naming pasasalamatan!';
const SLUG_PATTERN = /^[a-z0-9]{12}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

const clean = (value, max) =>
  typeof value === 'string' ? value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, max) : '';

/**
 * action "init":     validates details, reserves an inactive page, returns signed upload targets.
 * action "finalize": verifies both uploaded files, then activates the page.
 * Only "init" counts toward the creation limit, so one creation costs one hit.
 */
Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;
  if (req.method !== 'POST') return json({ error: 'Hindi suportado ang paraang ito.' }, 405, req);

  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') throw new HttpError(400, 'Hindi wastong kahilingan.');

    if (body.action === 'init') {
      await enforceRateLimit(`create:${await clientKey(req)}`, 10, 60 * 60);
      return json(await init(body), 200, req);
    }
    if (body.action === 'finalize') {
      await enforceRateLimit(`finalize:${await clientKey(req)}`, 30, 60 * 60);
      return json(await finalize(body), 200, req);
    }
    throw new HttpError(400, 'Hindi kilalang aksyon.');
  } catch (err) {
    return handleError(err, 'create-ngaroling', req);
  }
});

async function init(body) {
  const creatorName = clean(body.creatorName, 80);
  if (!creatorName) throw new HttpError(400, 'Pakilagay ang pangalan ng creator.');
  const greeting = clean(body.greeting, 300) || DEFAULT_GREETING;
  const password = typeof body.password === 'string' ? body.password : '';
  if (password.length < 6 || password.length > 72) {
    throw new HttpError(400, 'Ang password ay dapat 6 hanggang 72 characters.');
  }
  const passwordSalt = randomHex(16);
  const passwordHash = await hashPassword(password, passwordSalt);
  const videoExt = validateMeta('video', body.video);
  const qrExt = validateMeta('qr', body.qr);

  // Returned once to the creator. Only its hash is stored.
  const manageToken = randomHex(32);
  const manageTokenHash = await sha256Hex(manageToken);

  // Slug collisions are extremely rare. Retry a few times if one happens.
  let slug = null;
  let videoPath = null;
  let qrPath = null;
  for (let attempt = 0; attempt < 5 && !slug; attempt++) {
    const candidate = randomSlug(12);
    const vPath = objectPath(candidate, 'video', videoExt);
    const qPath = objectPath(candidate, 'qr', qrExt);
    const { error } = await admin.from('ngarolings').insert({
      slug: candidate,
      creator_name: creatorName,
      greeting,
      video_url: publicUrl(BUCKETS.video, vPath),
      gcash_qr_url: publicUrl(BUCKETS.qr, qPath),
      video_path: vPath,
      gcash_qr_path: qPath,
      manage_token_hash: manageTokenHash,
      password_hash: passwordHash,
      password_salt: passwordSalt,
      is_active: false,
      expires_at: new Date(Date.now() + 180 * DAY_MS).toISOString(),
    });
    if (!error) {
      slug = candidate;
      videoPath = vPath;
      qrPath = qPath;
    } else if (error.code !== '23505') {
      throw new HttpError(500, 'Hindi namin magawa ang inyong ngaroling. Subukan muli.');
    }
  }
  if (!slug) throw new HttpError(503, 'Hindi namin magawa ang inyong ngaroling ngayon. Subukan muli.');

  const video = await signedUploadFor(BUCKETS.video, videoPath);
  const qr = await signedUploadFor(BUCKETS.qr, qrPath);
  return { slug, manageToken, uploads: { video, qr } };
}

async function finalize(body) {
  const slug = typeof body.slug === 'string' ? body.slug : '';
  const notFound = 'Hindi namin mahanap ang pahinang ito. Subukan muli.';
  if (!SLUG_PATTERN.test(slug)) throw new HttpError(404, notFound);

  const { data, error } = await admin
    .from('ngarolings')
    .select('slug, video_path, gcash_qr_path')
    .eq('slug', slug)
    .eq('is_active', false)
    .is('published_at', null)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(404, notFound);

  await verifyUpload('video', data.video_path, slug);
  await verifyUpload('qr', data.gcash_qr_path, slug);

  const { error: updateError } = await admin
    .from('ngarolings')
    .update({ is_active: true, published_at: new Date().toISOString() })
    .eq('slug', slug);
  if (updateError) throw new HttpError(500, 'Hindi namin mai-publish ang inyong ngaroling. Subukan muli.');
  return { ok: true, slug };
}
