import { admin } from '../_shared/admin.js';
import { handleError, json, preflight } from '../_shared/http.js';
import { removeMedia } from '../_shared/media.js';
import { safeEqual } from '../_shared/security.js';

/**
 * Scheduled hourly by pg_cron (see migration 004). It:
 *  - removes media for uploads that were never published after 24 hours,
 *  - removes media for published pages past expires_at, whether active or paused,
 *  - sets expires_at to now on those rows, so the row is deleted a week later,
 *  - deletes rows whose media is already gone and that expired over a week ago,
 *  - purges old rate-limit counters.
 *
 * A paused page is not expired, so pausing never deletes its files. Requires CRON_SECRET.
 */
Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;
  if (req.method !== 'POST') return json({ error: 'Hindi suportado ang paraang ito.' }, 405);

  try {
    const expected = Deno.env.get('CRON_SECRET') ?? '';
    if (!expected || !safeEqual(req.headers.get('x-cron-secret') ?? '', expected)) {
      return json({ error: 'Ipinagbabawal.' }, 403);
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();

    const { data: abandoned, error: abandonedError } = await admin
      .from('ngarolings')
      .select('id, video_path, gcash_qr_path')
      .is('published_at', null)
      .eq('media_deleted', false)
      .lt('created_at', dayAgo)
      .limit(500);
    if (abandonedError) throw abandonedError;

    const { data: expired, error: expiredError } = await admin
      .from('ngarolings')
      .select('id, video_path, gcash_qr_path')
      .not('published_at', 'is', null)
      .eq('media_deleted', false)
      .lt('expires_at', nowIso)
      .limit(500);
    if (expiredError) throw expiredError;

    let removed = 0;
    for (const row of [...(abandoned ?? []), ...(expired ?? [])]) {
      // If storage fails, leave the row alone so the next run retries it.
      const ok = await removeMedia(row.video_path, row.gcash_qr_path);
      if (!ok) continue;
      const { error } = await admin
        .from('ngarolings')
        .update({ is_active: false, media_deleted: true, expires_at: nowIso })
        .eq('id', row.id);
      if (!error) removed++;
    }

    await admin.from('ngarolings').delete().eq('media_deleted', true).lt('expires_at', weekAgo);
    await admin.from('rate_limits').delete().lt('window_start', dayAgo);

    return json({ ok: true, removed });
  } catch (err) {
    return handleError(err, 'cleanup');
  }
});
