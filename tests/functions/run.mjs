const ROOT = new URL('../../supabase/functions', import.meta.url).pathname;
const realServe = Deno.serve.bind(Deno);

// Fake Storage: real HTTP, supports Range, serves public objects from the fake bucket map.
let state;
const storage = realServe({ port: 0, onListen() {} }, (req) => {
  const u = new URL(req.url);
  const m = u.pathname.match(/^\/storage\/v1\/object\/public\/([^/]+)\/(.+)$/);
  if (!m) return new Response('nope', { status: 404 });
  const bytes = state.buckets[m[1]]?.[m[2]];
  if (!bytes) return new Response('not found', { status: 400 });
  const range = req.headers.get('range');
  if (range) {
    const end = Math.min(Number(range.match(/bytes=0-(\d+)/)[1]), bytes.length - 1);
    return new Response(bytes.slice(0, end + 1), {
      status: 206,
      headers: { 'content-range': `bytes 0-${end}/${bytes.length}`, 'content-length': String(end + 1) },
    });
  }
  return new Response(bytes, { status: 200 });
});
const STORAGE_URL = `http://127.0.0.1:${storage.addr.port}`;

Deno.env.set('SUPABASE_URL', STORAGE_URL);
Deno.env.set('SUPABASE_SERVICE_ROLE_KEY', 'service');
Deno.env.set('ALLOWED_ORIGINS', 'https://app.example.vercel.app,http://localhost:5173');
Deno.env.set('CRON_SECRET', 's3cret-cron');

// Capture each function's handler instead of letting it start a server.
const handlers = {};
let current = null;
Deno.serve = (...args) => {
  const fn = args.at(-1);
  handlers[current] = fn;
  return { addr: { port: 0 }, finished: Promise.resolve() };
};
for (const name of ['create-ngaroling', 'get-ngaroling', 'record-view', 'manage-ngaroling', 'cleanup', 'gallery-ngarolings']) {
  current = name;
  await import(`${ROOT}/${name}/index.ts`);
}
Deno.serve = realServe;
state = globalThis.__fakeDb;

// ---- helpers ----
const ORIGIN = 'https://app.example.vercel.app';
let pass = 0, fail = 0;
const check = (name, cond, extra = '') => {
  if (cond) { pass++; console.log(`  PASS ${name}`); }
  else { fail++; console.log(`  FAIL ${name} ${extra}`); }
};
const call = async (fn, { method = 'POST', body, headers = {}, url = 'http://functions.local/x', ip = '203.0.113.7' } = {}) => {
  const h = { 'content-type': 'application/json', origin: ORIGIN, 'x-forwarded-for': ip, ...headers };
  const req = new Request(url, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const res = await handlers[fn](req);
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data, headers: res.headers };
};
const hexToBytes = (hex) => Uint8Array.from(hex.match(/../g).map((h) => parseInt(h, 16)));
const MP4 = (() => { const b = new Uint8Array(64); b.set([0,0,0,24], 0); b.set([...'ftyp'].map(c=>c.charCodeAt(0)), 4); return b; })();
const PNG = hexToBytes('89504e470d0a1a0a0000000d49484452');
const TEXT = new TextEncoder().encode('this is not a video file at all, just text padding here.........');
const videoMeta = { name: 'caroling.mp4', type: 'video/mp4', size: 5_000_000 };
const qrMeta = { name: 'gcash.png', type: 'image/png', size: 40_000 };
const newPage = async (ip) => call('create-ngaroling', { body: { action: 'init', password: 'pass1234', creatorName: 'Pamilya Reyes', greeting: '', video: videoMeta, qr: qrMeta }, ip });

// ============ 1. CORS ============
console.log('\n1. CORS');
{
  const ok = await call('get-ngaroling', { method: 'OPTIONS', headers: {} , url: 'http://f/x?slug=abcdefghjkmn'});
  const allowed = await handlers['get-ngaroling'](new Request('http://f/x', { method: 'OPTIONS', headers: { origin: ORIGIN } }));
  check('preflight from allowed origin gets ACAO echo', allowed.headers.get('access-control-allow-origin') === ORIGIN);
  check('preflight is 204', allowed.status === 204);
  const denied = await handlers['get-ngaroling'](new Request('http://f/x', { method: 'OPTIONS', headers: { origin: 'https://evil.example' } }));
  check('preflight from other origin gets no ACAO', denied.headers.get('access-control-allow-origin') === null);
  const local = await handlers['get-ngaroling'](new Request('http://f/x', { method: 'OPTIONS', headers: { origin: 'http://localhost:5173' } }));
  check('localhost origin allowed when listed', local.headers.get('access-control-allow-origin') === 'http://localhost:5173');
}

