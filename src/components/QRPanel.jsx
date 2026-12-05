import { useEffect, useState } from 'react';
import { downloadDataUrl, makeQrDataUrl } from '../lib/qr';
import Button from './Button';
import { useToast } from './Toast';

/** QR code for a URL with a download button. The QR always points to the given URL. */
export default function QRPanel({ url, filename, caption }) {
  const [dataUrl, setDataUrl] = useState(null);
  const toast = useToast();

  useEffect(() => {
    let cancelled = false;
    makeQrDataUrl(url, 512)
      .then((d) => !cancelled && setDataUrl(d))
      .catch(() => !cancelled && setDataUrl(null));
    return () => { cancelled = true; };
  }, [url]);

  const download = async () => {
    try {
      const hi = await makeQrDataUrl(url, 1024);
      downloadDataUrl(hi, filename);
      toast('Na-download na ang QR code.');
    } catch {
      toast('Hindi ma-download ang QR code. Subukan muli.', 'error');
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl bg-white p-6 shadow-card">
      <div className="flex h-60 w-60 items-center justify-center rounded-2xl bg-cream p-3">
        {dataUrl ? (
          <img src={dataUrl} alt={`QR code na nagbubukas ng ${url}`} className="h-full w-full" />
        ) : (
          <span className="text-sm text-ink/50">Ginagawa ang QR code…</span>
        )}
      </div>
      {caption && <p className="max-w-xs text-center text-sm text-ink/70">{caption}</p>}
      <Button variant="secondary" size="sm" onClick={download} disabled={!dataUrl}>
        <i className="fa-solid fa-download" aria-hidden="true" />
        I-download ang QR Code
      </Button>
    </div>
  );
}
