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
    <section className="container-page py-12 md:py-16">
      <div className="flex flex-col items-center text-center">
        <BellMark className="h-16 w-16" />
        <h1 className="mt-5 px-2 text-[22px] font-extrabold leading-tight text-forest sm:text-3xl md:text-4xl lg:text-5xl">
          Handa na ang iyong
          <br />
          Klik-Karoling!
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-ink/75">
          Successfully created na ang iyong Virtual Karoling! I-share ang iyong link sa mga kaibigan at pamilya upang sama-sama ninyong maipagdiwang ang saya at diwa ng Pasko.
        </p>
      </div>

      <div className="mt-10 grid gap-8 md:mt-12 lg:grid-cols-[1.25fr_0.75fr] lg:gap-10">
        <div className="space-y-6">
          <div className="rounded-3xl bg-white p-7 shadow-card sm:p-9">
            <h2 className="text-xl font-bold text-forest">Link ng inyong karoling</h2>
            <p className="mt-2 text-sm text-ink/65">Kahit sino na may link na ito ay pwedeng manood ng inyong karoling.</p>
            <code className="mt-5 block break-all rounded-xl bg-cream px-4 py-3 text-sm text-forest">{publicUrl}</code>
            <div className="mt-6">
              <ShareBar url={publicUrl} />
            </div>
          </div>

          {manageToken && (
            <div className="rounded-3xl border-2 border-gold bg-gold/10 p-7 sm:p-9">
              <h2 className="text-xl font-bold text-forest">Dashboard ng inyong ngaroling</h2>
              <p className="mt-2 text-sm text-ink/75">
                Gamitin ang dashboard para baguhin ang pangalan at pagbati, i-pause ang pahina, o tingnan ang bilang ng nanood.
                Naka-save ang pahinang ito sa device na ito. Sa ibang device, ilagay lang ang password na ginawa ninyo sa dashboard.
              </p>
              <div className="mt-5">
                <Button to={`/manage/${data.slug}#k=${manageToken}`} variant="secondary">
                  <i className="fa-solid fa-sliders mr-2" aria-hidden="true" />
                  Open Dashboard
                </Button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <Button to={`/n/${data.slug}`}>
              <i className="fa-solid fa-eye mr-2" aria-hidden="true" />
              View
            </Button>
            <Button to="/create" variant="secondary">
              <i className="fa-solid fa-plus mr-2" aria-hidden="true" />
              Make another one
            </Button>
          </div>
        </div>

        <QRPanel
          url={publicUrl}
          filename={`virtual-karoling-${data.slug}.png`}
          caption="I-scan ito para mabuksan ang inyong ngaroling. Hindi ito ang GCash QR code."
        />
      </div>
    </section>
  );
}
