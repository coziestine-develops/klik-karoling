import { useEffect, useState } from 'react';
import Button from '../components/Button';
import StatusView from '../components/StatusView';
import { useToast } from '../components/Toast';
import { ApiError, callFunction } from '../lib/api';
import { forgetPage, listPages } from '../lib/creatorPages';
import { publicUrlFor } from '../lib/share';

const STATUS_LABEL = {
  expired: 'Nag-expire',
  unpublished: 'Hindi pa tapos',
  active: 'Aktibo',
  paused: 'Naka-pause',
  gone: 'Hindi na available',
  error: 'Hindi ma-check',
  loading: 'Chine-check…',
};

function statusOf(detail) {
  if (!detail || detail.status === 'loading') return 'loading';
  if (detail.status === 'gone' || detail.status === 'error') return detail.status;
  const d = detail.data;
  if (d.expired) return 'expired';
  if (!d.published) return 'unpublished';
  return d.isActive ? 'active' : 'paused';
}

/** Pages created on this device. Their details are read live through the manage API. */
export default function MyPages() {
  const toast = useToast();
  const [pages, setPages] = useState(() => listPages());
  const [details, setDetails] = useState({});

  useEffect(() => {
    let cancelled = false;
    const list = listPages();
    setDetails(Object.fromEntries(list.map((p) => [p.slug, { status: 'loading' }])));
    Promise.all(
      list.map((p) =>
        callFunction('manage-ngaroling', { action: 'get', slug: p.slug, token: p.token })
          .then((data) => [p.slug, { status: 'ok', data }])
          .catch((e) => [p.slug, { status: e instanceof ApiError && e.status === 404 ? 'gone' : 'error' }]),
      ),
    ).then((entries) => {
      if (!cancelled) setDetails(Object.fromEntries(entries));
    });
    return () => { cancelled = true; };
  }, []);

  const copy = async (slug) => {
    try {
      await navigator.clipboard.writeText(publicUrlFor(slug));
      toast('Nakopya na ang link!');
    } catch {
      toast('Hindi makopya. Piliin at kopyahin ang link nang manwal.', 'error');
    }
  };

  const remove = (slug) => {
    if (!window.confirm('Alisin ang pahinang ito sa device na ito? Hindi nito buburahin ang pahina mismo, pero mawawala ang dashboard link dito.')) return;
    forgetPage(slug);
    setPages(listPages());
    toast('Naalis na sa device na ito.');
  };

  if (pages.length === 0) {
    return (
      <StatusView
        icon="fa-gift"
        title="Wala pang pahina dito"
        body="Ang mga ngaroling na gagawin ninyo sa device na ito ay lalabas dito, kasama ang dashboard ng bawat isa."
        action={<Button to="/create">Gumawa ng Karoling</Button>}
      />
    );
  }

  return (
    <section className="container-page py-10 sm:py-14">
      <div className="mx-auto w-full max-w-4xl">
        <header className="mb-8">
          <h1 className="font-display text-3xl font-bold leading-tight text-forest sm:text-4xl">Mga Pahina Ko</h1>
          <p className="mt-2 max-w-xl text-sm text-ink/70">
            Mga ngaroling na ginawa ninyo sa device na ito. Ang status ay kinukuha nang live mula sa server.
          </p>
        </header>

        <ul className="space-y-4">
          {pages.map((p) => {
            const detail = details[p.slug];
            const status = statusOf(detail);
            const data = detail?.status === 'ok' ? detail.data : null;
            return (
              <li key={p.slug} className="rounded-2xl border-2 border-forest bg-white p-5 shadow-card">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg font-bold text-forest">{data?.creatorName || p.creatorName || 'Ngaroling'}</p>
                    <p className="mt-1 text-xs text-ink/60">
                      {STATUS_LABEL[status]}
                      {data && ` · ${data.viewCount.toLocaleString('en-PH')} napanood`}
                      {p.createdAt && ` · ${new Date(p.createdAt).toLocaleDateString('tl-PH', { year: 'numeric', month: 'short', day: 'numeric' })}`}
                    </p>
                    <code className="mt-2 block truncate text-xs text-forest/80">{publicUrlFor(p.slug)}</code>
                  </div>
                  {status === 'gone' && (
                    <p className="text-xs font-medium text-christmas">Hindi na ito ma-access. Maaaring nabura na o mali ang naka-save na link.</p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {status !== 'gone' && (
                    <Button size="sm" to={`/manage/${p.slug}`}>
                      <i className="fa-solid fa-sliders" aria-hidden="true" /> Dashboard
                    </Button>
                  )}
                  <Button size="sm" variant="secondary" to={`/n/${p.slug}`}>
                    <i className="fa-solid fa-eye" aria-hidden="true" /> Silipin
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => copy(p.slug)}>
                    <i className="fa-solid fa-copy" aria-hidden="true" /> Kopyahin ang Link
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => remove(p.slug)}>
                    <i className="fa-solid fa-xmark" aria-hidden="true" /> Alisin sa Device
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
