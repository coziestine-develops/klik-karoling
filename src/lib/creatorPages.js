/**
 * Pages this browser created, so the creator can reopen the dashboard later.
 * Stored in localStorage only on the creator's own device. Each entry holds the manage
 * token, which lets its holder rename, pause, or resume the page. It never grants access
 * to viewers and does not expose the video or QR code.
 */
const KEY = 'virtual-ngaroling:pages';
const SLUG = /^[a-z0-9]{12}$/;
const TOKEN = /^[a-f0-9]{64}$/;
const MAX_PAGES = 50;

function read() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((p) => p && SLUG.test(p.slug) && TOKEN.test(p.token));
  } catch {
    return []; // Storage can be blocked (private mode, disabled cookies).
  }
}

function write(list) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX_PAGES)));
  } catch {
    // Not saved on this device. The page still works, but the dashboard link must be kept by hand.
  }
}

export function listPages() {
  return read();
}

export function savePage({ slug, token, creatorName, createdAt }) {
  if (!SLUG.test(slug) || !TOKEN.test(token)) return;
  const rest = read().filter((p) => p.slug !== slug);
  write([{ slug, token, creatorName, createdAt: createdAt ?? new Date().toISOString() }, ...rest]);
}

export function tokenFor(slug) {
  return read().find((p) => p.slug === slug)?.token ?? '';
}

export function forgetPage(slug) {
  write(read().filter((p) => p.slug !== slug));
}

const OWNER_KEY = 'virtual-ngaroling:owner';

/**
 * Random secret for this browser, sent when a page is created so the server can list those pages later.
 * Only its hash is stored in the database. Clearing this browser's data loses access to the list.
 */
export function ownerKey() {
  try {
    const saved = window.localStorage.getItem(OWNER_KEY);
    if (saved && /^[a-f0-9]{64}$/.test(saved)) return saved;
    const bytes = new Uint8Array(32);
    window.crypto.getRandomValues(bytes);
    const key = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    window.localStorage.setItem(OWNER_KEY, key);
    return key;
  } catch {
    return ''; // Storage is blocked. Pages created in this session are not added to the history.
  }
}