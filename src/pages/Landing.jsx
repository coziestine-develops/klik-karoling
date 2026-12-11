import { useEffect, useRef } from 'react';
import Button from '../components/Button';
import ChristmasCard from '../components/ChristmasCard';
import videoSrc from '../assets/xmas1.mp4';
import posterSrc from '../assets/caroling-poster.jpg';

const STEPS = [
  {
    title: 'I-upload',
    text: 'I-upload lang ang video ng inyong pangangaroling at ang inyong GCash QR code. Hindi na kailangang gumawa ng account.',
    badge: 'bg-gold text-forest-night',
  },
  {
    title: 'I-generate',
    text: 'Isulat lang ang pangalan ng inyong grupo at ang inyong espesyal na pagbati. Hindi na kailangang gumawa ng account.',
    badge: 'bg-christmas text-white',
  },
  {
    title: 'I-share',
    text: 'I-share lang ang inyong link sa family group chat o ipakita ang inyong QR code. Pagkatapos mapanood ang inyong video, maaari na silang magbigay ng pamasko.',
    badge: 'bg-forest text-gold',
  },
];

/** A polaroid-style preview of a sample caroling video. Download, picture-in-picture, and fullscreen are disabled. */
function PreviewCard() {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;

    // If the browser enters fullscreen anyway (for example by double-clicking the video), leave it right away.
    const exitFullscreen = () => {
      if (document.fullscreenElement === video) document.exitFullscreen?.();
    };
    // iOS Safari uses its own fullscreen event on video elements.
    const exitIosFullscreen = () => video.webkitExitFullscreen?.();

    document.addEventListener('fullscreenchange', exitFullscreen);
    video.addEventListener('webkitbeginfullscreen', exitIosFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', exitFullscreen);
      video.removeEventListener('webkitbeginfullscreen', exitIosFullscreen);
    };
  }, []);

return (
  <div className="relative z-10 mx-auto w-full max-w-[24rem] lg:ml-auto lg:mr-0">
    {/* Gold tape accent */}
    <div
      aria-hidden="true"
      className="absolute -top-3 left-1/2 z-10 h-7 w-24 -translate-x-1/2 -rotate-3 rounded-sm bg-gold/90 shadow-sm"
    />

    <div className="rounded-lg bg-cream p-3 shadow-[8px_8px_0_#F2B632]">
      <div className="relative aspect-video w-full overflow-hidden rounded-md bg-forest-night">
        <video
          ref={videoRef}
          className="h-full w-full object-cover"
          src={videoSrc}
          poster={posterSrc}
          preload="metadata"
          controls
          controlsList="nodownload nofullscreen noplaybackrate"
          disablePictureInPicture
          disableRemotePlayback
          playsInline
          aria-label="Filipino Christmas caroling video"
        />

        {/* Christmas Badge */}
        <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-red-600 px-3 py-1.5 text-xs font-bold text-white shadow-lg">
          <i className="fa-solid fa-music mr-1" aria-hidden="true" />
          Sama-sama sa Caroling!
        </span>
      </div>

      {/* Video Description */}
      <div className="mt-5 px-1">
        <p className="text-xs font-bold uppercase tracking-wider text-amber-600">
          SAYA NG PASKO, HATID NG BAWAT AWIT
        </p>

        <p className="mt-2 text-xl font-extrabold leading-tight text-forest">
          Tara na, mangaroling at magdala ng saya!
        </p>

        <p className="mt-3 text-sm leading-relaxed text-ink/70">
          Mula sa bawat kanto hanggang sa bawat tahanan, buhayin
          ang tradisyong Pinoy na puno ng awitan, tawanan, at
          pagbibigayan. Ibahagi ang inyong virtual caroling video
          at GCash QR code upang maipagpatuloy ang saya ng
          Paskong Pinoy, kahit saan.
        </p>

        {/* Closing Message */}
        <p className="mt-4 border-t border-dashed border-forest/20 pt-3 text-sm font-semibold text-red-600">
          <i className="fa-solid fa-star mr-1" aria-hidden="true" />
          Sa bawat awit, may dalang saya at diwa ng Pasko!
        </p>
      </div>
    </div>
  </div>
  );  
}

