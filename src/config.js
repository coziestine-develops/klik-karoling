export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
// Function calls go through the Vercel rewrite in vercel.json, so the browser never makes a cross-origin request.
export const FUNCTIONS_URL = '/fn';
export const STORAGE_URL = `${SUPABASE_URL}/storage/v1`;

export const LIMITS = {
  videoBytes: 150 * 1024 * 1024,
  qrBytes: 5 * 1024 * 1024,
  nameChars: 80,
  greetingChars: 300,
};

export const VIDEO_TYPES = ['video/mp4', 'video/quicktime', 'video/webm'];
export const QR_TYPES = ['image/png', 'image/jpeg'];

export const DEFAULT_GREETING =
  'Maligayang Pasko! Maraming salamat sa panonood ng aming virtual karoling. Anumang pamasko ay lubos naming pasasalamatan!';
