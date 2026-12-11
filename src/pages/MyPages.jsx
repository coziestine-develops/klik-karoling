import { useCallback, useEffect, useState } from 'react';
import Button from '../components/Button';
import PasswordInput from '../components/PasswordInput';
import StatusView from '../components/StatusView';
import { useToast } from '../components/Toast';
import { ApiError, callFunction } from '../lib/api';
import { forgetPage, listPages, ownerKey } from '../lib/creatorPages';
import { publicUrlFor } from '../lib/share';
import PublicGallery from './Gallery';

const STATUS_LABEL = {
  expired: 'Expired',
  unpublished: 'Not finished',
  active: 'Active',
  paused: 'Paused',
  gone: 'Unavailable',
  error: "Can't check",
  loading: 'Checking…',
};

function statusOf(detail) {
  if (!detail || detail.status === 'loading') return 'loading';
  if (detail.status === 'gone' || detail.status === 'error') return detail.status;
  const d = detail.data;
  if (d.expired) return 'expired';
  if (!d.published) return 'unpublished';
  return d.isActive ? 'active' : 'paused';
}

/**
 * One karoling in the list. Everyone sees View and Password. After the owner enters the
 * correct password, the row also shows Dashboard, Copy Link, Lock, and Remove.
 * The password is checked on the server and is never stored in this browser.
 */
