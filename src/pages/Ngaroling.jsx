import { useCallback, useRef, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import Button from '../components/Button';
import GiftPopup from '../components/GiftPopup';
import StatusView from '../components/StatusView';
import { BellMark } from '../components/Decorations';
import { useNgaroling } from '../hooks/useNgaroling';
import { callFunction } from '../lib/api';

/** Public caroling page. The gift popup opens only after the video's ended event fires. */
export default function Ngaroling() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { status, data } = useNgaroling(slug);
  const videoRef = useRef(null);
  const countedRef = useRef(false);
  const [giftOpen, setGiftOpen] = useState(false);
  const [liveViews, setLiveViews] = useState(null);
  // 'ok' while the video plays. 'no-picture' when the browser loads sound but no image (for example HEVC video
  // without a decoder). 'error' when the browser cannot read the file at all.
  const [playback, setPlayback] = useState('ok');
  // Video format read from its metadata. Defaults to landscape until the metadata loads.
  const [format, setFormat] = useState({ ratio: '16 / 9', portrait: false });

  const goBack = useCallback(() => {
    if (window.history.length > 1) navigate(-1);
    else navigate('/');
  }, [navigate]);

  const onLoadedMetadata = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.videoWidth === 0) {
      setPlayback('no-picture');
      return;
    }
    setFormat({
      ratio: `${video.videoWidth} / ${video.videoHeight}`,
      portrait: video.videoHeight > video.videoWidth,
    });
  }, []);
  const onVideoError = useCallback(() => setPlayback('error'), []);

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
      <header className="relative z-10 container-page flex items-center justify-between px-4 py-4 sm:px-6 sm:py-5">
        <Link to="/" className="flex items-center gap-2">
          <BellMark className="h-7 w-7 sm:h-8 sm:w-8" />
          <span className="whitespace-nowrap font-display text-sm font-extrabold tracking-tight">KLIK-KAROLING</span>
        </Link>
      </header>
      <main className="relative z-10 flex-1 pb-12 sm:pb-16">{children}</main>
    </div>
  );

  if (status === 'loading') {
    return shell(
      <div className="container-page flex min-h-[60vh] items-center justify-center px-4">
        <p className="text-lg text-cream/80" role="status">
          <i className="fa-solid fa-spinner fa-spin mr-3" aria-hidden="true" />
          Loading karoling…
        </p>
      </div>,
    );
  }

  if (status === 'missing' || status === 'error') {
    return shell(
      <div className="px-4">
        <StatusView
          tone={status === 'error' ? 'error' : 'default'}
          icon="fa-link-slash"
          title={status === 'missing' ? 'Hindi na available ang ngaroling na ito' : 'May naganap na problema'}
          body={status === 'missing'
            ? 'Maaaring mali ang link, o natapos na ang panahon nito.'
            : 'Subukan muling i-refresh ang pahina.'}
          action={<Button to="/create" variant="light">Create Your Own</Button>}
        />
      </div>,
    );
  }

  const views = liveViews ?? data.viewCount ?? 0;

  // Portrait: fixed height, width follows the video's ratio and is centered.
  // Landscape: full width, height follows the video's ratio.
  const videoClass = format.portrait
    ? 'mx-auto block h-[75vh] w-auto max-w-full'
    : 'block h-auto w-full';

  return shell(
    <div className="mx-auto w-full max-w-4xl">
      {/* Back button */}
      <div className="px-4 sm:px-6">
        <Button variant="christmas" onClick={goBack} className="px-4 py-2 text-sm">
          <i className="fa-solid fa-arrow-left mr-2" aria-hidden="true" />
          Back
        </Button>
      </div>

      {/* Heading: font scales with screen width so it stays on two lines on phones */}
      <div className="mt-4 px-4 text-center sm:mt-6 sm:px-6">
        <h1 className="font-extrabold leading-tight text-[clamp(22px,6.5vw,36px)] lg:text-4xl">
          <span className="block whitespace-nowrap">Maligayang Pasko</span>
          <span className="block break-words">from {data.creatorName}!</span>
        </h1>
        {data.greeting && (
          <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-cream/85 sm:mt-5 sm:text-lg">
            {data.greeting}
          </p>
        )}
      </div>

      {/* Video: gold border on all screen sizes. Layout follows the video's orientation */}
      <div className="mt-6 sm:mt-10 sm:px-6">
        {playback === 'ok' ? (
          <div className="overflow-hidden rounded-3xl border-2 border-gold/40 bg-black shadow-card">
            <video
              ref={videoRef}
              src={data.videoUrl}
              controls
              controlsList="nodownload noplaybackrate"
              disablePictureInPicture
              playsInline
              preload="metadata"
              onLoadedMetadata={onLoadedMetadata}
              onError={onVideoError}
              onPlay={onPlay}
              onEnded={onEnded}
              className={videoClass}
              style={{ aspectRatio: format.ratio }}
              aria-label="Video ng caroling"
            />
          </div>
        ) : (
          <div
            role="alert"
            className="mx-4 rounded-3xl border border-gold/40 bg-forest/60 p-6 text-center shadow-card sm:mx-0 sm:p-8"
          >
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gold/15 text-gold">
              <i className="fa-solid fa-film text-xl" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-cream sm:text-xl">Hindi maipakita ang video sa browser na ito</h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-cream/80">
              {playback === 'no-picture'
                ? 'Tunog lang ang naririnig sa browser na ito. Kadalasan ito sa video mula sa iPhone (HEVC). Subukang buksan sa Safari, o sa ibang device.'
                : 'Hindi mabasa ng browser na ito ang video. Subukang buksan sa ibang browser o device.'}
            </p>
            <div className="mt-6">
              <Button variant="light" onClick={() => setGiftOpen(true)} className="w-full sm:w-auto">
                <i className="fa-solid fa-gift mr-2" aria-hidden="true" />
                Send a Gift
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Actions and status text */}
      <div className="mt-5 flex flex-col items-center gap-3 px-4 text-center sm:mt-6 sm:px-6">
        {playback === 'ok' && (
          <Button variant="light" onClick={replay} className="w-full sm:w-auto">
            <i className="fa-solid fa-rotate-left mr-2" aria-hidden="true" />
            Watch Again
          </Button>
        )}
        <p className="text-sm font-medium text-gold">
          {views === 0
            ? 'Maging first viewer ng karoling na ito!'
            : `Napanood na ng ${views.toLocaleString('en-PH')} beses ang karoling na ito.`}
        </p>
        <p className="text-sm text-cream/60">
          Kapag natapos ang video, pwede kang mag-send ng pamasko kung gusto mo.
        </p>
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