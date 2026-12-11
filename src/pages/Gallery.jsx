import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/Button';
import { ApiError, callFunction } from '../lib/api';

function GalleryCard({ item }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border-2 border-forest bg-white shadow-card">
      <video
        className="aspect-video w-full bg-forest-night object-cover"
        src={item.videoUrl}
        preload="metadata"
        controls
        controlsList="nodownload"
        playsInline
        aria-label={`Video ng ${item.creatorName}`}
      />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="font-display text-lg font-bold text-forest">{item.creatorName}</h3>
        {item.greeting && <p className="line-clamp-3 text-sm text-ink/70">{item.greeting}</p>}
        <div className="mt-auto flex items-center justify-between pt-2 text-xs text-ink/60">
          <span>{item.viewCount} views</span>
          <Link to={`/n/${item.slug}`} className="font-semibold text-christmas hover:underline">
            Buksan ang page
          </Link>
        </div>
      </div>
    </article>
  );
}

/** Public gallery of karolings whose creators chose to list them. Shown inside the Recent Karoling page. */
export default function PublicGallery() {
  const [items, setItems] = useState(null); // null while loading
  const [nextBefore, setNextBefore] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const fetchPage = useCallback(
    (before) => callFunction('gallery-ngarolings', {}, 'GET', before ? { before } : undefined),
    [],
  );

  useEffect(() => {
    let cancelled = false;
    fetchPage()
      .then((data) => {
        if (cancelled) return;
        setItems(data.items);
        setNextBefore(data.nextBefore);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e instanceof ApiError ? e.message : 'Hindi namin ma-load ang gallery. Subukan muli.');
        setItems([]);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchPage]);

  const loadMore = async () => {
    setLoadingMore(true);
    setError('');
    try {
      const data = await fetchPage(nextBefore);
      setItems((prev) => [...(prev ?? []), ...data.items]);
      setNextBefore(data.nextBefore);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Hindi namin ma-load ang iba pa. Subukan muli.');
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <section aria-labelledby="gallery-heading">
      <header className="mb-6">
        <h2 id="gallery-heading" className="font-display text-2xl font-bold leading-tight text-forest sm:text-3xl">
          Gallery ng Klik-Karoling
        </h2>
        <p className="mt-2 text-sm text-ink/70">
          Mga karoling na pinili ng kanilang may-ari na ipakita rito. Panoorin at ibahagi ang inyong pamasko!
        </p>
      </header>

      {items === null && <p className="text-sm text-ink/70">Kinukuha ang mga karoling…</p>}

      {error && <p className="mb-6 text-sm font-semibold text-red-600">{error}</p>}

      {items && items.length === 0 && !error && (
        <div className="rounded-2xl border-2 border-dashed border-forest/30 bg-white p-8 text-center">
          <p className="font-display text-lg font-bold text-forest">Wala pang karoling dito.</p>
          <p className="mt-2 text-sm text-ink/70">Ilista ang inyong karoling sa Gallery mula sa inyong dashboard.</p>
        </div>
      )}

      {items && items.length > 0 && (
        <>
          <ul className="grid gap-6 sm:grid-cols-2">
            {items.map((item) => (
              <li key={item.slug}>
                <GalleryCard item={item} />
              </li>
            ))}
          </ul>
          {nextBefore && (
            <div className="mt-8 flex justify-center">
              <Button variant="secondary" onClick={loadMore} disabled={loadingMore}>
                {loadingMore ? 'Naglo-load…' : 'Ipakita pa'}
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}