function PageRow({ page, status, data, onCopy, onRemove }) {
  const [unlocked, setUnlocked] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const unlock = async (e) => {
    e.preventDefault();
    if (!password) {
      setError('Ilagay ang password.');
      return;
    }
    setChecking(true);
    setError('');
    try {
      await callFunction('manage-ngaroling', { action: 'get', slug: page.slug, password });
      setUnlocked(true);
      setFormOpen(false);
      setPassword('');
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) setError('Mali ang password. Subukan muli.');
      else setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setChecking(false);
    }
  };

  const lock = () => {
    setUnlocked(false);
    setFormOpen(false);
  };

  const viewButton = (
    <Button size="sm" variant="secondary" to={`/n/${page.slug}`}>
      <i className="fa-solid fa-eye mr-2" aria-hidden="true" /> View
    </Button>
  );

  return (
    <li className="rounded-2xl border-2 border-forest bg-white p-5 shadow-card">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-bold text-forest">{data?.creatorName || page.creatorName || 'Ngaroling'}</p>
          <p className="mt-1 text-xs text-ink/60">
            {STATUS_LABEL[status]}
            {data && ` · ${data.viewCount.toLocaleString('en-PH')} views`}
            {page.createdAt && ` · ${new Date(page.createdAt).toLocaleDateString('tl-PH', { year: 'numeric', month: 'short', day: 'numeric' })}`}
          </p>
          {unlocked && <code className="mt-2 block truncate text-xs text-forest/80">{publicUrlFor(page.slug)}</code>}
        </div>
        {status === 'gone' && (
          <p className="text-xs font-medium text-christmas">Hindi na ito ma-access. Maaaring na-delete na o mali ang naka-save na link.</p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {status === 'gone' ? (
          <Button size="sm" variant="ghost" onClick={() => onRemove(page.slug)}>
            <i className="fa-solid fa-xmark mr-2" aria-hidden="true" /> Remove from Device
          </Button>
        ) : !unlocked ? (
          <>
            {viewButton}
            <Button size="sm" variant="gold" onClick={() => { setFormOpen((open) => !open); setError(''); }} aria-expanded={formOpen}>
              <i className="fa-solid fa-key mr-2" aria-hidden="true" /> Password
            </Button>
          </>
        ) : (
          <>
            <Button size="sm" to={`/manage/${page.slug}`}>
              <i className="fa-solid fa-sliders mr-2" aria-hidden="true" /> Dashboard
            </Button>
            {viewButton}
            <Button size="sm" variant="secondary" onClick={() => onCopy(page.slug)}>
              <i className="fa-solid fa-copy mr-2" aria-hidden="true" /> Copy Link
            </Button>
            <Button size="sm" variant="ghost" onClick={lock}>
              <i className="fa-solid fa-lock mr-2" aria-hidden="true" /> Lock
            </Button>
            <Button size="sm" variant="ghost" onClick={() => onRemove(page.slug)}>
              <i className="fa-solid fa-xmark mr-2" aria-hidden="true" /> Remove from Device
            </Button>
          </>
        )}
      </div>

      {formOpen && !unlocked && status !== 'gone' && (
        <form onSubmit={unlock} noValidate className="mt-4 flex flex-col gap-3 rounded-xl bg-cream p-4 sm:flex-row sm:items-start">
          <label className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className="text-xs font-semibold text-ink">Owner password</span>
            <PasswordInput
              className="field py-2"
              value={password}
              maxLength={72}
              autoComplete="current-password"
              autoFocus
              onChange={(e) => { setPassword(e.target.value); if (error) setError(''); }}
              aria-invalid={!!error}
              aria-describedby={error ? `pw-error-${page.slug}` : undefined}
            />
            {error && <span id={`pw-error-${page.slug}`} role="alert" className="text-xs font-medium text-christmas">{error}</span>}
          </label>
          <Button type="submit" size="sm" disabled={checking} className="sm:mt-6">
            {checking ? 'Checking…' : 'Unlock'}
          </Button>
        </form>
      )}
    </li>
  );
}

/** Recent Karoling: the creator's own karolings on this browser, then the public gallery. */
export default function MyPages() {
  const toast = useToast();
  const [items, setItems] = useState(null); // null while loading
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const claims = listPages().map((p) => ({ slug: p.slug, token: p.token }));
      const data = await callFunction('list-ngarolings', { ownerKey: ownerKey(), claims });
      setItems(data.items);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Hindi namin ma-load ang inyong mga karoling. Subukan muli.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const copy = async (slug) => {
    try {
      await navigator.clipboard.writeText(publicUrlFor(slug));
      toast('Link copied!');
    } catch {
      toast('Could not copy. Please select and copy the link manually.', 'error');
    }
  };

  const remove = (slug) => {
    if (!window.confirm('Itago ang karoling na ito sa listahang ito? Hindi nito buburahin ang page.')) return;
    forgetPage(slug);
    setItems((prev) => (prev ?? []).filter((p) => p.slug !== slug));
    toast('Removed from this list.');
  };

  let ownList;
  if (error) {
    ownList = (
      <StatusView
        icon="fa-circle-exclamation"
        title="May naganap na problema"
        body={error}
        action={<Button variant="secondary" onClick={load}>Subukan muli</Button>}
      />
    );
  } else if (items === null) {
    ownList = <StatusView icon="fa-spinner fa-spin" title="Kinukuha ang inyong mga karoling…" body="Sandali lang." />;
  } else if (items.length === 0) {
    ownList = (
      <StatusView
        icon="fa-bell"
        title="There’s no karoling's here yet."
        body="Lalabas dito ang lahat ng karoling na ginawa ninyo sa browser na ito."
        action={<Button to="/create">Create a Karoling</Button>}
      />
    );
  } else {
    ownList = (
      <ul className="space-y-4">
        {items.map((item) => (
          <PageRow
            key={item.slug}
            page={item}
            status={statusOf({ status: 'ok', data: item })}
            data={item}
            onCopy={copy}
            onRemove={remove}
          />
        ))}
      </ul>
    );
  }

  return (
    <section className="container-page py-10 sm:py-14">
      <div className="mx-auto w-full max-w-4xl space-y-14">
        <div>
          <header className="mb-8">
            <h1 className="font-display text-3xl font-bold leading-tight text-forest sm:text-4xl">Recent Karoling</h1>
            <p className="mt-2 max-w-xl text-sm text-ink/70">
              Panoorin ang karoling o ilagay ang password ng may-ari upang ma-access ang dashboard.
            </p>
          </header>
          {ownList}
        </div>

        <PublicGallery />
      </div>
    </section>
  );
}