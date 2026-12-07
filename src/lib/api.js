import { FUNCTIONS_URL, STORAGE_URL, SUPABASE_ANON_KEY } from '../config';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const FALLBACK = 'Something went wrong. Please try again.';

/** Calls an Edge Function with the public anon key. The service-role key never leaves the server. */
export async function callFunction(name, body = {}, method = 'POST', query) {
  // FUNCTIONS_URL is a relative path ("/fn"), so the current site is needed as the base.
  const url = new URL(`${FUNCTIONS_URL}/${name}`, window.location.origin);
  if (query) Object.entries(query).forEach(([k, v]) => url.searchParams.set(k, v));

  let response;
  try {
    response = await fetch(url.toString(), {
      method,
      headers: {
        'Content-Type': 'application/json',
        // The publishable key is not a JWT, so it goes in apikey only.
        apikey: SUPABASE_ANON_KEY,
      },
      body: method === 'POST' ? JSON.stringify(body) : undefined,
      referrerPolicy: 'no-referrer',
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    // Gateway errors (for example a wrong anon key) use `message`, not `error`.
    const detail = data?.error || data?.message;
    if (import.meta.env.DEV) console.error(`[${name}] HTTP ${response.status}`, data);
    throw new ApiError(detail || FALLBACK, response.status);
  }
  return data;
}

/** Signed upload endpoint for a file that the init step authorized. */
export function signedUploadUrl(bucket, path, token) {
  return `${STORAGE_URL}/object/upload/sign/${bucket}/${path}?token=${encodeURIComponent(token)}`;
}

/**
 * Uploads through a signed URL and reports progress. XHR is used because fetch has no upload progress.
 * contentType is the MIME type the server accepted (see resolveMime), not the browser's raw value.
 */
export function uploadWithProgress(url, file, contentType, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url, true);
    xhr.setRequestHeader('apikey', SUPABASE_ANON_KEY);
    xhr.setRequestHeader('x-upsert', 'false');
    xhr.setRequestHeader('Content-Type', contentType);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(1);
        resolve();
      } else {
        if (import.meta.env.DEV) console.error('[upload] HTTP', xhr.status, xhr.responseText);
        reject(new ApiError('The upload did not finish. Please try again.', xhr.status));
      }
    };
    xhr.onerror = () => reject(new ApiError('Upload failed. Check your connection.', 0));
    xhr.send(file);
  });
}
