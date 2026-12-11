import { useLocation, useParams } from 'react-router-dom';
import Button from '../components/Button';
import QRPanel from '../components/QRPanel';
import ShareBar from '../components/ShareBar';
import StatusView from '../components/StatusView';
import { BellMark } from '../components/Decorations';
import { useNgaroling } from '../hooks/useNgaroling';
import { publicUrlFor } from '../lib/share';
import { tokenFor } from '../lib/creatorPages';

export default function Success() {
  const { slug } = useParams();
  // Right after creation the token is in navigation state. On a reload it comes from this device's saved pages.
  const manageToken = useLocation().state?.manageToken || tokenFor(slug);
  const { status, data } = useNgaroling(slug);

  if (status === 'loading') return <StatusView loading title="Loading…" />;

  if (status === 'missing') {
    return (
      <StatusView
        icon="fa-link-slash"
        title="Hindi namin ma-find ang link na ito"
        body="Maaaring mali ang link, o hindi pa tapos ang upload. Gumawa ng bagong ngaroling kung kailangan."
        action={<Button to="/create">Create New</Button>}
      />
    );
  }

  if (status === 'error') {
    return (
      <StatusView
        tone="error"
        icon="fa-triangle-exclamation"
        title="May naganap na problema"
        body="Hindi namin ma-display ang inyong link ngayon. Subukan ulit in a few moments."
        action={<Button onClick={() => window.location.reload()}>Try Again</Button>}
      />
    );
  }

  const publicUrl = publicUrlFor(data.slug);

  return (
    <section className="container-page w-full max-w-full overflow-x-hidden px-4 py-10 sm:px-6 md:py-16">
      {/* Header */}
      <div className="flex flex-col items-center text-center">
        <BellMark className="h-14 w-14 sm:h-16 sm:w-16" />
       <h1 className="mt-5 text-[24px] font-extrabold leading-tight text-forest sm:text-2xl md:text-4xl lg:text-5xl">
          <span className="block whitespace-nowrap">Handa na ang iyong</span>
          <span className="block whitespace-nowrap">Klik-Karoling!</span>
        </h1>
        <p className="mt-4 max-w-2xl text-base text-ink/75 sm:text-lg">
          Successfully created na ang iyong Virtual Karoling! I-share ang iyong link sa mga kaibigan at pamilya upang sama-sama ninyong maipagdiwang ang saya at diwa ng Pasko.
        </p>
      </div>

      {/* min-w-0 lets grid children shrink below their content width, preventing overflow on mobile */}
      <div className="mt-8 grid grid-cols-1 gap-6 md:mt-12 lg:grid-cols-[1.25fr_0.75fr] lg:gap-10">
        <div className="min-w-0 space-y-6">
          {/* Link card */}
          <div className="w-full min-w-0 rounded-3xl bg-white p-5 shadow-card sm:p-9">
            <h2 className="text-lg font-bold text-forest sm:text-xl">Link ng inyong karoling</h2>
            <p className="mt-2 text-sm text-ink/65">
              Kahit sino na may link na ito ay pwedeng manood ng inyong karoling.
            </p>
            <code className="mt-4 block w-full break-all rounded-xl bg-cream px-4 py-3 text-xs text-forest sm:text-sm">
              {publicUrl}
            </code>
            <div className="mt-5 w-full sm:mt-6">
              <ShareBar url={publicUrl} />
            </div>
          </div>

          {/* Dashboard card */}
          {manageToken && (
            <div className="w-full min-w-0 rounded-3xl border-2 border-gold bg-gold/10 p-5 sm:p-9">
              <h2 className="text-lg font-bold text-forest sm:text-xl">Dashboard ng inyong ngaroling</h2>
              <p className="mt-2 text-sm text-ink/75">
                Gamitin ang dashboard para baguhin ang pangalan at pagbati, i-pause ang pahina, o tingnan ang bilang ng nanood.
                Naka-save ang pahinang ito sa device na ito. Sa ibang device, ilagay lang ang password na ginawa ninyo sa dashboard.
              </p>
              <div className="mt-5">
                <Button
                  to={`/manage/${data.slug}#k=${manageToken}`}
                  variant="secondary"
                  className="w-full sm:w-auto"
                >
                  <i className="fa-solid fa-sliders mr-2" aria-hidden="true" />
                  Open Dashboard
                </Button>
              </div>
            </div>
          )}

          {/* Action buttons: stacked full-width on mobile, inline on larger screens */}
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button to={`/n/${data.slug}`} className="w-full sm:w-auto">
              <i className="fa-solid fa-eye mr-2" aria-hidden="true" />
              View
            </Button>
            <Button to="/create" variant="secondary" className="w-full sm:w-auto">
              <i className="fa-solid fa-plus mr-2" aria-hidden="true" />
              Make another one
            </Button>
          </div>
        </div>

        {/* QR panel: constrained so it never exceeds the screen width */}
        <div className="w-full min-w-0">
          <QRPanel
            url={publicUrl}
            filename={`virtual-karoling-${data.slug}.png`}
            caption="I-scan ito para mabuksan ang inyong ngaroling. Hindi ito ang GCash QR code."
            className="w-full"
          />
        </div>
      </div>
    </section>
  );
}