import QRCode from 'qrcode';

const COLORS = { dark: '#164B35', light: '#FFFFFF' };

/** High-contrast QR code for scanning. The error correction level is M, which balances density and scan reliability. */
export function makeQrDataUrl(text, width = 512) {
  return QRCode.toDataURL(text, { width, margin: 3, errorCorrectionLevel: 'M', color: COLORS });
}

export function downloadDataUrl(dataUrl, filename) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
