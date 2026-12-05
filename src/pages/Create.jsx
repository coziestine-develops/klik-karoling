import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/Button';
import FileDropzone from '../components/FileDropzone';
import ProgressBar from '../components/ProgressBar';
import { useToast } from '../components/Toast';
import { useCreateNgaroling } from '../hooks/useCreateNgaroling';
import { useObjectUrl } from '../hooks/useObjectUrl';
import { LIMITS } from '../config';
import { cleanText, validateQr, validateVideo } from '../lib/validation';
import { probeVideo } from '../lib/videoProbe';

const STAGE_LABEL = {
  init: 'Inihahanda ang inyong pahina…',
  video: 'Ina-upload ang video…',
  qr: 'Ina-upload ang GCash QR code…',
  finalize: 'Ginagawa ang inyong link…',
};

const REQUIREMENTS = [
  'Video: MP4, MOV, o WebM, hanggang 150 MB',
  'GCash QR: PNG o JPG, hanggang 5 MB',
  'Walang kailangang account',
];

/**
 * One numbered step of the form.
 * Mobile: each step is its own rounded card.
 * Desktop: steps are equal-height flex columns, so all three line up at the top and bottom.
 */
function Step({ number, title, children }) {
  return (
    <fieldset className="min-w-0 space-y-4 rounded-2xl bg-white p-4 shadow-[4px_4px_0_#103C2E] lg:flex lg:flex-col lg:gap-5 lg:space-y-0 lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none">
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
  checking: { tone: 'info', text: 'Sinusuri ang video…' },
  'no-picture': {
    tone: 'warn',
    text: 'Hindi maipakita ng browser na ito ang larawan ng video, tunog lang ang maririnig. Kadalasan ito sa HEVC (H.265) na video mula sa iPhone. I-export ang video bilang MP4 (H.264), o itakda ang camera sa "Most Compatible". Maaari pa ring i-upload, pero maaaring hindi ito mapanood ng lahat.',
  },
  error: {
    tone: 'warn',
    text: 'Hindi mabasa ng browser na ito ang video na ito. Subukan ang MP4 (H.264) na format.',
  },
  unknown: {
    tone: 'info',
    text: 'Hindi namin ma-preview ang video sa browser na ito. Maaari pa rin itong i-upload.',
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
    if (window.confirm('Tanggalin ang video na ito?')) setVideo(null);
  };
  const removeQr = () => {
    if (window.confirm('Tanggalin ang QR code na ito?')) setQr(null);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;

    const nameProblem = creatorName.trim() ? '' : 'Pakilagay ang pangalan ng creator.';
    const videoProblem = video ? '' : 'Mag-upload ng video ng inyong caroling.';
    const qrProblem = qr ? '' : 'Mag-upload ng inyong GCash QR code.';
    setNameError(nameProblem);
    if (!video) setVideoError(videoProblem);
    if (!qr) setQrError(qrProblem);
    if (nameProblem || videoProblem || qrProblem) return;

    const result = await run({
      creatorName: cleanText(creatorName, LIMITS.nameChars),
      greeting: cleanText(greeting, LIMITS.greetingChars),
      video,
      qr,
    });
    if (result) {
      toast('Handa na ang inyong ngaroling!');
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
              Gumawa ng iyong karoling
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
          <fieldset disabled={busy} className="min-w-0 space-y-5 lg:grid lg:grid-cols-3 lg:items-stretch lg:gap-8 lg:space-y-0">
            <Step number="1" title="Impormasyon ng Creator">
              <label className="flex min-w-0 flex-col gap-1.5">
                <span className="text-sm font-semibold text-ink">Pangalan ng Creator</span>
                <input
                  className="field py-3 lg:py-2.5"
                  value={creatorName}
                  maxLength={LIMITS.nameChars}
                  onChange={(e) => { setCreatorName(e.target.value); if (nameError) setNameError(''); }}
                  placeholder="hal. Christmas Carolers"
                  aria-invalid={!!nameError}
                  aria-describedby={nameError ? 'name-error' : undefined}
                />
                {nameError && (
                  <span id="name-error" role="alert" className="text-xs font-medium text-christmas">{nameError}</span>
                )}
              </label>

              {/* The greeting grows to fill the rest of the column, so the bottoms line up */}
              <label className="flex min-w-0 flex-col gap-1.5 lg:flex-1">
                <span className="text-sm font-semibold text-ink">
                  Pamaskong pagbati <span className="font-normal text-ink/50">(opsyonal)</span>
                </span>
                <textarea
                  className="field min-h-[96px] resize-y py-3 lg:min-h-[140px] lg:flex-1 lg:py-2.5"
                  rows={4}
                  placeholder="Isulat ang inyong pagbati…"
                  value={greeting}
                  maxLength={LIMITS.greetingChars}
                  onChange={(e) => setGreeting(e.target.value)}
                />
                <span className="text-[11px] text-ink/60">
                  Ito ang mensaheng mababasa ng inyong mga manonood. Iwanang blangko kung nais gamitin ang default na pagbati.
                </span>
              </label>
            </Step>

            <Step number="2" title="Video ng Ngaroling">
              {/* On desktop the dropzone stretches to fill the column */}
              <div className="lg:flex lg:flex-1 lg:flex-col [&>*]:flex-1">
                <FileDropzone
                  id="video-input"
                  label="Video ng inyong karoling"
                  buttonLabel="Upload Video"
                  hint="MP4, MOV, o WebM. Hanggang 150 MB."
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

            <Step number="3" title="GCash QR Code">
              <div className="lg:flex lg:flex-1 lg:flex-col [&>*]:flex-1">
                <FileDropzone
                  id="qr-input"
                  label="Inyong GCash QR code"
                  buttonLabel="Upload QR"
                  hint="PNG, JPG, o JPEG. Hanggang 5 MB."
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
              <p className="text-xs text-ink/60">Huwag isara ang pahina hanggang lumabas ang inyong link.</p>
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
                {busy ? 'Ginagawa…' : 'Continue'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}