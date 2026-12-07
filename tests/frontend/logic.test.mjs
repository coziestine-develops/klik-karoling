// Frontend logic and route tests: MIME rules, device page storage, every route, My Pages, dashboard token fallback.
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
for (const k of ['document', 'navigator', 'HTMLElement', 'Node', 'getComputedStyle', 'MutationObserver', 'Event', 'KeyboardEvent', 'localStorage']) {
  if (!(k in globalThis)) globalThis[k] = dom.window[k];
}
globalThis.window = dom.window;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
window.scrollTo = () => {};
dom.window.Element.prototype.scrollIntoView = () => {};
dom.window.HTMLMediaElement.prototype.play = () => Promise.resolve();
dom.window.HTMLMediaElement.prototype.pause = () => {};

const captured = [];
const realError = console.error;
console.error = (...a) => captured.push(a.map(String).join(' '));

const React = (await import('react')).default;
const { createRoot } = await import('react-dom/client');
const { MemoryRouter } = await import('react-router-dom');
const M = await import('./.build/entry.mjs');
const { routes, AppTree, resolveMime, validateVideo, validateQr, savePage, listPages, tokenFor, forgetPage } = M;

const file = (name, type, size = 1000) => ({ name, type, size });
const results = [];
const check = (name, fn) => {
  try { fn(); results.push([true, name]); }
  catch (e) { results.push([false, `${name}: ${e.message.split('\n')[0]}`]); }
};
const checkAsync = async (name, fn) => {
  try { await fn(); results.push([true, name]); }
  catch (e) { results.push([false, `${name}: ${e.message.split('\n')[0]}`]); }
};

// ---------- MIME and validation ----------
check('mp4 with correct type', () => assert.equal(resolveMime(file('a.mp4', 'video/mp4')), 'video/mp4'));
check('mov reported as video/x-quicktime is accepted', () => assert.equal(resolveMime(file('a.mov', 'video/x-quicktime')), 'video/quicktime'));
check('mov with empty type falls back to extension', () => assert.equal(resolveMime(file('clip.MOV', '')), 'video/quicktime'));
check('webm with empty type falls back to extension', () => assert.equal(resolveMime(file('clip.webm', '')), 'video/webm'));
check('m4v maps to mp4', () => assert.equal(resolveMime(file('a.m4v', '')), 'video/mp4'));
check('unsupported video rejected', () => assert.notEqual(validateVideo(file('a.avi', 'video/x-msvideo')), null));
check('png QR with empty type accepted via extension', () => assert.equal(validateQr(file('qr.png', '')), null));
check('jpeg QR with pjpeg alias accepted', () => assert.equal(resolveMime(file('qr.jpg', 'image/pjpeg')), 'image/jpeg'));
check('video file rejected as QR', () => assert.notEqual(validateQr(file('a.mp4', 'video/mp4')), null));
check('png rejected as video', () => assert.notEqual(validateVideo(file('qr.png', 'image/png')), null));
check('oversized video rejected', () => assert.notEqual(validateVideo(file('a.mp4', 'video/mp4', 151 * 1024 * 1024)), null));
check('empty file rejected', () => assert.notEqual(validateVideo(file('a.mp4', 'video/mp4', 0)), null));

// ---------- device storage ----------
const SLUG = 'abcdefghjkmn', TOKEN = 'a'.repeat(64);
window.localStorage.clear();
check('no pages initially', () => assert.deepEqual(listPages(), []));
savePage({ slug: SLUG, token: TOKEN, creatorName: 'Reyes' });
check('saved page is listed with token', () => assert.equal(tokenFor(SLUG), TOKEN));
savePage({ slug: 'bbbbbbbbbbbb', token: 'b'.repeat(64), creatorName: 'Santos' });
check('two pages, newest first', () => assert.equal(listPages()[0].slug, 'bbbbbbbbbbbb'));
savePage({ slug: SLUG, token: 'c'.repeat(64), creatorName: 'Reyes v2' });
check('re-saving a slug replaces it (no duplicates)', () => assert.equal(listPages().filter((p) => p.slug === SLUG).length, 1));
check('invalid saved entries are ignored', () => {
  window.localStorage.setItem('virtual-ngaroling:pages', JSON.stringify([{ slug: 'x', token: 'y' }, null, { slug: SLUG, token: 'nothex' }]));
  assert.deepEqual(listPages(), []);
});
check('corrupt storage does not throw', () => {
  window.localStorage.setItem('virtual-ngaroling:pages', '{not json');
  assert.deepEqual(listPages(), []);
});
window.localStorage.clear();
savePage({ slug: SLUG, token: TOKEN, creatorName: 'Reyes' });
check('forgetPage removes only that page', () => {
  savePage({ slug: 'bbbbbbbbbbbb', token: 'b'.repeat(64), creatorName: 'S' });
  forgetPage(SLUG);
  assert.equal(tokenFor(SLUG), '');
  assert.equal(listPages().length, 1);
});

