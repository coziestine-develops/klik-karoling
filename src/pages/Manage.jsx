import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Button from '../components/Button';
import PasswordInput from '../components/PasswordInput';
import ShareBar from '../components/ShareBar';
import StatusView from '../components/StatusView';
import { useToast } from '../components/Toast';
import { ApiError, callFunction } from '../lib/api';
import { publicUrlFor } from '../lib/share';
import { forgetPage, tokenFor } from '../lib/creatorPages';
import { LIMITS } from '../config';
import { cleanText } from '../lib/validation';

/** The manage token lives in the URL fragment (#k=...), so it is not sent to the server as part of the path. */
function readTokenFromHash() {
  return new URLSearchParams(window.location.hash.slice(1)).get('k') || '';
}

/** Starting credentials: the link's token first, then this device's saved token. Null means ask for the password. */
function initialAuth(slug) {
  const token = readTokenFromHash() || tokenFor(slug);
  return token ? { token } : null;
}

function Stat({ label, value }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-card">
      <p className="text-xs font-semibold uppercase tracking-wider text-ink/60">{label}</p>
      <p className="mt-2 font-display text-2xl font-bold text-forest">{value}</p>
    </div>
  );
}

export default function Manage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  // Credentials are either { token } (saved on this device) or { password } (typed by the owner).
  const [auth, setAuth] = useState(() => initialAuth(slug));
  const [status, setStatus] = useState('loading'); // loading | ready | locked | error
  const [errorText, setErrorText] = useState('');
  const [page, setPage] = useState(null);
  const [name, setName] = useState('');
  const [greeting, setGreeting] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [unlockPassword, setUnlockPassword] = useState('');
  const [unlockError, setUnlockError] = useState('');

  useEffect(() => {
    // Remove the token from the address bar so it is not left in history or on screen.
    // Keep router state (history.state) intact so the back button and navigation keep working.
    if (window.location.hash) {
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    }
    if (!auth) {
      setStatus('locked');
      return undefined;
    }

    let cancelled = false;
    setStatus('loading');
    callFunction('manage-ngaroling', { action: 'get', slug, ...auth })
      .then((data) => {
        if (cancelled) return;
        setPage(data);
        setName(data.creatorName);
        setGreeting(data.greeting ?? '');
        setStatus('ready');
      })
      .catch((e) => {
        if (cancelled) return;
        if (e instanceof ApiError && e.status === 404) {
          // Wrong token or password. Ask for the password instead of showing a dead end.
          setUnlockError(auth.password
            ? 'Mali ang password. Subukan muli.'
            : 'Hindi tugma ang link ng dashboard sa device na ito. Ilagay ang password ng page.');
          setAuth(null);
          return;
        }
        setErrorText(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.');
        setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [slug, auth]);

  const unlock = (e) => {
    e.preventDefault();
    if (!unlockPassword) {
      setUnlockError('Ilagay ang password ng page.');
      return;
    }
    setUnlockError('');
    setAuth({ password: unlockPassword });
  };

  const goBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/create');
    }
  };

  const save = async (e) => {
    e.preventDefault();
    const cleanName = cleanText(name, LIMITS.nameChars);
    if (!cleanName) {
      setFormError('Please enter the creator or group name.');
      return;
    }
    setFormError('');
    setSaving(true);
    try {
      const data = await callFunction('manage-ngaroling', {
        action: 'update',
        slug,
        ...auth,
        creatorName: cleanName,
        greeting: cleanText(greeting, LIMITS.greetingChars),
      });
      setPage(data);
      setName(data.creatorName);
      setGreeting(data.greeting ?? '');
      toast('Changes saved.');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const togglePage = async () => {
    const next = !page.isActive;
    setToggling(true);
    try {
      const data = await callFunction('manage-ngaroling', { action: 'update', slug, ...auth, isActive: next });
      setPage(data);
      toast(next ? 'The ngaroling page is active again.' : 'The ngaroling page is paused.');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.', 'error');
    } finally {
      setToggling(false);
    }
  };

  const toggleListed = async () => {
    const next = !page.isListed;
    setToggling(true);
    try {
      const data = await callFunction('manage-ngaroling', {
        action: 'update',
        slug,
        ...auth,
        isListed: next,
      });
      setPage(data);
      toast(next ? 'Idinagdag ang page sa Gallery.' : 'Inalis ang page sa Gallery.');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.', 'error');
    } finally {
      setToggling(false);
    }
  };

  const deletePage = async () => {
    if (!window.confirm('Burahin nang tuluyan ang page na ito? Made-delete ang video, QR code, at link. Hindi na ito mababawi.')) return;
    setDeleting(true);
    try {
      await callFunction('manage-ngaroling', { action: 'delete', slug, ...auth });
      forgetPage(slug);
      toast('The karoling page is deleted.');
      navigate('/my', { replace: true });
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.', 'error');
      setDeleting(false);
    }
  };

  if (status === 'loading') return <StatusView loading title="Opening the dashboard…" />;

  if (status === 'locked') {
    return (
      <section className="container-page py-10 sm:py-14">
        <div className="mx-auto w-full max-w-md rounded-3xl border-2 border-forest bg-white p-6 text-center shadow-card sm:p-8">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gold/20 text-forest">
            <i className="fa-solid fa-lock text-xl" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-bold text-forest">Buksan ang Dashboard</h1>
          <p className="mt-2 text-sm text-ink/70">Ilagay ang password na ginawa ninyo noong gumawa ng ngaroling.</p>
          <form onSubmit={unlock} noValidate className="mt-6 space-y-4 text-left">
            <label className="flex min-w-0 flex-col gap-1.5">
              <span className="text-sm font-semibold text-ink">Password</span>
              <PasswordInput
                className="field py-2.5"
                value={unlockPassword}
                maxLength={72}
                autoComplete="current-password"
                onChange={(e) => {
                  setUnlockPassword(e.target.value);
                  if (unlockError) setUnlockError('');
                }}
                aria-invalid={!!unlockError}
                aria-describedby={unlockError ? 'unlock-error' : undefined}
              />
            </label>
            {unlockError && (
              <p id="unlock-error" role="alert" className="text-xs font-medium text-christmas">{unlockError}</p>
            )}
            <Button type="submit" fullWidth>Buksan</Button>
          </form>
        </div>
      </section>
    );
  }

  if (status === 'error') {
    return (
      <StatusView
        tone="error"
        icon="fa-triangle-exclamation"
        title="May naganap na problema"
        body={errorText || 'Hindi namin mabuksan ang dashboard ngayon. Subukan ulit sa ilang sandali.'}
        action={<Button onClick={() => window.location.reload()}>Try Again</Button>}
      />
    );
  }

  const statusLabel = page.expired
    ? 'Expired'
    : !page.published
      ? 'Not finished'
      : page.isActive
        ? 'Active'
        : 'Paused';

  const toggleHint = page.expired
    ? 'Nag-expire na ang page na ito, kaya hindi na ito pwedeng i-activate.'
    : !page.published
      ? 'Hindi pa tapos ang upload para sa page na ito.'
      : page.isActive
        ? 'Kapag naka-pause, hindi makikita ng mga manonood ang page hanggang i-resume mo ito.'
        : 'Kapag na-resume mo, makikita na ulit ng mga manonood ang page.';

  const toggleBlocked = !page.isActive && (!page.published || page.expired);
  const publicUrl = publicUrlFor(page.slug);

  return (
    <section className="container-page py-8 sm:py-10 md:py-14 lg:py-16">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <div className="flex justify-start">
          <Button variant="secondary" onClick={goBack}>
            <i className="fa-solid fa-arrow-left mr-2" aria-hidden="true" />
            Back
          </Button>
        </div>

        <header className="text-center">
          <h1 className="font-display text-3xl font-bold leading-tight tracking-[-0.02em] text-forest sm:text-4xl lg:text-5xl">
            I-manage ang Inyong Karoling
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink/75">
            Baguhin ang pangalan o pagbati, o i-pause muna ang page pansamantala.
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-3">
          <Stat label="Views" value={page.viewCount.toLocaleString('en-PH')} />
          <Stat label="Status" value={statusLabel} />
          <Stat
            label="Created"
            value={new Date(page.createdAt).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' })}
          />
        </div>

        <form onSubmit={save} noValidate className="space-y-5 rounded-2xl border-2 border-forest bg-white p-5 shadow-card sm:p-6">
          <h2 className="font-display text-lg font-bold text-forest">Detalye ng Page</h2>

          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="text-xs font-semibold text-ink sm:text-sm">Creator Name</span>
            <input
              className="field py-2.5"
              value={name}
              maxLength={LIMITS.nameChars}
              onChange={(e) => {
                setName(e.target.value);
                if (formError) setFormError('');
              }}
              aria-invalid={!!formError}
            />
          </label>

          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="text-xs font-semibold text-ink sm:text-sm">Greeting Message</span>
            <textarea
              className="field min-h-[96px] resize-y py-2.5"
              rows={3}
              value={greeting}
              maxLength={LIMITS.greetingChars}
              onChange={(e) => setGreeting(e.target.value)}
            />
            <span className="text-[11px] text-ink/60">Leave blank to use the default greeting.</span>
          </label>

          {formError && <p role="alert" className="text-xs font-medium text-christmas">{formError}</p>}

          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save the changes'}
            </Button>
          </div>
        </form>

        <div className="flex flex-col gap-4 rounded-2xl border-2 border-forest bg-white p-5 shadow-card sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-forest">
              {page.isActive ? 'I-pause ang Page' : 'I-resume ang Page'}
            </h2>
            <p className="mt-1 text-sm text-ink/70">{toggleHint}</p>
          </div>

          <div className="flex flex-col gap-4 rounded-2xl border-2 border-forest bg-white p-5 shadow-card sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-forest">Ipakita sa Gallery</h2>
              <p className="mt-1 text-sm text-ink/70">
                {page.isListed
                  ? 'Makikita ang page na ito sa public Gallery.'
                  : 'Panatilihing pribado ang page sa public Gallery.'}
              </p>
            </div>
            <Button
              variant={page.isListed ? 'secondary' : 'gold'}
              onClick={toggleListed}
              disabled={toggling || !page.published || page.expired}
              className="shrink-0"
            >
              {page.isListed ? 'Alisin sa Gallery' : 'Ilista sa Gallery'}
            </Button>
          </div>
          <Button
            variant={page.isActive ? 'secondary' : 'gold'}
            onClick={togglePage}
            disabled={toggling || toggleBlocked}
            className="shrink-0"
          >
            {page.isActive ? 'Pause' : 'Resume'}
          </Button>
        </div>

        <div className="space-y-4 rounded-2xl border-2 border-forest bg-white p-5 shadow-card sm:p-6">
          <h2 className="font-display text-lg font-bold text-forest">Link ng Page</h2>
          <code className="block break-all rounded-xl bg-cream px-4 py-3 text-sm text-forest">{publicUrl}</code>
          <ShareBar url={publicUrl} />
        </div>

        <div className="flex flex-col gap-4 rounded-2xl border-2 border-christmas bg-white p-5 shadow-card sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-christmas">Burahin ang Karoling</h2>
            <p className="mt-1 text-sm text-ink/70">
              The video, QR code, and link have been permanently deleted from the system. Hindi na maaaring ma-restore or ma-recover ang mga ito.
            </p>
          </div>
          <Button variant="primary" onClick={deletePage} disabled={deleting} className="shrink-0">
            <i className="fa-solid fa-trash mr-2" aria-hidden="true" />
            {deleting ? 'Deleting…' : 'Delete'}
          </Button>
        </div>
      </div>
    </section>
  );
}