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

const MB = 1024 * 1024;

/**
 * Uploads through a signed URL and reports progress. XHR is used because fetch has no upload progress.
 * contentType is the MIME type the server accepted (see resolveMime), not the browser's raw value.
 * TEMPORARY DIAGNOSTIC: failure messages include how much was sent, to find the phone problem.
 */
export function uploadWithProgress(url, file, contentType, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    let sent = 0;
    xhr.open('PUT', url, true);
    // The signed URL carries its own token, so only Content-Type is needed.
    xhr.setRequestHeader('Content-Type', contentType);
    xhr.upload.onprogress = (e) => {
      sent = e.loaded;
      if (e.lengthComputable) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(1);
        resolve();
      } else {
        if (import.meta.env.DEV) console.error('[upload] HTTP', xhr.status, xhr.responseText);
        reject(
          new ApiError(
            `The upload did not finish (server ${xhr.status}). [sent ${(sent / MB).toFixed(1)} of ${(file.size / MB).toFixed(1)} MB]`,
            xhr.status,
          ),
        );
      }
    };
    xhr.onerror = () => {
      if (import.meta.env.DEV) console.error('[upload] network error or blocked request');
      reject(
        new ApiError(
          `Upload failed. Check your connection. [sent ${(sent / MB).toFixed(1)} of ${(file.size / MB).toFixed(1)} MB, type ${contentType || 'none'}]`,
          0,
        ),
      );
    };
    xhr.ontimeout = () =>
      reject(new ApiError('The upload took too long. Try a smaller video or a stronger connection.', 0));
    xhr.timeout = 10 * 60 * 1000; // 10 minutes, for large videos on slow mobile data
    xhr.send(file);
  });
}

/**
 * Same as uploadWithProgress, but retries when the connection drops (status 0), which is the usual
 * result of a phone locking its screen or switching apps mid-upload. Server rejections are not retried.
 */
export async function uploadWithRetry(url, file, contentType, onProgress, attempts = 3) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      await uploadWithProgress(url, file, contentType, onProgress);
      return;
    } catch (err) {
      lastError = err;
      if (err.status !== 0 || attempt === attempts) break;
      onProgress(0); // Restart the progress bar for the new attempt.
      await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
    }
  }
  throw lastError;
}