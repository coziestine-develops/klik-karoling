/**
 * Public read API for a caroling page.
 *
 *   GET /api/v1/ngarolings/{slug}
 *
 * 200 -> { slug, pageUrl, creatorName, greeting, videoUrl, qrUrl, createdAt, viewCount }
 * 404 -> { error } when the page does not exist, is paused, or has expired
 *
 * Only the fields a viewer already sees are returned. Responses are cached at the edge
 * for a minute. Any origin may call this endpoint (it is read-only and public).
 */
const SLUG = /^[a-z0-9]{12}$/;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type',
};

export default async function handler(req, res) {
  for (const [k, v] of Object.entries(CORS)) res.setHeader(k, v);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, OPTIONS');
    return res.status(405).json({ error: 'Hindi suportado ang paraang ito.' });
  }

  const slug = String(req.query?.slug ?? '');
  if (!SLUG.test(slug)) return res.status(404).json({ error: 'Hindi namin mahanap ang ngaroling na ito.' });

  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    return res.status(503).json({ error: 'Hindi pa naka-configure ang serbisyo.' });
  }

  let upstream;
  try {
    upstream = await fetch(`${supabaseUrl}/functions/v1/get-ngaroling?slug=${slug}`, {
      headers: { apikey: anonKey },
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    return res.status(502).json({ error: 'Hindi maabot ang serbisyo. Subukan muli.' });
  }

  const body = await upstream.json().catch(() => ({}));
  if (upstream.status === 404) return res.status(404).json({ error: 'Hindi namin mahanap ang ngaroling na ito.' });
  if (!upstream.ok) return res.status(502).json({ error: 'Hindi maabot ang serbisyo. Subukan muli.' });

  const host = req.headers.host;
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  return res.status(200).json({
    slug: body.slug,
    pageUrl: `https://${host}/n/${body.slug}`,
    creatorName: body.creatorName,
    greeting: body.greeting,
    videoUrl: body.videoUrl,
    qrUrl: body.qrUrl,
    createdAt: body.createdAt,
    viewCount: body.viewCount,
  });
}