function Hero() {
  return (
    <section className="relative overflow-hidden bg-forest text-cream">
      <div className="container-page grid items-center gap-16 pb-24 pt-12 lg:grid-cols-[1.1fr_0.9fr] lg:pt-16">
        <div>
          <h1 className="rise-in mt-8 text-[clamp(2rem,4.5vw,3rem)] font-bold leading-[1.1] tracking-[-0.02em]">
            Ngayong Pasko Kahit online, may <span className="text-gold">pamasko!</span>
          </h1>
          <p className="rise-in-2 mt-6 max-w-xl font-display text-base font-medium leading-relaxed text-cream/85 sm:text-lg">
            Ipakita ang inyong galing sa pagkanta ng mga awiting pamasko! Gumawa ng sarili ninyong virtual na pangangaroling, ibahagi ang link sa inyong pamilya at mga kaibigan, at makatanggap ng pamasko sa pamamagitan ng GCash.
          </p>
          <div className="rise-in-2 mt-9">
            <Button to="/create" size="md">Create a Karoling</Button>
          </div>
          <p className="mt-2 text-xs font-sans text-cream/70">
            I-click lang ang button para makapag-create agad!
          </p>
        </div>

        <PreviewCard />
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section id="paano-ito-gumagana" className="scroll-mt-20 bg-cream py-20">
      <div className="container-page">
        <div className="max-w-xl">
          <p className="text-xs font-bold uppercase tracking-wider text-christmas">Paano ito gumagana</p>
          <h2 className="mt-3 text-lg font-bold leading-[1.2] tracking-[-0.01em] text-forest sm:text-3xl">
            Tatlong Simpleng Hakbang para Makapag-umpisa sa Klik-Karoling.
          </h2>
        </div>

        <div className="relative mt-16">
          {/* Dashed track that joins the three badges on wide screens. */}
          <div
            aria-hidden="true"
            className="absolute left-[16.67%] right-[16.67%] top-8 hidden border-t-2 border-dashed border-forest/35 md:block"
          />

          <ol className="relative grid gap-14 md:grid-cols-3 md:gap-8">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex flex-col items-center text-center">
                <span
                  aria-hidden="true"
                  className={`relative flex h-16 w-16 items-center justify-center rounded-full border-2 border-forest-night text-xl font-bold shadow-[4px_4px_0_#0B2A20] ${step.badge}`}
                >
                  {i + 1}
                </span>
                <span className="sr-only">Hakbang {i + 1}:</span>
                <h3 className="mt-6 text-lg font-bold text-forest">{step.title}</h3>
                <p className="mt-3 max-w-xs text-base font-medium leading-relaxed text-ink/75">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function Tradition() {
  return (
    <section id="tradition" className="bg-christmas py-24">
      <div className="container-page grid items-center gap-14 md:grid-cols-2">
        <div>
          {/* Two lines on every screen size. Each line is kept on one row so the heading never wraps to three lines on phones. */}
          <h2 className="mt-4 font-extrabold leading-tight text-cream text-[clamp(15px,6vw,28px)] sm:text-3xl md:text-4xl lg:text-5xl">
            <span className="block whitespace-nowrap">Tradition na abot</span>
            <span className="block whitespace-nowrap text-gold">ng lahat.</span>
          </h2>
          <p className="mt-6 max-w-lg font-display text-base leading-relaxed text-cream/80 sm:text-lg">
            Ang pangangaroling ay isa sa mga pinakamasayang tradisyon tuwing Pasko sa Pilipinas. Sa pamamagitan ng Klik-Karoling, maibabahagi ninyo ang inyong mga awiting Pamasko sa mga kamag-anak na nasa ibang bansa, mga kapitbahay na malayo man ang tahanan, at mga mahal sa buhay na hindi makadalo sa inyong pagtatanghal. Sa isang pindot, maihahatid ninyo ang saya, pagmamahal, at diwa ng Pasko saan mang panig ng mundo.
          </p>
        </div>

        <div className="flex justify-center md:justify-end">
          <ChristmasCard />
        </div>
      </div>
    </section>
  );
}

export default function Landing() {
  return (
    <div className="relative font-display">
      <Hero />
      <HowItWorks />
      <Tradition />
    </div>
  );
}