
export function publicUrlFor(slug) {
  return `${window.location.origin}/n/${slug}`;
}

export function facebookShareUrl(url) {
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
}

/**
 * Messenger on mobile opens the app through its share scheme. On desktop, Messenger
 * requires the Facebook send dialog, which needs an App ID set in VITE_FB_APP_ID.
 */
export function messengerShareUrl(url) {
  const appId = import.meta.env.VITE_FB_APP_ID;
  if (appId) {
    return `https://www.facebook.com/dialog/send?app_id=${appId}&link=${encodeURIComponent(url)}&redirect_uri=${encodeURIComponent(window.location.origin)}`;
  }
  return `fb-messenger://share/?link=${encodeURIComponent(url)}`;
}

