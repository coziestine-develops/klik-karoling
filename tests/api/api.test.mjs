// Tests for the public read API (api/v1/ngarolings/[slug].js). Run: npm run test:api
import assert from 'node:assert/strict';
import handler from '../../api/v1/ngarolings/[slug].js';

const SLUG = 'abcdefghjkmn';
let calls = [];
let upstream = () => new Response(JSON.stringify({
  slug: SLUG, creatorName: 'Pamilya Reyes', greeting: 'Maligayang Pasko', videoUrl: 'https://v', qrUrl: 'https://q',
  createdAt: '2026-12-01T00:00:00Z', viewCount: 7, secret: 'must-not-leak',
}), { status: 200, headers: { 'content-type': 'application/json' } });

globalThis.fetch = async (url, init) => { calls.push({ url: String(url), init }); return upstream(); };

function fakeRes() {
  const res = { statusCode: 200, headers: {}, body: undefined, ended: false };
  res.setHeader = (k, v) => { res.headers[k.toLowerCase()] = v; };
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (b) => { res.body = b; return res; };
  res.end = () => { res.ended = true; return res; };
  return res;
}
const req = (method, slug, host = 'app.example.vercel.app') => ({ method, query: { slug }, headers: { host } });

const cases = [];
const test = (name, fn) => cases.push({ name, fn });

process.env.VITE_SUPABASE_URL = 'https://ref.supabase.co';
process.env.VITE_SUPABASE_ANON_KEY = 'sb_publishable_test';

test('returns public fields and a page URL', async () => {
  calls = [];
  const res = fakeRes();
  await handler(req('GET', SLUG), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.pageUrl, `https://app.example.vercel.app/n/${SLUG}`);
  assert.equal(res.body.creatorName, 'Pamilya Reyes');
  assert.equal(res.body.viewCount, 7);
  assert.equal('secret' in res.body, false, 'extra upstream fields must not leak');
});

test('forwards the publishable key to the function, not a bearer token', async () => {
  calls = [];
  await handler(req('GET', SLUG), fakeRes());
  assert.equal(calls[0].url, `https://ref.supabase.co/functions/v1/get-ngaroling?slug=${SLUG}`);
  assert.equal(calls[0].init.headers.apikey, 'sb_publishable_test');
  assert.equal(calls[0].init.headers.Authorization, undefined);
});

test('sets CORS for any origin and edge caching', async () => {
  const res = fakeRes();
  await handler(req('GET', SLUG), res);
  assert.equal(res.headers['access-control-allow-origin'], '*');
  assert.match(res.headers['cache-control'], /s-maxage=60/);
});

test('malformed slug returns 404 without calling the backend', async () => {
  calls = [];
  const res = fakeRes();
  await handler(req('GET', '../etc/passwd'), res);
  assert.equal(res.statusCode, 404);
  assert.equal(calls.length, 0);
});

test('unknown or paused page returns 404', async () => {
  upstream = () => new Response(JSON.stringify({ error: 'no' }), { status: 404 });
  const res = fakeRes();
  await handler(req('GET', SLUG), res);
  assert.equal(res.statusCode, 404);
  upstream = () => new Response('{}', { status: 200 });
});

test('backend failure returns 502, not a leaked error', async () => {
  upstream = () => new Response('boom', { status: 500 });
  const res = fakeRes();
  await handler(req('GET', SLUG), res);
  assert.equal(res.statusCode, 502);
  assert.equal(res.body.error.includes('boom'), false);
  upstream = () => new Response('{}', { status: 200 });
});

test('network failure returns 502', async () => {
  upstream = () => { throw new TypeError('fetch failed'); };
  const res = fakeRes();
  await handler(req('GET', SLUG), res);
  assert.equal(res.statusCode, 502);
  upstream = () => new Response('{}', { status: 200 });
});

test('missing configuration returns 503', async () => {
  const saved = process.env.VITE_SUPABASE_URL;
  delete process.env.VITE_SUPABASE_URL;
  const res = fakeRes();
  await handler(req('GET', SLUG), res);
  process.env.VITE_SUPABASE_URL = saved;
  assert.equal(res.statusCode, 503);
});

test('POST is rejected with 405 and an Allow header', async () => {
  const res = fakeRes();
  await handler(req('POST', SLUG), res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.allow, 'GET, OPTIONS');
});

test('OPTIONS preflight returns 204', async () => {
  const res = fakeRes();
  await handler(req('OPTIONS', SLUG), res);
  assert.equal(res.statusCode, 204);
  assert.equal(res.ended, true);
});

let failed = 0;
for (const c of cases) {
  try { await c.fn(); console.log(`  PASS ${c.name}`); }
  catch (e) { failed++; console.log(`  FAIL ${c.name}\n       ${e.message.split('\n')[0]}`); }
}
console.log(`\n${cases.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
