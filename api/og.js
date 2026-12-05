/**
 * Serves link-preview metadata to social crawlers for /n/:slug.
 * vercel.json routes only known crawler user agents here. Browsers get the SPA.
 */
const SLUG = /^[a-z0-9]{12}$/;

const escapeAttr = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export default async function handler(req, res) {
  const slug = String(req.query?.slug ?? '');
  const siteUrl = `https://${req.headers.host}`;

  let creator = '';
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (SLUG.test(slug) && supabaseUrl && anonKey) {
    try {
      const r = await fetch(`${supabaseUrl}/functions/v1/get-ngaroling?slug=${slug}`, {
        headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
        signal: AbortSignal.timeout(3000),
      });
      if (r.ok) creator = (await r.json()).creatorName ?? '';
    } catch {
      // Fall back to the generic preview if the lookup fails.
    }
  }

  const title = 'May Virtual Ngaroling Para sa Iyo!';
  const description = creator
    ? `Pakinggan ang aming munting awiting pamasko, mula kay ${creator}.`
    : 'Pakinggan ang aming munting awiting pamasko.';
  const url = `${siteUrl}/n/${encodeURIComponent(slug)}`;
  const image = `${siteUrl}/og-image.png`;

  const html = `<!doctype html>
<html lang="tl">
<head>
  <meta charset="utf-8" />
  <title>${escapeAttr(title)}</title>
  <meta name="description" content="${escapeAttr(description)}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Virtual Ngaroling" />
  <meta property="og:title" content="${escapeAttr(title)}" />
  <meta property="og:description" content="${escapeAttr(description)}" />
  <meta property="og:url" content="${escapeAttr(url)}" />
  <meta property="og:image" content="${escapeAttr(image)}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeAttr(title)}" />
  <meta name="twitter:description" content="${escapeAttr(description)}" />
  <meta name="twitter:image" content="${escapeAttr(image)}" />
</head>
<body></body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300');
  res.status(200).send(html);
}
