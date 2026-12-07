import { useCallback, useRef, useState } from 'react';
import { ApiError, callFunction, signedUploadUrl, uploadWithProgress } from '../lib/api';
import { resolveMime } from '../lib/validation';
import { savePage } from '../lib/creatorPages';

/**
 * Creation runs in three steps so large videos never pass through an Edge Function:
 *  1. init     : server validates details, reserves a page, returns single-use upload targets
 *  2. upload   : the browser sends each file straight to storage, with progress
 *  3. finalize : server checks the file signatures, then activates the page
 * On success the manage token is saved on this device, so the dashboard can be reopened.
 */
export function useCreateNgaroling() {
  const [stage, setStage] = useState('idle');
  const [progress, setProgress] = useState({ video: 0, qr: 0 });
  const [error, setError] = useState('');
  const inFlight = useRef(false);

  const run = useCallback(async ({ creatorName, greeting, password, video, qr }) => {
    if (inFlight.current) return null; // Blocks duplicate submissions.
    inFlight.current = true;
    setError('');
    setProgress({ video: 0, qr: 0 });
    setStage('init');
    let step = 'init';
    try {
      const videoType = resolveMime(video);
      const qrType = resolveMime(qr);
      const init = await callFunction('create-ngaroling', {
        action: 'init',
        creatorName,
        greeting,
        password,
        video: { name: video.name, type: videoType, size: video.size },
        qr: { name: qr.name, type: qrType, size: qr.size },
      });

      step = 'video';
      setStage('video');
      const v = init.uploads.video;
      await uploadWithProgress(signedUploadUrl(v.bucket, v.path, v.token), video, videoType, (f) =>
        setProgress((p) => ({ ...p, video: f })),
      );

      step = 'qr';
      setStage('qr');
      const q = init.uploads.qr;
      await uploadWithProgress(signedUploadUrl(q.bucket, q.path, q.token), qr, qrType, (f) =>
        setProgress((p) => ({ ...p, qr: f })),
      );

      step = 'finalize';
      setStage('finalize');
      await callFunction('create-ngaroling', { action: 'finalize', slug: init.slug });

      savePage({ slug: init.slug, token: init.manageToken, creatorName });
      setStage('done');
      return { slug: init.slug, manageToken: init.manageToken };
    } catch (e) {
      setStage('error');
      const message = e instanceof ApiError ? e.message : 'Something went wrong. Please try again.';
      // In local development, also show which step failed and the HTTP status.
      const debug = import.meta.env.DEV ? ` [hakbang: ${step}${e?.status ? `, status ${e.status}` : ''}]` : '';
      console.error('[create] failed at', step, e);
      setError(message + debug);
      return null;
    } finally {
      inFlight.current = false;
    }
  }, []);

  return {
    stage,
    progress,
    error,
    run,
    busy: stage !== 'idle' && stage !== 'done' && stage !== 'error',
  };
}
