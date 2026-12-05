/**
 * Checks whether this browser can show the picture of a video file.
 *
 * Some browsers play the sound but show a black box. This happens with HEVC (H.265) video,
 * which iPhones record by default, on browsers without an HEVC decoder. A file can be
 * uploaded fine and still fail for viewers, so the creator is warned before publishing.
 *
 * Resolves to:
 *   'ok'          the picture decodes
 *   'no-picture'  the metadata loads, but there is no picture (sound only, or undecodable video)
 *   'error'       the browser cannot read the file at all
 *   'unknown'     the check timed out, so it is not decided either way
 */
export function probeVideo(source, timeoutMs = 8000) {
  return new Promise((resolve) => {
    const isBlob = typeof source !== 'string';
    const url = isBlob ? URL.createObjectURL(source) : source;
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.removeAttribute('src');
      video.load();
      if (isBlob) URL.revokeObjectURL(url);
      resolve(result);
    };
    const timer = window.setTimeout(() => finish('unknown'), timeoutMs);
    video.onloadedmetadata = () => finish(video.videoWidth > 0 ? 'ok' : 'no-picture');
    video.onerror = () => finish('error');
    video.src = url;
  });
}
