import { Link, useLocation } from 'react-router-dom';
import { Lights } from './Decorations';
import bellImg from '../assets/christmas-bell.png';
import waveImg from '../assets/footer-wave.png';

// The wave PNG is used as a mask, so its green comes from the `forest` color
// and the transparent top of the image shows the page behind the footer.
const waveMask = {
  WebkitMaskImage: `url(${waveImg})`,
  maskImage: `url(${waveImg})`,
  WebkitMaskSize: '100% 100%',
  maskSize: '100% 100%',
  WebkitMaskRepeat: 'no-repeat',
  maskRepeat: 'no-repeat',
};

export default function () {
  const { pathname } = useLocation();
  // The landing page ends in a CTA band that meets the  directly.
  const spacing = pathname === '/' ? '' : 'mt-20';

  // The create page is a focused form, so it has no footer.
  if (pathname === '/create') return null;

  return (
    <footer className={`text-cream ${spacing}`}>
      <div aria-hidden="true" style={waveMask} className="h-24 w-full bg-forest sm:h-32 md:h-40" />
      <div className="relative bg-forest">
        <Lights />
        <div className="container-page flex flex-col gap-6 pb-6 pt-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <img src={bellImg} alt="" aria-hidden="true" draggable="false" className="h-8 w-8" />
              <span className="whitespace-nowrap font-display text-base font-bold tracking-tight">KLIK-KAROLING</span>
            </div>
            <nav aria-label="Mga link ng site" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] font-medium">
              <Link to="/privacy" className="underline underline-offset-4 decoration-cream/40 hover:text-gold hover:decoration-gold">Privacy Policy</Link>
              <Link to="/terms" className="underline underline-offset-4 decoration-cream/40 hover:text-gold hover:decoration-gold">Terms & Conditions</Link>
            </nav>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-cream/80">
            Makabagong pangangaroling na naglalapit sa mga mahal sa buhay, saan man sila naroroon.
          </p>
        </div>
        <p className="container-page pb-8 text-[11px] leading-relaxed text-cream/60">
          © {new Date().getFullYear()} Coziestine Develops.
        </p>
      </div>
    </footer>
  );
}
