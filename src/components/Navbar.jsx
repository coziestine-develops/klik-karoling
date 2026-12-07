import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Button from './Button';
import Switch from './Switch';
import { Lights, BellMark } from './Decorations';

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/#paano-ito-gumagana', label: 'How it works' },
  { to: '/#tradition', label: 'Description' },
  { to: '/my', label: 'Recent Karolings' },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b-2 border-forest-night bg-forest text-cream">
        <nav className="container-page grid grid-cols-[auto_1fr] items-center py-3.5 lg:grid-cols-[1fr_auto_1fr]" aria-label="Main menu">
          <Link to="/" aria-label="Virtual Karoling, go to home" className="flex items-center gap-2.5 justify-self-start">
            <BellMark className="h-9 w-9" />
            <span className="whitespace-nowrap font-display text-sm font-extrabold tracking-tight"> KLIK-KAROLING </span>
          </Link>

          <ul className="hidden h-10 items-center justify-self-center gap-8 lg:flex">
            {LINKS.map((l) => (
              <li key={l.label}>
                <Link to={l.to} className="flex h-10 items-center text-[15px] font-medium leading-none text-cream/90 transition hover:text-gold">{l.label}</Link>
              </li>
            ))}
          </ul>

          <div className="hidden h-10 items-center font-display justify-self-end lg:flex">
            <Link to="/create" aria-label="Create a Karoling" className="flex">
              <Switch />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="col-start-2 justify-self-end rounded-full p-2 text-cream lg:hidden"
          >
            <i className={`fa-solid ${open ? 'fa-xmark' : 'fa-bars'} text-xl`} aria-hidden="true" />
          </button>
        </nav>

        {open && (
          <div id="mobile-nav" className="border-t border-cream/10 bg-forest lg:hidden">
            <ul className="container-page flex flex-col gap-1 py-4">
              {LINKS.map((l) => (
                <li key={l.label}>
                  <Link to={l.to} className="block rounded-xl px-3 py-3 font-medium hover:bg-cream/10">{l.label}</Link>
                </li>
              ))}
              <li className="pt-3 font-display"><Button to="/create" variant="gold" fullWidth>Create a Karoling</Button></li>
            </ul>
          </div>
        )}
      </header>

      {/* The lights hang under the nav on every page, over the green band. */}
      <div className="relative z-30 -mb-px bg-forest">
        <Lights />
      </div>
    </>
  );
}