// Tests the create-and-upload hook: init -> upload x2 -> finalize, file type normalization, rate limits.
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.localStorage = dom.window.localStorage;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.Node = dom.window.Node;
globalThis.MutationObserver = dom.window.MutationObserver;
globalThis.getComputedStyle = dom.window.getComputedStyle;

const React = (await import('react')).default;
const { createRoot } = await import('react-dom/client');
const { useCreateNgaroling, listPages } = await import('./.build/entry.mjs');

// Fake XHR for storage uploads: records the request and reports success.
const uploads = [];
globalThis.XMLHttpRequest = class {
  constructor() { this.upload = {}; this.headers = {}; }
  open(method, url) { this.method = method; this.url = url; }
  setRequestHeader(k, v) { this.headers[k] = v; }
  send(f) { uploads.push({ method: this.method, url: this.url, headers: this.headers, size: f.size }); this.status = 200; queueMicrotask(() => this.onload()); }
};

const SLUG = 'abcdefghjkmn', TOKEN = 'e'.repeat(64);
let apiMode = 'ok';
const apiCalls = [];
globalThis.fetch = async (url, init) => {
  const body = JSON.parse(init.body);
  apiCalls.push(body);
  if (apiMode === 'limited') return new Response(JSON.stringify({ error: 'Masyado nang maraming kahilingan.' }), { status: 429 });
  if (body.action === 'init') {
    return new Response(JSON.stringify({ slug: SLUG, manageToken: TOKEN, uploads: {
      video: { bucket: 'ngaroling-videos', path: `${SLUG}/video-0123456789abcdef.mov`, token: 'vt' },
      qr: { bucket: 'ngaroling-qr', path: `${SLUG}/qr-0123456789abcdef.png`, token: 'qt' },
    } }), { status: 200 });
  }
  return new Response(JSON.stringify({ ok: true, slug: SLUG }), { status: 200 });
};

let runFn;
function Harness() {
  const h = useCreateNgaroling();
  runFn = h.run;
  window.__state = h;
  return null;
}
const el = document.createElement('div'); document.body.appendChild(el);
const root = createRoot(el);
root.render(React.createElement(Harness));
const flush = () => new Promise((r) => setTimeout(r, 50));
await flush();

const video = new dom.window.File(['x'.repeat(5000)], 'Caroling Final.MOV', { type: 'video/x-quicktime' });
const qr = new dom.window.File(['y'.repeat(900)], 'gcash.png', { type: '' });

// Happy path
const ok = await runFn({ creatorName: 'Pamilya Reyes', greeting: '', video, qr });
await flush();
assert.ok(ok && ok.slug === SLUG, 'run returns slug');
const init = apiCalls.find((c) => c.action === 'init');
assert.equal(init.video.type, 'video/quicktime', 'x-quicktime normalized before init');
assert.equal(init.qr.type, 'image/png', 'empty type on png resolved from extension');
assert.equal(init.video.size, 5000);
assert.equal(uploads.length, 2, 'both files uploaded');
assert.equal(uploads[0].headers['Content-Type'], 'video/quicktime', 'video PUT uses the accepted type');
assert.equal(uploads[1].headers['Content-Type'], 'image/png', 'QR PUT uses the accepted type');
assert.match(uploads[0].url, /\/storage\/v1\/object\/upload\/sign\/ngaroling-videos\/.*\?token=vt$/);
assert.ok(apiCalls.some((c) => c.action === 'finalize' && c.slug === SLUG), 'finalize called');
assert.equal(window.__state.stage, 'done');
assert.equal(listPages()[0]?.token, TOKEN, 'manage token saved on the device');
console.log('PASS happy path: init -> upload x2 -> finalize, types normalized, token saved');

// Rate-limited creation: server message shown, nothing uploaded, nothing saved
window.localStorage.clear();
apiMode = 'limited';
const before = uploads.length;
const failed = await runFn({ creatorName: 'Pamilya Reyes', greeting: '', video, qr });
await flush();
assert.equal(failed, null);
assert.equal(window.__state.stage, 'error');
assert.match(window.__state.error, /Masyado nang maraming kahilingan/);
assert.equal(uploads.length, before, 'no uploads after a rejected init');
assert.equal(listPages().length, 0, 'nothing saved when creation failed');
console.log('PASS rate-limited init shows the server message and uploads nothing');

root.unmount();
process.exit(0);
