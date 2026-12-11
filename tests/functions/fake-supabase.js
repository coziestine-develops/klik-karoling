// In-memory stand-in for @supabase/supabase-js, used only by the local function tests.
// It implements just the query-builder and storage calls the functions make.
const state = (globalThis.__fakeDb ??= {
  tables: { ngarolings: [], rate_limits: [] },
  buckets: { 'ngaroling-videos': {}, 'ngaroling-qr': {} },
  seq: 0,
});

const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

class Query {
  constructor(table) {
    this.table = table;
    this.op = 'select';
    this.filters = [];
    this.limitN = null;
    this.mode = 'many';
  }
  select() { if (this.op === 'select') this.op = 'select'; return this; }
  insert(row) { this.op = 'insert'; this.row = row; return this; }
  update(patch) { this.op = 'update'; this.patch = patch; return this; }
  delete() { this.op = 'delete'; return this; }
  eq(c, v) { this.filters.push((r) => r[c] === v); return this; }
  is(c, v) { this.filters.push((r) => (r[c] ?? null) === v); return this; }
  not(c, _op, v) { this.filters.push((r) => (r[c] ?? null) !== v); return this; }
  gt(c, v) { this.filters.push((r) => r[c] != null && cmp(r[c], v) > 0); return this; }
  lt(c, v) { this.filters.push((r) => r[c] != null && cmp(r[c], v) < 0); return this; }
  or() { return this; }
  order() { return this; }
  limit(n) { this.limitN = n; return this; }
  maybeSingle() { this.mode = 'maybe'; return this; }
  single() { this.mode = 'single'; return this; }
  then(res, rej) { return this.exec().then(res, rej); }

  rows() { return state.tables[this.table]; }
  matches(r) { return this.filters.every((f) => f(r)); }

  exec() {
    const rows = this.rows();
    if (this.op === 'insert') {
      if (rows.some((r) => r.slug && r.slug === this.row.slug)) {
        return Promise.resolve({ data: null, error: { code: '23505', message: 'duplicate' } });
      }
      const row = { id: `id-${++state.seq}`, created_at: new Date().toISOString(), view_count: 0,
        media_deleted: false, published_at: null, manage_token_hash: null, ...this.row };
      rows.push(row);
      return Promise.resolve({ data: null, error: null });
    }
    if (this.op === 'update') {
      const hit = rows.filter((r) => this.matches(r));
      hit.forEach((r) => Object.assign(r, this.patch));
      const out = hit.map((r) => ({ ...r }));
      if (this.mode === 'single') return Promise.resolve(out[0] ? { data: out[0], error: null } : { data: null, error: { message: 'no row' } });
      return Promise.resolve({ data: out, error: null });
    }
    if (this.op === 'delete') {
      const keep = rows.filter((r) => !this.matches(r));
      state.tables[this.table] = keep;
      return Promise.resolve({ data: null, error: null });
    }
    let out = rows.filter((r) => this.matches(r)).map((r) => ({ ...r }));
    if (this.limitN != null) out = out.slice(0, this.limitN);
    if (this.mode === 'maybe') return Promise.resolve({ data: out[0] ?? null, error: null });
    if (this.mode === 'single') return Promise.resolve({ data: out[0] ?? null, error: out[0] ? null : { message: 'no row' } });
    return Promise.resolve({ data: out, error: null });
  }
}

function rpc(name, args) {
  if (name === 'hit_rate_limit') {
    const key = args.p_key;
    const now = Date.now();
    const windowMs = args.p_window_seconds * 1000;
    let row = state.tables.rate_limits.find((r) => r.key === key);
    if (!row) {
      row = { key, window_start: now, hits: 0 };
      state.tables.rate_limits.push(row);
    }
    if (now - row.window_start > windowMs) { row.window_start = now; row.hits = 0; }
    row.hits += 1;
    return Promise.resolve({ data: row.hits <= args.p_limit, error: null });
  }
  if (name === 'increment_view') {
    const row = state.tables.ngarolings.find((r) => r.slug === args.p_slug && r.is_active === true);
    if (!row) return Promise.resolve({ data: null, error: null });
    row.view_count += 1;
    return Promise.resolve({ data: row.view_count, error: null });
  }
  return Promise.resolve({ data: null, error: { message: `unknown rpc ${name}` } });
}

export function createClient() {
  return {
    from: (table) => new Query(table),
    rpc,
    storage: {
      from: (bucket) => ({
        createSignedUploadUrl: (path) => Promise.resolve({ data: { token: `tok:${bucket}:${path}` }, error: null }),
        remove: (paths) => {
          for (const p of paths) delete state.buckets[bucket][p];
          return Promise.resolve({ data: paths.map((p) => ({ name: p })), error: null });
        },
      }),
    },
  };
}
