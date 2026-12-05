import { admin } from './admin.js';
import { HttpError } from './http.js';
import { randomHex } from './security.js';

export const BUCKETS = { video: 'ngaroling-videos', qr: 'ngaroling-qr' };
export const MAX_BYTES = { video: 150 * 1024 * 1024, qr: 5 * 1024 * 1024 };

const EXT = {
  video: { 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm' },
  qr: { 'image/png': 'png', 'image/jpeg': 'jpg' },
};

/** Validates declared metadata before any upload is authorized. Returns the extension. */
export function validateMeta(kind, meta) {
  const m = meta && typeof meta === 'object' ? meta : {};
  const ext = EXT[kind][typeof m.type === 'string' ? m.type : ''];
  if (!ext) {
    throw new HttpError(400, kind === 'video'
      ? 'Ang video ay dapat MP4, MOV, o WebM.'
      : 'Ang QR code ay dapat PNG o JPG.');
  }
  const size = Number(m.size);
  if (!Number.isFinite(size) || size <= 0) throw new HttpError(400, 'Walang laman ang file na ito.');
  if (size > MAX_BYTES[kind]) {
    throw new HttpError(413, kind === 'video'
      ? 'Masyadong malaki ang video. Hanggang 150 MB lang.'
      : 'Masyadong malaki ang QR code. Hanggang 5 MB lang.');
  }
  return ext;
}

/**
 * Builds a public object URL. Stored URLs use PUBLIC_SUPABASE_URL, which the browser can reach.
 * Locally SUPABASE_URL is an internal Docker address (http://kong:8000), so the two differ.
 * In production PUBLIC_SUPABASE_URL is unset and both fall back to SUPABASE_URL.
 */
export function publicUrl(bucket, path, base = Deno.env.get('PUBLIC_SUPABASE_URL') ?? Deno.env.get('SUPABASE_URL')) {
  return `${base}/storage/v1/object/public/${bucket}/${path}`;
}

/** Server-generated path. Client file names are never used. */
export function objectPath(slug, kind, ext) {
  return `${slug}/${kind}-${randomHex(8)}.${ext}`;
}

/** Single-use signed upload target for the browser. */
export async function signedUploadFor(bucket, path) {
  const { data, error } = await admin.storage.from(bucket).createSignedUploadUrl(path);
  if (error || !data) throw new HttpError(500, 'Hindi namin maihanda ang upload. Subukan muli.');
  return { bucket, path, token: data.token };
}

/**
 * Confirms the uploaded object is the expected file type by its signature,
 * reading only the first bytes. Removes the object if the check fails.
 */
export async function verifyUpload(kind, path, slug) {
  const exts = kind === 'video' ? 'mp4|mov|webm' : 'png|jpg';
  const pattern = new RegExp(`^${slug}/${kind}-[a-f0-9]{16}\\.(${exts})$`);
  if (!path || !pattern.test(path)) throw new HttpError(400, 'Hindi nakilala ang upload. Subukan muli.');

  const bucket = BUCKETS[kind];
  // Read through the internal URL, which the function container can reach.
  const res = await fetch(publicUrl(bucket, path, Deno.env.get('SUPABASE_URL')), { headers: { Range: 'bytes=0-31' } });
  if (!res.ok || !res.body) throw new HttpError(400, 'Hindi pa kumpleto ang upload. Subukan muli.');

  const reader = res.body.getReader();
  let head = new Uint8Array(0);
  while (head.length < 32) {
    const { done, value } = await reader.read();
    if (done) break;
    const merged = new Uint8Array(head.length + value.length);
    merged.set(head);
    merged.set(value, head.length);
    head = merged;
  }
  await reader.cancel();

  const match = res.headers.get('content-range')?.match(/\/(\d+)$/);
  const total = match ? Number(match[1]) : Number(res.headers.get('content-length'));
  const tooBig = Number.isFinite(total) && total > MAX_BYTES[kind];
  if (tooBig || !hasValidSignature(kind, head)) {
    await admin.storage.from(bucket).remove([path]);
    throw new HttpError(400, kind === 'video'
      ? 'Hindi suportadong video ang na-upload, o masyadong malaki.'
      : 'Hindi PNG o JPG ang na-upload na QR code.');
  }
}

function hasValidSignature(kind, b) {
  if (kind === 'qr') {
    const png = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
    const jpg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    return png || jpg;
  }
  // MP4 and MOV put a box name at offset 4. WebM uses the EBML magic at offset 0.
  const boxes = ['ftyp', 'moov', 'mdat', 'wide', 'free'];
  const isBox = boxes.some((name) => [...name].every((c, i) => b[4 + i] === c.charCodeAt(0)));
  const ebml = b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3;
  return isBox || ebml;
}

export async function removeMedia(videoPath, qrPath) {
  const jobs = [];
  if (videoPath) jobs.push(admin.storage.from(BUCKETS.video).remove([videoPath]));
  if (qrPath) jobs.push(admin.storage.from(BUCKETS.qr).remove([qrPath]));
  await Promise.allSettled(jobs);
}
