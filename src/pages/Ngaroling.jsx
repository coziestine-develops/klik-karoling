import { useCallback, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import Button from '../components/Button';
import GiftPopup from '../components/GiftPopup';
import StatusView from '../components/StatusView';
import { BellMark, Snowfall } from '../components/Decorations';
import { useNgaroling } from '../hooks/useNgaroling';
import { callFunction } from '../lib/api';

/** Public caroling page. The gift popup opens only after the video's ended event fires. */
export default function Ngaroling() {
  const { slug } = useParams();
  const { status, data } = useNgaroling(slug);
  const videoRef = useRef(null);
  const countedRef = useRef(false);
  const [giftOpen, setGiftOpen] = useState(false);
  const [liveViews, setLiveViews] = useState(null);

  // Counts one play from the start. Pause and resume do not count, but each replay from the start does.
  const onPlay = useCallback(() => {
    const video = videoRef.current;
    if (!video || countedRef.current || video.currentTime > 2) return;
    countedRef.current = true;
    callFunction('record-view', { slug })
      .then((res) => setLiveViews(res.viewCount))
      .catch(() => {});
  }, [slug]);

  const onEnded = useCallback(() => {
    countedRef.current = false;
    setGiftOpen(true);
  }, []);
  const closeGift = useCallback(() => setGiftOpen(false), []);
  const replay = useCallback(() => {
    setGiftOpen(false);
    const video = videoRef.current;
    if (video) {
      countedRef.current = false;
      video.currentTime = 0;
      video.play().catch(() => {});
    }
  }, []);

  const shell = (children) => (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-forest-night text-cream">
      <Snowfall count={30} />
      <header className="relative z-10 container-page flex items-center justify-between py-5">
        <Link to="/" className="flex items-center gap-2.5">
          <BellMark className="h-8 w-8" />
          <span className="font-display text-base font-bold">Virtual Ngaroling</span>
        </Link>
      </header>
      <main className="relative z-10 flex-1 pb-16">{children}</main>
    </div>
  );

  if (status === 'loading') {
    return shell(
      <div className="container-page flex min-h-[60vh] items-center justify-center">
        <p className="text-lg text-cream/80" role="status">
          <i className="fa-solid fa-spinner fa-spin mr-3" aria-hidden="true" />
          Nilo-load ang ngaroling…
        </p>
      </div>,
    );
  }

  if (status === 'missing' || status === 'error') {
    return shell(
      <StatusView
        tone={status === 'error' ? 'error' : 'default'}
        icon="fa-link-slash"
        title={status === 'missing' ? 'Hindi na available ang ngaroling na ito' : 'May naganap na problema'}
        body={status === 'missing'
          ? 'Maaaring mali ang link, o natapos na ang panahon nito.'
          : 'Subukan muling i-refresh ang pahina.'}
        action={<Button to="/create" variant="light">Gumawa ng Sarili Ninyo</Button>}
      />,
    );
  }

  const views = liveViews ?? data.viewCount ?? 0;

  return shell(
    <div className="container-page max-w-4xl">
      <div className="text-center">
        <p className="text-base font-semibold text-gold">{data.creatorName}</p>
        <h1 className="mt-3 text-3xl font-extrabold leading-tight sm:text-5xl">Maligayang Pasko mula kay {data.creatorName}</h1>
        {data.greeting && (
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-cream/85">{data.greeting}</p>
        )}
      </div>

      <div className="mt-10 overflow-hidden rounded-3xl border border-gold/25 bg-black shadow-card">
        <video
          ref={videoRef}
          src={data.videoUrl}
          controls
          playsInline
          preload="metadata"
          onPlay={onPlay}
          onEnded={onEnded}
          className="aspect-video w-full"
          aria-label="Video ng caroling"
        />
      </div>

      <div className="mt-6 flex flex-col items-center gap-3 text-center">
        <Button variant="light" onClick={replay}>
          <i className="fa-solid fa-rotate-left" aria-hidden="true" />
          Panoorin Muli
        </Button>
        <p className="text-sm font-medium text-gold">
          {views === 0
            ? 'Maging unang manonood ng ngaroling na ito.'
            : `Napanood na ng ${views.toLocaleString('en-PH')} beses.`}
        </p>
        <p className="text-sm text-cream/60">Kapag natapos ang video, may maaari kang ibigay na pamasko kung gusto mo.</p>
      </div>

      <GiftPopup
        open={giftOpen}
        qrUrl={data.qrUrl}
        creatorName={data.creatorName}
        onClose={closeGift}
        onReplay={replay}
      />
    </div>,
  );
}
