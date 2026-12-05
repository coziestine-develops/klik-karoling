import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import Button from '../components/Button';
import ShareBar from '../components/ShareBar';
import StatusView from '../components/StatusView';
import { useToast } from '../components/Toast';
import { ApiError, callFunction } from '../lib/api';
import { publicUrlFor } from '../lib/share';
import { tokenFor } from '../lib/creatorPages';
import { LIMITS } from '../config';
import { cleanText } from '../lib/validation';

/** The manage token lives in the URL fragment (#k=...), so it is not sent to the server as part of the path. */
function readTokenFromHash() {
  return new URLSearchParams(window.location.hash.slice(1)).get('k') || '';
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
  const toast = useToast();
  // Token from the link (#k=...) first, then from this device's saved pages.
  const [token] = useState(() => readTokenFromHash() || tokenFor(slug));
  const [status, setStatus] = useState('loading'); // loading | ready | invalid | error
  const [page, setPage] = useState(null);
  const [name, setName] = useState('');
  const [greeting, setGreeting] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    // Remove the token from the address bar so it is not left in history or on screen.
    // Keep router state (history.state) intact so the back button and navigation keep working.
    if (window.location.hash) {
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    }
    if (!token) {
      setStatus('invalid');
      return undefined;
    }

    let cancelled = false;
    callFunction('manage-ngaroling', { action: 'get', slug, token })
      .then((data) => {
        if (cancelled) return;
        setPage(data);
        setName(data.creatorName);
        setGreeting(data.greeting ?? '');
        setStatus('ready');
      })
      .catch((e) => {
        if (cancelled) return;
        setStatus(e instanceof ApiError && e.status === 404 ? 'invalid' : 'error');
      });
    return () => {
      cancelled = true;
    };
  }, [slug, token]);

  const save = async (e) => {
    e.preventDefault();
    const cleanName = cleanText(name, LIMITS.nameChars);
    if (!cleanName) {
      setFormError('Pakilagay ang pangalan ng creator o grupo.');
      return;
    }
    setFormError('');
    setSaving(true);
    try {
      const data = await callFunction('manage-ngaroling', {
        action: 'update',
        slug,
        token,
        creatorName: cleanName,
        greeting: cleanText(greeting, LIMITS.greetingChars),
      });
      setPage(data);
      setName(data.creatorName);
      setGreeting(data.greeting ?? '');
      toast('Na-save ang mga pagbabago.');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'May naganap na problema. Subukan muli.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const togglePage = async () => {
    const next = !page.isActive;
    setToggling(true);
    try {
      const data = await callFunction('manage-ngaroling', { action: 'update', slug, token, isActive: next });
      setPage(data);
      toast(next ? 'Aktibo na ulit ang ngaroling.' : 'Naka-pause na ang ngaroling.');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'May naganap na problema. Subukan muli.', 'error');
    } finally {
      setToggling(false);
    }
  };

  if (status === 'loading') return <StatusView loading title="Binubuksan ang dashboard…" />;

  if (status === 'invalid') {
    return (
      <StatusView
        icon="fa-link-slash"
        title="Hindi namin mahanap ang dashboard na ito"
        body="Buksan ito sa device kung saan ginawa ang ngaroling, o gamitin ang kumpletong link ng dashboard."
        action={<Button to="/create">Gumawa ng Bago</Button>}
      />
    );
  }

  if (status === 'error') {
    return (
      <StatusView
        tone="error"
        icon="fa-triangle-exclamation"
        title="May naganap na problema"
        body="Hindi namin mabuksan ang dashboard ngayon. Subukan muli sa ilang sandali."
        action={<Button onClick={() => window.location.reload()}>Subukan Muli</Button>}
      />
    );
  }

  const statusLabel = page.expired
    ? 'Nag-expire'
    : !page.published
      ? 'Hindi pa tapos'
      : page.isActive
        ? 'Aktibo'
        : 'Naka-pause';

  const toggleHint = page.expired
    ? 'Nag-expire na ang pahinang ito, kaya hindi na ito maaaring i-activate.'
    : !page.published
      ? 'Hindi pa tapos ang pag-upload ng pahinang ito.'
      : page.isActive
        ? 'Kapag naka-pause, hindi na makikita ng mga manonood ang pahina hanggang ituloy ninyo ito.'
        : 'Kapag itinuloy ninyo, muling makikita ng mga manonood ang pahina.';

  const toggleBlocked = !page.isActive && (!page.published || page.expired);
  const publicUrl = publicUrlFor(page.slug);

  return (
    <section className="container-page py-8 sm:py-10 md:py-14">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <header className="text-center">
          <h1 className="font-display text-3xl font-bold leading-tight tracking-[-0.02em] text-forest sm:text-4xl">
            Pamahalaan ang Inyong Ngaroling
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink/75">
            Baguhin ang pangalan o pagbati, o pansamantalang i-pause ang pahina.
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-3">
          <Stat label="Napanood" value={page.viewCount.toLocaleString('en-PH')} />
          <Stat label="Katayuan" value={statusLabel} />
          <Stat
            label="Nalikha"
            value={new Date(page.createdAt).toLocaleDateString('tl-PH', { year: 'numeric', month: 'short', day: 'numeric' })}
          />
        </div>

        <form onSubmit={save} noValidate className="space-y-5 rounded-2xl border-2 border-forest bg-white p-5 shadow-card sm:p-6">
          <h2 className="font-display text-lg font-bold text-forest">Impormasyon ng Pahina</h2>

          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="text-xs font-semibold text-ink sm:text-sm">Pangalan ng Creator / Grupo</span>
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
            <span className="text-xs font-semibold text-ink sm:text-sm">Pamaskong pagbati</span>
            <textarea
              className="field min-h-[96px] resize-y py-2.5"
              rows={3}
              value={greeting}
              maxLength={LIMITS.greetingChars}
              onChange={(e) => setGreeting(e.target.value)}
            />
            <span className="text-[11px] text-ink/60">Iwanan ang kahon para sa default na pagbati.</span>
          </label>

          {formError && <p role="alert" className="text-xs font-medium text-christmas">{formError}</p>}

          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              {saving ? 'Sine-save…' : 'I-save ang mga Pagbabago'}
            </Button>
          </div>
        </form>

        <div className="flex flex-col gap-4 rounded-2xl border-2 border-forest bg-white p-5 shadow-card sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-forest">
              {page.isActive ? 'I-pause ang Pahina' : 'Ituloy ang Pahina'}
            </h2>
            <p className="mt-1 text-sm text-ink/70">{toggleHint}</p>
          </div>
          <Button
            variant={page.isActive ? 'secondary' : 'gold'}
            onClick={togglePage}
            disabled={toggling || toggleBlocked}
            className="shrink-0"
          >
            {page.isActive ? 'I-pause' : 'Ituloy'}
          </Button>
        </div>

        <div className="space-y-4 rounded-2xl border-2 border-forest bg-white p-5 shadow-card sm:p-6">
          <h2 className="font-display text-lg font-bold text-forest">Link ng Pahina</h2>
          <code className="block break-all rounded-xl bg-cream px-4 py-3 text-sm text-forest">{publicUrl}</code>
          <ShareBar url={publicUrl} />
        </div>
      </div>
    </section>
  );
}