// ============ 2. Creation: init validation ============
console.log('\n2. Creation init validation');
{
  const bad1 = await call('create-ngaroling', { body: { action: 'init', password: 'pass1234', creatorName: 'X', video: { ...videoMeta, type: 'video/avi' }, qr: qrMeta }, ip: '198.51.100.1' });
  check('rejects non-video type with 400', bad1.status === 400, JSON.stringify(bad1.data));
  const bad2 = await call('create-ngaroling', { body: { action: 'init', password: 'pass1234', creatorName: 'X', video: { ...videoMeta, size: 200 * 1024 * 1024 }, qr: qrMeta }, ip: '198.51.100.2' });
  check('rejects video over 150 MB with 413', bad2.status === 413, JSON.stringify(bad2.data));
  const bad3 = await call('create-ngaroling', { body: { action: 'init', password: 'pass1234', creatorName: '   ', video: videoMeta, qr: qrMeta }, ip: '198.51.100.3' });
  check('rejects blank creator name with 400', bad3.status === 400);
  const bad4 = await call('create-ngaroling', { body: { action: 'nope' }, ip: '198.51.100.4' });
  check('rejects unknown action with 400', bad4.status === 400);
}

// ============ 3. Full creation flow ============
console.log('\n3. Full creation flow (init -> upload -> finalize)');
let page;
{
  page = await newPage('192.0.2.10');
  check('init returns 200 with slug, manageToken, upload targets', page.status === 200 && page.data.slug?.length === 12 && page.data.manageToken?.length === 64 && page.data.uploads?.video?.token, JSON.stringify(page.data).slice(0,200));
  const row = state.tables.ngarolings.find((r) => r.slug === page.data.slug);
  check('new page is inactive', row && row.is_active === false);
  check('manage token is stored only as a hash', row && row.manage_token_hash && row.manage_token_hash !== page.data.manageToken && row.manage_token_hash.length === 64);
  check('storage paths follow slug/kind-hex.ext', /^[a-z0-9]{12}\/video-[a-f0-9]{16}\.mp4$/.test(row.video_path) && /^[a-z0-9]{12}\/qr-[a-f0-9]{16}\.png$/.test(row.gcash_qr_path), row.video_path);

  // Finalize before the browser has uploaded anything must fail
  const early = await call('create-ngaroling', { body: { action: 'finalize', slug: page.data.slug }, ip: '192.0.2.10' });
  check('finalize before upload is rejected', early.status === 400, JSON.stringify(early.data));

  // Simulate the browser uploading straight to storage
  state.buckets['ngaroling-videos'][row.video_path] = MP4;
  state.buckets['ngaroling-qr'][row.gcash_qr_path] = PNG;
  const fin = await call('create-ngaroling', { body: { action: 'finalize', slug: page.data.slug }, ip: '192.0.2.10' });
  check('finalize after upload returns 200', fin.status === 200 && fin.data.ok === true, JSON.stringify(fin.data));
  const after = state.tables.ngarolings.find((r) => r.slug === page.data.slug);
  check('finalize activates and stamps published_at', after.is_active === true && !!after.published_at);
  const again = await call('create-ngaroling', { body: { action: 'finalize', slug: page.data.slug }, ip: '192.0.2.10' });
  check('finalize cannot run twice', again.status === 404);
}

// ============ 4. Signature check rejects a fake video ============
console.log('\n4. File signature verification');
{
  const p = await newPage('192.0.2.11');
  const row = state.tables.ngarolings.find((r) => r.slug === p.data.slug);
  state.buckets['ngaroling-videos'][row.video_path] = TEXT; // not a video
  state.buckets['ngaroling-qr'][row.gcash_qr_path] = PNG;
  const r = await call('create-ngaroling', { body: { action: 'finalize', slug: p.data.slug }, ip: '192.0.2.11' });
  check('non-video bytes rejected with 400', r.status === 400, JSON.stringify(r.data));
  check('rejected video is deleted from storage', state.buckets['ngaroling-videos'][row.video_path] === undefined);
  const still = state.tables.ngarolings.find((x) => x.slug === p.data.slug);
  check('page stays inactive after failed verification', still.is_active === false);
}

