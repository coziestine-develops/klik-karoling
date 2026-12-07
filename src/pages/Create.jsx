import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/Button';
import FileDropzone from '../components/FileDropzone';
import PasswordInput from '../components/PasswordInput';
import ProgressBar from '../components/ProgressBar';
import { useToast } from '../components/Toast';
import { useCreateNgaroling } from '../hooks/useCreateNgaroling';
import { useObjectUrl } from '../hooks/useObjectUrl';
import { LIMITS } from '../config';
import { cleanText, validateQr, validateVideo } from '../lib/validation';
import { probeVideo } from '../lib/videoProbe';

const STAGE_LABEL = {
  init: 'Preparing your page…',
  video: 'Uploading video…',
  qr: 'Uploading GCash QR code…',
  finalize: 'Creating your link…',
};

const REQUIREMENTS = [
  'Video: MP4, MOV, or WebM, up to 150 MB',
  'GCash QR: PNG or JPG, up to 5 MB',
  'No account needed',
];

const PASSWORD_MIN = 10;

/**
 * One numbered step of the form.
 * Mobile: each step is its own rounded card.
 * Desktop: steps are equal-height flex columns, so all three line up at the top and bottom.
 */
function Step({ number, title, children, className = '' }) {
  return (
    <fieldset className={`min-w-0 space-y-4 rounded-2xl bg-white p-4 md:p-5 shadow-[4px_4px_0_#103C2E] lg:flex lg:flex-col lg:gap-5 lg:space-y-0 lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none ${className}`}>
      <legend className="flex w-full items-center gap-3 border-b border-forest/10 pb-3 lg:gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-forest bg-gold text-sm font-bold text-forest shadow-[2px_2px_0_#103C2E] lg:h-7 lg:w-7 lg:rounded-lg lg:text-xs">
          {number}
        </span>
        <span className="font-display text-lg font-bold text-forest lg:text-base">{title}</span>
      </legend>
      {children}
    </fieldset>
  );
}

const VIDEO_NOTICE = {
  checking: { tone: 'info', text: 'Checking the video…' },
  'no-picture': {
    tone: 'warn',
    text: 'This browser cannot show the video picture, only the sound. This usually happens with HEVC (H.265) video from iPhones. Export the video as MP4 (H.264), or set your camera to "Most Compatible". You can still upload it, but not everyone may be able to watch it.',
  },
  error: {
    tone: 'warn',
    text: 'This browser cannot read this video. Try an MP4 (H.264) file.',
  },
  unknown: {
    tone: 'info',
    text: 'We cannot preview this video in this browser. You can still upload it.',
  },
};

/** Warns the creator when their video may not show a picture for viewers. Does not block the upload. */
function VideoNotice({ check }) {
  const notice = VIDEO_NOTICE[check];
  if (!notice) return null;
  const tone = notice.tone === 'warn'
    ? 'border-gold/60 bg-gold/15 text-ink'
    : 'border-forest/15 bg-cream text-ink/75';
  return (
    <div role="status" className={`mt-4 flex gap-2.5 rounded-xl border p-3 text-xs leading-relaxed ${tone} lg:text-sm`}>
      <i className={`fa-solid ${notice.tone === 'warn' ? 'fa-triangle-exclamation' : 'fa-circle-info'} mt-0.5 shrink-0 text-forest`} aria-hidden="true" />
      <p>{notice.text}</p>
    </div>
  );
}

