import { useState } from 'react';
import Button from './Button';
import { useToast } from './Toast';
import { facebookShareUrl, messengerShareUrl } from '../lib/share';

/** Copy, Facebook, Messenger, and native share (shown only where the Web Share API exists). */
export default function ShareBar({ url, title = 'May Virtual Ngaroling Para sa Iyo!' }) {
  const [copied, setCopied] = useState(false);
  const toast = useToast();
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast('Nakopya na ang link!');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast('Hindi makopya. Piliin at kopyahin ang link nang manwal.', 'error');
    }
  };

  const nativeShare = async () => {
    try {
      await navigator.share({ title, text: 'Pakinggan ang aming munting awiting pamasko.', url });
    } catch (e) {
      if (e?.name !== 'AbortError') toast('Hindi maibahagi ang link.', 'error');
    }
  };

  return (
    <div className="flex flex-wrap gap-3">
      <Button variant="secondary" size="sm" onClick={copy}>
        <i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} aria-hidden="true" />
        {copied ? 'Nakopya' : 'Kopyahin ang Link'}
      </Button>
      <Button variant="secondary" size="sm" href={facebookShareUrl(url)}>
        <i className="fa-brands fa-facebook text-[#1877F2]" aria-hidden="true" />
        Ibahagi sa Facebook
      </Button>
      <Button variant="secondary" size="sm" href={messengerShareUrl(url)}>
        <i className="fa-brands fa-facebook-messenger text-[#0084FF]" aria-hidden="true" />
        Ibahagi sa Messenger
      </Button>
      {canNativeShare && (
        <Button variant="secondary" size="sm" onClick={nativeShare}>
          <i className="fa-solid fa-share-nodes" aria-hidden="true" />
          Ibahagi
        </Button>
      )}
    </div>
  );
}