// ============ 5. Public read ============
console.log('\n5. Public read (get-ngaroling)');
{
  const slug = page.data.slug;
  const r = await call('get-ngaroling', { method: 'GET', url: `http://f/get?slug=${slug}`, ip: '192.0.2.20' });
  check('active page returns 200', r.status === 200, JSON.stringify(r.data));
  check('response has public fields', r.data.creatorName === 'Pamilya Reyes' && r.data.videoUrl && r.data.qrUrl);
  check('response never exposes storage paths or hashes', !('video_path' in r.data) && !('manage_token_hash' in r.data) && !JSON.stringify(r.data).includes('manage'));
  const bad = await call('get-ngaroling', { method: 'GET', url: 'http://f/get?slug=../../etc', ip: '192.0.2.20' });
  check('malformed slug returns 404', bad.status === 404);
  const unknown = await call('get-ngaroling', { method: 'GET', url: 'http://f/get?slug=zzzzzzzzzzzz', ip: '192.0.2.20' });
  check('unknown slug returns 404', unknown.status === 404);
  const pending = await newPage('192.0.2.21');
  const pr = await call('get-ngaroling', { method: 'GET', url: `http://f/get?slug=${pending.data.slug}`, ip: '192.0.2.20' });
  check('unpublished page is not readable', pr.status === 404);
}

// ============ 6. Public gallery ============
console.log('\n6. Public gallery');
{
  const { manageToken } = page.data;
  const hidden = await call('gallery-ngarolings', { method: 'GET', ip: '192.0.2.25' });
  check('gallery starts without an opted-in page', !hidden.data.items.some((item) => item.slug === page.data.slug));

  const listed = await call('manage-ngaroling', {
    body: { action: 'update', slug: page.data.slug, token: manageToken, isListed: true },
    ip: '192.0.2.26',
  });
  check('creator can opt a page into the gallery', listed.status === 200 && listed.data.isListed === true);

  const visible = await call('gallery-ngarolings', { method: 'GET', ip: '192.0.2.27' });
  check('gallery includes the opted-in public page', visible.status === 200 && visible.data.items.some((item) =>
    item.slug === page.data.slug && item.creatorName === 'Pamilya Reyes' && item.videoUrl));
  check('gallery DTO never exposes QR or owner data', !JSON.stringify(visible.data).includes('gcash') &&
    !JSON.stringify(visible.data).includes('owner'));
}

// ============ 7. View counter ============
console.log('\n6. View counter (record-view)');
{
  const slug = page.data.slug;
  const a = await call('record-view', { body: { slug }, ip: '192.0.2.30' });
  const b = await call('record-view', { body: { slug }, ip: '192.0.2.31' });
  check('each play increments the count', a.data.viewCount === 1 && b.data.viewCount === 2, JSON.stringify([a.data, b.data]));
  const none = await call('record-view', { body: { slug: 'zzzzzzzzzzzz' }, ip: '192.0.2.30' });
  check('unknown page returns 404', none.status === 404);
}

