import { useState } from 'react';
import { facebookShareUrl, messengerShareUrl } from '../lib/share';

const btnClass =
  'inline-flex items-center justify-center gap-2 rounded-xl border-2 border-forest bg-forest px-5 py-3 text-[13px] font-semibold leading-none whitespace-nowrap text-cream shadow-[3px_3px_0_0_#0f3d2e] transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2';

export default function ShareBar({ url, title = 'Virtual Karoling' }) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy link:', url);
    }
  }

  async function nativeShare() {
    try {
      await navigator.share({ title, url });
    } catch {
      /* user cancelled or share unsupported */
    }
  }

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div className="flex flex-wrap gap-3">
      <button type="button" onClick={copyLink} className={btnClass}>
        <i className="fa-solid fa-copy" aria-hidden="true" />
        {copied ? 'Copied!' : 'Copy link'}
      </button>

      <a
        href={facebookShareUrl(url)}
        target="_blank"
        rel="noopener noreferrer"
        className={btnClass}
      >
        <i className="fa-brands fa-facebook" aria-hidden="true" />
        Share on Facebook
      </a>

      <a href={messengerShareUrl(url)} className={btnClass}>
        <i className="fa-brands fa-facebook-messenger" aria-hidden="true" />
        Share on Messenger
      </a>

      {canNativeShare && (
        <button type="button" onClick={nativeShare} className={btnClass}>
          <i className="fa-solid fa-share-nodes" aria-hidden="true" />
          Share
        </button>
      )}
    </div>
  );
}