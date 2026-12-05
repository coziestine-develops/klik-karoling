import { admin } from '../_shared/admin.js';
import { HttpError, handleError, json, preflight } from '../_shared/http.js';
import { clientKey, enforceRateLimit } from '../_shared/security.js';

const NOT_FOUND = 'Hindi namin mahanap ang ngaroling na ito.';

/**
 * Counts one play from the start of a page's video.
 * The limit is per client, and a whole family on one home network shares one address,
 * so it is set well above one household's worth of viewers.
 */
Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;
  if (req.method !== 'POST') return json({ error: 'Hindi suportado ang paraang ito.' }, 405, req);

  try {
    await enforceRateLimit(`view:${await clientKey(req)}`, 300, 60 * 60);
    const body = await req.json().catch(() => null);
    const slug = typeof body?.slug === 'string' ? body.slug : '';
    if (!/^[a-z0-9]{12}$/.test(slug)) throw new HttpError(404, NOT_FOUND);

    const { data, error } = await admin.rpc('increment_view', { p_slug: slug });
    if (error) throw error;
    if (data == null) throw new HttpError(404, NOT_FOUND);
    return json({ viewCount: data }, 200, req);
  } catch (err) {
    return handleError(err, 'record-view', req);
  }
});