// ============ 7. Creator dashboard ============
console.log('\n7. Creator dashboard (manage-ngaroling)');
{
  const { slug, manageToken } = page.data;
  const got = await call('manage-ngaroling', { body: { action: 'get', slug, token: manageToken }, ip: '192.0.2.40' });
  check('get with correct token returns 200', got.status === 200 && got.data.viewCount === 2, JSON.stringify(got.data));
  check('dashboard DTO does not leak token hash', !JSON.stringify(got.data).includes('manage_token_hash'));
  const wrong = await call('manage-ngaroling', { body: { action: 'get', slug, token: 'a'.repeat(64) }, ip: '192.0.2.40' });
  check('wrong token returns 404', wrong.status === 404);
  const shortTok = await call('manage-ngaroling', { body: { action: 'get', slug, token: 'short' }, ip: '192.0.2.40' });
  check('malformed token returns 404', shortTok.status === 404);
  const byPassword = await call('manage-ngaroling', { body: { action: 'get', slug, password: 'pass1234' }, ip: '192.0.2.41' });
  check('owner password works from any device', byPassword.status === 200 && byPassword.data.slug === slug);
  const wrongPassword = await call('manage-ngaroling', { body: { action: 'get', slug, password: 'nope-nope' }, ip: '192.0.2.42' });
  check('wrong owner password returns 404', wrongPassword.status === 404);
  const shortPassword = await call('create-ngaroling', { body: { action: 'init', password: 'abc', creatorName: 'X', video: videoMeta, qr: qrMeta }, ip: '198.51.100.9' });
  check('password under 6 characters is rejected', shortPassword.status === 400);

  const rename = await call('manage-ngaroling', { body: { action: 'update', slug, token: manageToken, creatorName: 'Koro ng Barangay 5' }, ip: '192.0.2.40' });
  check('rename works', rename.status === 200 && rename.data.creatorName === 'Koro ng Barangay 5', JSON.stringify(rename.data));

  const pause = await call('manage-ngaroling', { body: { action: 'update', slug, token: manageToken, isActive: false }, ip: '192.0.2.40' });
  check('pause works', pause.status === 200 && pause.data.isActive === false);
  const hidden = await call('get-ngaroling', { method: 'GET', url: `http://f/get?slug=${slug}`, ip: '192.0.2.50' });
  check('paused page is hidden from viewers', hidden.status === 404);
  const resume = await call('manage-ngaroling', { body: { action: 'update', slug, token: manageToken, isActive: true }, ip: '192.0.2.40' });
  check('resume works and page is visible again', resume.status === 200 && resume.data.isActive === true);
  const visible = await call('get-ngaroling', { method: 'GET', url: `http://f/get?slug=${slug}`, ip: '192.0.2.50' });
  check('resumed page is visible', visible.status === 200);

  const empty = await call('manage-ngaroling', { body: { action: 'update', slug, token: manageToken }, ip: '192.0.2.40' });
  check('update with no changes returns 400', empty.status === 400);
  const badName = await call('manage-ngaroling', { body: { action: 'update', slug, token: manageToken, creatorName: '   ' }, ip: '192.0.2.40' });
  check('blank rename rejected', badName.status === 400);

  // Pending page cannot be reactivated through the dashboard
  const pendingPage = await newPage('192.0.2.41');
  const badReactivate = await call('manage-ngaroling', { body: { action: 'update', slug: pendingPage.data.slug, token: pendingPage.data.manageToken, isActive: true }, ip: '192.0.2.40' });
  check('cannot activate an unfinished upload from the dashboard', badReactivate.status === 409, JSON.stringify(badReactivate.data));

  // Delete: removes the files and the row, and nothing else
  const doomed = await newPage('192.0.2.43');
  const doomedSlug = doomed.data.slug;
  const doomedRow = state.tables.ngarolings.find((r) => r.slug === doomedSlug);
  const bystander = await newPage('192.0.2.44');

  const wrongDelete = await call('manage-ngaroling', { body: { action: 'delete', slug: doomedSlug, token: 'a'.repeat(64) }, ip: '192.0.2.43' });
  check('delete with a wrong token returns 404 and removes nothing', wrongDelete.status === 404 && state.tables.ngarolings.some((r) => r.slug === doomedSlug));

  const deleted = await call('manage-ngaroling', { body: { action: 'delete', slug: doomedSlug, token: doomed.data.manageToken }, ip: '192.0.2.43' });
  check('delete with the owner token returns 200', deleted.status === 200 && deleted.data.ok === true, JSON.stringify(deleted.data));
  check('delete removes the database row', !state.tables.ngarolings.some((r) => r.slug === doomedSlug));
  check('delete removes the video file', state.buckets['ngaroling-videos'][doomedRow.video_path] === undefined);
  check('delete removes the QR file', state.buckets['ngaroling-qr'][doomedRow.gcash_qr_path] === undefined);
  const afterDelete = await call('get-ngaroling', { method: 'GET', url: `http://f/get?slug=${doomedSlug}`, ip: '192.0.2.50' });
  check('deleted page is no longer reachable by viewers', afterDelete.status === 404);
  const afterDeleteDash = await call('manage-ngaroling', { body: { action: 'get', slug: doomedSlug, token: doomed.data.manageToken }, ip: '192.0.2.43' });
  check('deleted page cannot be opened from the dashboard', afterDeleteDash.status === 404);
  check('delete leaves other pages alone', state.tables.ngarolings.some((r) => r.slug === bystander.data.slug));

  const deleteAgain = await call('manage-ngaroling', { body: { action: 'delete', slug: doomedSlug, token: doomed.data.manageToken }, ip: '192.0.2.43' });
  check('deleting an already deleted page returns 404', deleteAgain.status === 404);
}