// ---------- mounting with a mocked backend ----------
const calls = [];
globalThis.fetch = async (url, init) => {
  calls.push({ url: String(url), body: init?.body ? JSON.parse(init.body) : null });
  if (String(url).includes('manage-ngaroling')) {
    const body = JSON.parse(init.body);
    if (body.token === 'c'.repeat(64)) {
      return new Response(JSON.stringify({ slug: SLUG, creatorName: 'Reyes v2', greeting: 'x', isActive: true, published: true, expired: false, viewCount: 42, createdAt: '2026-12-01T00:00:00Z', expiresAt: '2027-06-01T00:00:00Z' }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
  }
  return new Response(JSON.stringify({ error: 'no' }), { status: 404, headers: { 'content-type': 'application/json' } });
};

async function mount(path) {
  window.history.replaceState(null, '', path);
  captured.length = 0;
  const el = document.createElement('div');
  document.body.appendChild(el);
  const root = createRoot(el);
  let thrown = null;
  try {
    root.render(React.createElement(MemoryRouter, { initialEntries: [path] }, React.createElement(AppTree)));
    await new Promise((r) => setTimeout(r, 400));
  } catch (e) { thrown = e; }
  const errs = captured.filter((e) => !/not wrapped in act|IS_REACT_ACT/.test(e));
  return { el, root, thrown, errs, text: el.textContent.replace(/\s+/g, ' ') };
}

for (const path of routes) {
  await checkAsync(`route mounts cleanly: ${path}`, async () => {
    window.localStorage.clear();
    const m = await mount(path);
    m.root.unmount(); m.el.remove();
    assert.equal(m.thrown, null, m.thrown?.message);
    assert.equal(m.errs.length, 0, m.errs[0]?.slice(0, 200));
  });
}

await checkAsync('My Pages shows live status for saved pages', async () => {
  window.localStorage.clear();
  savePage({ slug: SLUG, token: 'c'.repeat(64), creatorName: 'Reyes v2' });
  savePage({ slug: 'bbbbbbbbbbbb', token: 'b'.repeat(64), creatorName: 'Santos' });
  const m = await mount('/my');
  m.root.unmount(); m.el.remove();
  assert.match(m.text, /Recent Karoling/);
  assert.match(m.text, /Active/, 'valid token shows active status');
  assert.match(m.text, /42 views/, 'view count from the live API');
  assert.match(m.text, /Unavailable/, 'invalid token shows unavailable, not a crash');
});

await checkAsync('My Pages empty state links to create', async () => {
  window.localStorage.clear();
  const m = await mount('/my');
  m.root.unmount(); m.el.remove();
  assert.match(m.text, /There’s no karoling/);
});

await checkAsync('Manage without #k= uses the saved token', async () => {
  window.localStorage.clear();
  savePage({ slug: SLUG, token: 'c'.repeat(64), creatorName: 'Reyes v2' });
  calls.length = 0;
  const m = await mount(`/manage/${SLUG}`);
  m.root.unmount(); m.el.remove();
  const get = calls.find((c) => c.url.includes('manage-ngaroling'));
  assert.ok(get, 'manage API was called');
  assert.equal(get.body.token, 'c'.repeat(64));
});

await checkAsync('Manage with no token shows invalid state', async () => {
  window.localStorage.clear();
  calls.length = 0;
  const m = await mount(`/manage/${SLUG}`);
  m.root.unmount(); m.el.remove();
  assert.equal(calls.filter((c) => c.url.includes('manage-ngaroling')).length, 0);
  assert.match(m.text, /Buksan ang Dashboard/, 'asks for the owner password');
});

for (const [ok, name] of results) console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
const failed = results.filter(([ok]) => !ok).length;
realError(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