export default function Create() {
  const navigate = useNavigate();
  const toast = useToast();
  const { stage, progress, error, run, busy } = useCreateNgaroling();

  const [creatorName, setCreatorName] = useState('');
  const [greeting, setGreeting] = useState('');
  const [nameError, setNameError] = useState('');
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const [video, setVideo] = useState(null);
  const [videoError, setVideoError] = useState('');
  const [qr, setQr] = useState(null);
  const [qrError, setQrError] = useState('');
  const videoUrl = useObjectUrl(video);
  // Result of checking the chosen video in this browser: null, 'checking', 'ok', 'no-picture', 'error', or 'unknown'.
  const [videoCheck, setVideoCheck] = useState(null);
  const checkedFile = useRef(null);

  useEffect(() => {
    if (!video) {
      setVideoCheck(null);
      checkedFile.current = null;
      return undefined;
    }
    checkedFile.current = video;
    setVideoCheck('checking');
    let active = true;
    probeVideo(video).then((result) => {
      // Ignore the result if the creator has already picked another file.
      if (active && checkedFile.current === video) setVideoCheck(result);
    });
    return () => { active = false; };
  }, [video]);
  const qrUrl = useObjectUrl(qr);

  const chooseVideo = (file) => {
    const problem = validateVideo(file);
    setVideoError(problem || '');
    setVideo(problem ? null : file);
  };
  const chooseQr = (file) => {
    const problem = validateQr(file);
    setQrError(problem || '');
    setQr(problem ? null : file);
  };
  const removeVideo = () => {
    if (window.confirm('Remove this video?')) setVideo(null);
  };
  const removeQr = () => {
    if (window.confirm('Remove this QR code?')) setQr(null);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;

    const nameProblem = creatorName.trim() ? '' : 'Please enter the creator name.';
    const passwordProblem = password.length >= PASSWORD_MIN ? '' : `Use at least ${PASSWORD_MIN} characters for the password.`;
    const videoProblem = video ? '' : 'Please upload your karoling video.';
    const qrProblem = qr ? '' : 'Please upload your GCash QR code.';
    setNameError(nameProblem);
    setPasswordError(passwordProblem);
    if (!video) setVideoError(videoProblem);
    if (!qr) setQrError(qrProblem);
    if (nameProblem || passwordProblem || videoProblem || qrProblem) return;

    const result = await run({
      creatorName: cleanText(creatorName, LIMITS.nameChars),
      greeting: cleanText(greeting, LIMITS.greetingChars),
      password,
      video,
      qr,
    });
    if (result) {
      toast('Your karoling is ready!');
      navigate(`/success/${result.slug}`, { replace: true, state: { manageToken: result.manageToken } });
    }
  };

  return (
    <section className="container-page py-6 sm:py-10 lg:py-14">
      <div className="mx-auto w-full max-w-6xl">
        {/* Header: stacked on mobile, one row on desktop (title left, requirements right) */}
        <header className="min-w-0 lg:flex lg:items-end lg:justify-between lg:gap-10">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold leading-tight tracking-[-0.02em] text-forest sm:text-3xl lg:text-4xl">
              Gumawa ng iyong Ngaroling page
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-ink/75 lg:text-base">
              Ilagay ang pangalan ng iyong grupo, i-upload ang video ng inyong ngaroling at GCash QR code, at agad mong makukuha ang sarili mong link na maaari mong ibahagi sa pamilya, kaibigan, at mga manonood!
            </p>
          </div>
          <ul className="mt-5 flex flex-wrap gap-2 lg:mt-0 lg:max-w-md lg:shrink-0 lg:justify-end">
            {REQUIREMENTS.map((text) => (
              <li
                key={text}
                className="flex items-center gap-2 rounded-full bg-cream-deep px-3 py-1.5 text-xs font-medium text-ink/75 lg:px-4 lg:py-2 lg:text-sm"
              >
                <i className="fa-solid fa-circle-check shrink-0 text-forest" aria-hidden="true" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </header>

        {/* Form: borderless full-width on mobile, one wide card on desktop */}
        <form
          id="create-form"
          onSubmit={submit}
          noValidate
          className="mt-8 min-w-0 pb-32 lg:mt-10 lg:rounded-2xl lg:border-2 lg:border-forest lg:bg-white lg:p-8 lg:pb-8 lg:shadow-card"
        >
          {/* Steps: stacked on mobile, three equal columns on desktop */}
          <fieldset disabled={busy} className="min-w-0 space-y-5 md:grid md:grid-cols-2 md:items-stretch md:gap-6 md:space-y-0 lg:grid-cols-3 lg:gap-8">
            <Step number="1" title="Creator Information">
              <label className="flex min-w-0 flex-col gap-1.5">
                <span className="text-sm font-semibold text-ink">Creator Name</span>
                <input
                  className="field py-3 lg:py-2.5"
                  value={creatorName}
                  maxLength={LIMITS.nameChars}
                  onChange={(e) => { setCreatorName(e.target.value); if (nameError) setNameError(''); }}
                  placeholder="e.g. Christmas Karolers"
                  aria-invalid={!!nameError}
                  aria-describedby={nameError ? 'name-error' : undefined}
                />
                {nameError && (
                  <span id="name-error" role="alert" className="text-xs font-medium text-christmas">{nameError}</span>
                )}
              </label>

              <label className="flex min-w-0 flex-col gap-1.5">
                <span className="text-sm font-semibold text-ink">Owner password</span>
                <PasswordInput
                  className="field py-3 lg:py-2.5"
                  value={password}
                  maxLength={72}
                  autoComplete="new-password"
                  onChange={(e) => { setPassword(e.target.value); if (passwordError) setPasswordError(''); }}
                  placeholder={`At least ${PASSWORD_MIN} characters`}
                  aria-invalid={!!passwordError}
                  aria-describedby={passwordError ? 'password-error' : 'password-hint'}
                />
                {passwordError ? (
                  <span id="password-error" role="alert" className="text-xs font-medium text-christmas">{passwordError}</span>
                ) : (
                  <span id="password-hint" className="text-[11px] text-ink/60">
                    Use this to open your dashboard from any device. Keep it safe.
                  </span>
                )}
              </label>

              {/* The greeting grows to fill the rest of the column, so the bottoms line up */}
              <label className="flex min-w-0 flex-col gap-1.5 lg:flex-1">
                <span className="text-sm font-semibold text-ink">
                  Christmas greeting <span className="font-normal text-ink/50">(optional)</span>
                </span>
                <textarea
                  className="field min-h-[96px] resize-y py-3 lg:min-h-[140px] lg:flex-1 lg:py-2.5"
                  rows={4}
                  placeholder="Write your greeting…"
                  value={greeting}
                  maxLength={LIMITS.greetingChars}
                  onChange={(e) => setGreeting(e.target.value)}
                />
                <span className="text-[11px] text-ink/60">
                  This message is shown to your viewers. Leave it blank to use the default greeting.
                </span>
              </label>
            </Step>

            <Step number="2" title="Ngaroling Video">
              {/* On desktop the dropzone stretches to fill the column */}
              <div className="lg:flex lg:flex-1 lg:flex-col [&>*]:flex-1">
                <FileDropzone
                  id="video-input"
                  label="Your karoling video"
                  buttonLabel="Upload Video"
                  hint="MP4, MOV, or WebM. Up to 150 MB."
                  accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm"
                  kind="video"
                  file={video}
                  previewUrl={videoUrl}
                  error={videoError}
                  disabled={busy}
                  onSelect={chooseVideo}
                  onRemove={removeVideo}
                />
              </div>
              {videoCheck && videoCheck !== 'ok' && <VideoNotice check={videoCheck} />}
            </Step>

            <Step number="3" title="GCash QR Code" className="md:col-span-2 lg:col-span-1">
              <div className="lg:flex lg:flex-1 lg:flex-col [&>*]:flex-1">
                <FileDropzone
                  id="qr-input"
                  label="Your GCash QR code"
                  buttonLabel="Upload QR"
                  hint="PNG, JPG, or JPEG. Up to 5 MB."
                  accept="image/png,image/jpeg,.png,.jpg,.jpeg"
                  kind="image"
                  file={qr}
                  previewUrl={qrUrl}
                  error={qrError}
                  disabled={busy}
                  onSelect={chooseQr}
                  onRemove={removeQr}
                />
              </div>
              {/* Sits at the bottom of the column on desktop */}
              <div className="flex gap-2.5 rounded-xl bg-cream p-3 text-xs leading-relaxed text-ink/75 lg:mt-auto lg:text-sm">
                <i className="fa-solid fa-circle-info mt-0.5 shrink-0 text-forest" aria-hidden="true" />
                <p>
                  Lalabas ang QR code pagkatapos ng video para sa mga gustong magbigay ng pamasko. Hindi kami nagpoproseso ng bayad.
                </p>
              </div>
            </Step>
          </fieldset>

          {busy && (
            <div className="mt-8 space-y-3 rounded-xl bg-cream p-4" aria-live="polite">
              <p className="text-sm font-semibold text-forest">{STAGE_LABEL[stage]}</p>
              {(stage === 'init' || stage === 'video') && <ProgressBar value={progress.video} label="Video" />}
              {stage === 'qr' && <ProgressBar value={progress.qr} label="GCash QR code" />}
              <p className="text-xs text-ink/60">Don't close this page until your link appears.</p>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-8 flex gap-2.5 rounded-xl border border-christmas/25 bg-christmas/5 p-3 text-xs font-medium text-christmas lg:text-sm"
            >
              <i className="fa-solid fa-circle-exclamation mt-0.5 shrink-0" aria-hidden="true" />
              <p>{error}</p>
            </div>
          )}

          {/* Submit bar: pinned to the bottom on mobile, inline at the end of the card on desktop */}
          <div className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-forest bg-cream p-4 lg:static lg:mt-10 lg:border-0 lg:bg-transparent lg:p-0">
            <div className="mx-auto flex max-w-xl flex-col gap-3 lg:max-w-none lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:border-t lg:border-forest/10 lg:pt-6">
              <p className="hidden text-xs text-ink/60 lg:block lg:text-sm">
                Pribado ang pahina at maa-access lamang ng may hawak ng link.
              </p>
              <Button type="submit" size="md" disabled={busy} className="w-full lg:w-auto">
                {busy ? 'Creating…' : 'Create karoling'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}