// ============ 8. Rate limits ============
console.log('\n8. Rate limits');
{
  // 10 creations from one IP should all pass (each creation is ONE hit, not two)
  let allPassed = true;
  for (let i = 0; i < 10; i++) {
    const r = await newPage('203.0.113.99');
    if (r.status !== 200) { allPassed = false; console.log('     creation', i + 1, r.status, JSON.stringify(r.data)); }
  }
  check('10 creations per hour all succeed (1 hit each)', allPassed);
  const eleventh = await newPage('203.0.113.99');
  check('11th creation in the hour is limited with 429', eleventh.status === 429, JSON.stringify(eleventh.data));
  // Spoofing the first X-Forwarded-For entry must not bypass the limit
  const spoof = await call('create-ngaroling', { body: { action: 'init', password: 'pass1234', creatorName: 'X', video: videoMeta, qr: qrMeta }, ip: '10.0.0.1, 203.0.113.99' });
  check('spoofed first X-Forwarded-For entry does not bypass limit', spoof.status === 429, JSON.stringify(spoof.data));
}

// ============ 9. Cleanup (regression for the data-loss bug) ============
console.log('\n9. Cleanup job');
{
  const old = new Date(Date.now() - 3 * 24 * 3600e3).toISOString();      // 3 days ago
  const future = new Date(Date.now() + 90 * 24 * 3600e3).toISOString();  // expires in 90 days
  const past = new Date(Date.now() - 1 * 24 * 3600e3).toISOString();     // expired yesterday
  const seed = (slug, extra) => {
    const row = { id: 'seed-' + slug, slug, creator_name: 'T', video_url: 'u', gcash_qr_url: 'u', is_active: false,
      video_path: `${slug}/video-aaaaaaaaaaaaaaaa.mp4`, gcash_qr_path: `${slug}/qr-bbbbbbbbbbbbbbbb.png`,
      created_at: old, expires_at: future, published_at: null, media_deleted: false, view_count: 0, ...extra };
    state.tables.ngarolings.push(row);
    state.buckets['ngaroling-videos'][row.video_path] = MP4;
    state.buckets['ngaroling-qr'][row.gcash_qr_path] = PNG;
    return row;
  };
  const pausedRow = seed('pausedpage01', { is_active: false, published_at: old });
  const abandonedRow = seed('abandonedpg', { is_active: false, published_at: null });
  const expiredRow = seed('expiredpage1', { is_active: true, published_at: old, expires_at: past });

  const denied = await call('cleanup', { body: {}, headers: { 'x-cron-secret': 'wrong' } });
  check('cleanup rejects a wrong secret with 403', denied.status === 403);
  const noSecret = await call('cleanup', { body: {} });
  check('cleanup rejects a missing secret with 403', noSecret.status === 403);

  const run = await call('cleanup', { body: {}, headers: { 'x-cron-secret': 's3cret-cron' } });
  check('cleanup runs with the right secret', run.status === 200 && run.data.ok === true, JSON.stringify(run.data));

  const pausedAfter = state.tables.ngarolings.find((r) => r.slug === 'pausedpage01');
  check('PAUSED page keeps its video (data-loss regression)', state.buckets['ngaroling-videos'][pausedRow.video_path] !== undefined);
  check('PAUSED page keeps its QR', state.buckets['ngaroling-qr'][pausedRow.gcash_qr_path] !== undefined);
  check('PAUSED page row untouched', pausedAfter && pausedAfter.media_deleted === false);

  check('abandoned upload media is removed', state.buckets['ngaroling-videos'][abandonedRow.video_path] === undefined);
  const expAfter = state.tables.ngarolings.find((r) => r.slug === 'expiredpage1');
  check('expired page media is removed', state.buckets['ngaroling-videos'][expiredRow.video_path] === undefined);
  check('expired page is marked media_deleted', expAfter && expAfter.media_deleted === true && expAfter.is_active === false);

  // Re-running must not reprocess or fail
  const again = await call('cleanup', { body: {}, headers: { 'x-cron-secret': 's3cret-cron' } });
  check('re-running cleanup is safe', again.status === 200 && again.data.removed === 0, JSON.stringify(again.data));
}

console.log(`\n${pass} passed, ${fail} failed`);
await storage.shutdown();
Deno.exit(fail ? 1 : 0);
