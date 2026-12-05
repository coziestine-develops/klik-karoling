import { admin } from '../_shared/admin.js';
import { HttpError, handleError, json, preflight } from '../_shared/http.js';
import { removeMedia } from '../_shared/media.js';

/**
 * Scheduled job (see migration for pg_cron setup). It:
 *  - removes abandoned uploads (inactive for 24 hours or more),
 *  - expires active pages past expires_at,
 *  - deletes their media files,
 *  - purges inactive rows older than 7 days and old rate-limit rows.
 * Requires a shared secret, so only the scheduler can run it.
 */
Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;

  try {
    const expected = Deno.env.get('CRON_SECRET');
    if (!expected || req.headers.get('x-cron-secret') !== expected) throw new HttpError(403, 'Ipinagbabawal.');

    const now = new Date();
    const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();

    const { data: abandoned } = await admin
      .from('ngarolings').select('id, video_path, gcash_qr_path')
      .eq('is_active', false).lt('created_at', dayAgo).limit(500);

    const { data: expired } = await admin
      .from('ngarolings').select('id, video_path, gcash_qr_path')
      .eq('is_active', true).lt('expires_at', now.toISOString()).limit(500);

    const targets = [...(abandoned ?? []), ...(expired ?? [])];
    for (const row of targets) {
      await removeMedia(row.video_path, row.gcash_qr_path);
      await admin.from('ngarolings').update({ is_active: false }).eq('id', row.id);
    }

    await admin.from('ngarolings').delete().eq('is_active', false).lt('created_at', weekAgo);
    await admin.from('rate_limits').delete().lt('window_start', dayAgo);

    return json({ ok: true, processed: targets.length });
  } catch (err) {
    return handleError(err, 'cleanup');
  }
});
