// Editor-only declaration: tells TypeScript about Deno's global. It emits no code, so the runtime is unchanged.
// If you install the Deno extension for VS Code, delete this line to avoid a duplicate declaration.
declare const Deno: {
  serve(handler: (req: Request) => Response | Promise<Response>): unknown;
};

import { admin } from '../_shared/admin.js';
import { HttpError, handleError, json, preflight } from '../_shared/http.js';
import { clientKey, enforceRateLimit } from '../_shared/security.js';

const PAGE_SIZE = 24;

// Database rows come back untyped from the Supabase client, so they are typed as loose records here.
type Row = Record<string, any>;

/**
 * Public gallery: listed, active, finished, unexpired pages, newest first.
 * Returns only what a viewer may see: name, greeting, video, and view count. Never QR codes or owner data.
 * Query: ?before=<ISO timestamp from a previous page's nextBefore> for the next page.
 */
Deno.serve(async (req: Request): Promise<Response> => {
  const pre = preflight(req);
  if (pre) return pre;
  if (req.method !== 'GET') return json({ error: 'Hindi suportado ang paraang ito.' }, 405, req);

  try {
    await enforceRateLimit(`gallery:${await clientKey(req)}`, 300, 60 * 60);

    const url = new URL(req.url);
    const before = url.searchParams.get('before');
    const now = new Date().toISOString();

    let query = admin
      .from('ngarolings')
      .select('slug, creator_name, greeting, created_at, view_count, video_url')
      .eq('is_listed', true)
      .eq('is_active', true)
      .eq('media_deleted', false)
      .not('published_at', 'is', null)
      .or(`expires_at.is.null,expires_at.gt.${now}`)
      .order('created_at', { ascending: false })
      .limit(PAGE_SIZE);

    if (before) {
      const date = new Date(before);
      if (Number.isNaN(date.getTime())) throw new HttpError(400, 'Hindi wastong kahilingan.');
      query = query.lt('created_at', date.toISOString());
    }

    const { data, error } = await query;
    if (error) throw error;

    const items = ((data ?? []) as Row[]).map((row) => ({
      slug: row.slug,
      creatorName: row.creator_name,
      greeting: row.greeting,
      createdAt: row.created_at,
      viewCount: row.view_count,
      videoUrl: row.video_url,
    }));
    const nextBefore = items.length === PAGE_SIZE ? items[items.length - 1].createdAt : null;

    return json({ items, nextBefore }, 200, req);
  } catch (err) {
    return handleError(err, 'gallery-ngarolings', req);
  }
});