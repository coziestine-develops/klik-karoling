import { LIMITS, QR_TYPES, VIDEO_TYPES } from '../config';

const extOf = (name) => (name.split('.').pop() || '').toLowerCase();

const EXT_TYPE = {
  mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
};

// Browsers and operating systems report some MIME types differently.
const ALIASES = {
  'video/x-quicktime': 'video/quicktime',
  'video/x-m4v': 'video/mp4',
  'image/pjpeg': 'image/jpeg',
};

/**
 * The MIME type the server will accept for this file, or '' if it is not supported.
 * Some systems report .mov as video/x-quicktime or send no type at all, so the
 * extension is used as a fallback.
 */
export function resolveMime(file) {
  const declared = (file.type || '').toLowerCase();
  const normalized = ALIASES[declared] ?? declared;
  const known = [...VIDEO_TYPES, ...QR_TYPES];
  if (known.includes(normalized)) return normalized;
  return EXT_TYPE[extOf(file.name)] ?? '';
}

/** Client checks give fast feedback. The Edge Functions and the file signature checks are authoritative. */
export function validateVideo(file) {
  if (!VIDEO_TYPES.includes(resolveMime(file))) return 'Ang video ay dapat MP4, MOV, o WebM.';
  if (file.size === 0) return 'Walang laman ang file na ito.';
  if (file.size > LIMITS.videoBytes) return 'Masyadong malaki ang video. Hanggang 150 MB lang.';
  return null;
}

export function validateQr(file) {
  if (!QR_TYPES.includes(resolveMime(file))) return 'Ang QR code ay dapat PNG, JPG, o JPEG.';
  if (file.size === 0) return 'Walang laman ang file na ito.';
  if (file.size > LIMITS.qrBytes) return 'Masyadong malaki ang QR code. Hanggang 5 MB lang.';
  return null;
}

export function cleanText(value, max) {
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, max);
}
