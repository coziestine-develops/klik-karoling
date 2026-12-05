import { useEffect, useRef, useState } from 'react';
import Button from './Button';
import { BellMark } from './Decorations';

/**
 * Shown when the video ends. The GCash QR code is revealed only after "Tawad".
 * The app displays the creator's QR code and never confirms that a payment was made.
 */
export default function GiftPopup({ open, qrUrl, creatorName, onClose, onReplay }) {
  const [stage, setStage] = useState('ask');
  const tawadRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    setStage('ask');
    const previous = document.activeElement;
    tawadRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [open, onClose]);

  useEffect(() => {
    if (open && stage === 'qr') closeRef.current?.focus();
  }, [open, stage]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-forest-night/75 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="gift-title"
        onClick={(e) => e.stopPropagation()}
        className="pop-in relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl bg-cream p-7 text-center shadow-card"
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-card">
          <BellMark className="h-12 w-12" />
        </div>

        {stage === 'ask' ? (
          <>
            <h2 id="gift-title" className="mt-5 text-2xl font-bold text-forest">May Pamasko Po Ba?</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-ink/80">
              Maraming salamat sa pakikinig sa aming virtual ngaroling! Kung nagustuhan ninyo ang aming munting pagtatanghal,
              maaari po ba kaming makahingi ng kaunting pamasko?
            </p>
            <div className="mt-7 flex flex-col gap-3">
              <Button ref={tawadRef} fullWidth onClick={() => setStage('qr')}>
                <i className="fa-solid fa-gift" aria-hidden="true" />
                Tawad
              </Button>
              <Button variant="ghost" fullWidth onClick={onReplay}>
                <i className="fa-solid fa-rotate-left" aria-hidden="true" />
                Panoorin Muli
              </Button>
            </div>
          </>
        ) : (
          <>
            <h2 id="gift-title" className="mt-5 text-2xl font-bold text-forest">
              {creatorName ? `Salamat, ${creatorName}!` : 'Salamat!'}
            </h2>
            <div className="mx-auto mt-5 w-full max-w-[280px] rounded-3xl bg-white p-4 shadow-card">
              <img src={qrUrl} alt="GCash QR code para sa pamasko" className="h-auto w-full" />
            </div>
            <p className="mt-5 text-[15px] font-medium leading-relaxed text-forest">
              I-scan ang QR code gamit ang inyong GCash application para makapagbigay ng pamasko.
            </p>
            <p className="mt-2 text-xs text-ink/60">Opsyonal ang pamasko. Diretso ito sa GCash ng creator.</p>
            <div className="mt-6 flex flex-col gap-3">
              <Button ref={closeRef} variant="secondary" fullWidth onClick={onClose}>Isara</Button>
              <Button variant="ghost" fullWidth onClick={onReplay}>
                <i className="fa-solid fa-rotate-left" aria-hidden="true" />
                Panoorin Muli
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
