import { admin } from '../_shared/admin.js';
import { HttpError, handleError, json, preflight } from '../_shared/http.js';
import { clientKey, enforceRateLimit } from '../_shared/security.js';

/** Public read. Returns only active, unexpired pages, and never storage paths. */
Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;
  if (req.method !== 'GET') return json({ error: 'Hindi suportado ang paraang ito.' }, 405, req);

  try {
    await enforceRateLimit(`get:${await clientKey(req)}`, 120, 60);

    const slug = new URL(req.url).searchParams.get('slug') ?? '';
    const notFound = 'Hindi namin mahanap ang ngaroling na ito.';
    if (!/^[a-z0-9]{12}$/.test(slug)) throw new HttpError(404, notFound);

    const { data, error } = await admin
      .from('ngarolings')
      .select('slug, creator_name, greeting, video_url, gcash_qr_url, created_at, view_count')
      .eq('slug', slug)
      .eq('is_active', true)
      .gt('expires_at', new Date().toISOString())
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new HttpError(404, notFound);

    return json({
      slug: data.slug,
      creatorName: data.creator_name,
      greeting: data.greeting,
      videoUrl: data.video_url,
      qrUrl: data.gcash_qr_url,
      createdAt: data.created_at,
      viewCount: data.view_count,
    }, 200, req);
  } catch (err) {
    return handleError(err, 'get-ngaroling', req);
  }
});
