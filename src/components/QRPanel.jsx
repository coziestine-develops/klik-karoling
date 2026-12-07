import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

const btnClass =
  'inline-flex items-center justify-center gap-2 rounded-xl border-2 border-forest bg-forest px-5 py-3 text-[13px] font-semibold leading-none whitespace-nowrap text-cream shadow-[3px_3px_0_0_#0f3d2e] transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2';

export default function QRPanel({ url, filename = 'qr-code.png', caption }) {
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    let cancelled = false;

    QRCode.toDataURL(url, {
      width: 512,
      margin: 1,
      color: { dark: '#0f3d2e', light: '#ffffff' },
    })
      .then((result) => {
        if (!cancelled) setDataUrl(result);
      })
      .catch(() => {
        if (!cancelled) setDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [url]);

  return (
    <div className="flex flex-col items-center rounded-3xl bg-white p-7 text-center shadow-card sm:p-9 lg:self-start">
      <div className="rounded-2xl bg-cream p-3">
        <div className="flex h-56 w-56 items-center justify-center rounded-xl bg-white p-3">
          {dataUrl ? (
            <img src={dataUrl} alt="QR code para sa ngaroling" className="h-full w-full" />
          ) : (
            <i className="fa-solid fa-spinner fa-spin text-2xl text-forest/50" aria-hidden="true" />
          )}
        </div>
      </div>

      {caption && <p className="mt-5 max-w-xs text-sm text-ink/65">{caption}</p>}

      {dataUrl ? (
        <a href={dataUrl} download={filename} className={`${btnClass} mt-5`}>
          <i className="fa-solid fa-download" aria-hidden="true" />
          Download the QR code
        </a>
      ) : (
        // Without a real image, a link would have an empty href and reload the page.
        <button type="button" disabled className={`${btnClass} mt-5 cursor-not-allowed opacity-60 hover:translate-y-0`}>
          <i className="fa-solid fa-download" aria-hidden="true" />
          Download the QR code
        </button>
      )}
    </div>
  );
}