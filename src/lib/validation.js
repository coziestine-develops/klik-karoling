import { LIMITS, QR_TYPES, VIDEO_TYPES } from '../config';

const extOf = (name) => (name.split('.').pop() || '').toLowerCase();

/** Client checks give fast feedback. The Edge Functions and the file signature checks are authoritative. */
export function validateVideo(file) {
  const typeOk = VIDEO_TYPES.includes(file.type) || (!file.type && ['mp4', 'mov', 'webm'].includes(extOf(file.name)));
  if (!typeOk) return 'Ang video ay dapat MP4, MOV, o WebM.';
  if (file.size === 0) return 'Walang laman ang file na ito.';
  if (file.size > LIMITS.videoBytes) return 'Masyadong malaki ang video. Hanggang 150 MB lang.';
  return null;
}

export function validateQr(file) {
  const typeOk = QR_TYPES.includes(file.type) || (!file.type && ['png', 'jpg', 'jpeg'].includes(extOf(file.name)));
  if (!typeOk) return 'Ang QR code ay dapat PNG, JPG, o JPEG.';
  if (file.size === 0) return 'Walang laman ang file na ito.';
  if (file.size > LIMITS.qrBytes) return 'Masyadong malaki ang QR code. Hanggang 5 MB lang.';
  return null;
}

export function cleanText(value, max) {
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, max);
}
