import { useRef, useState } from 'react';
import Button from './Button';
import FilePickButton from './FilePickButton';
import { formatBytes } from '../lib/format';

/** Drag-and-drop or click-to-select file area with preview, replace, and remove. */
export default function FileDropzone({
  id, label, hint, accept, kind, file, previewUrl, error, disabled, onSelect, onRemove,
  buttonLabel = 'Pumili ng File',
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const openPicker = () => !disabled && inputRef.current?.click();

  const frame = dragging
    ? 'border-gold bg-gold/10'
    : error
      ? 'border-christmas/60 bg-christmas/5'
      : 'border-forest/25 bg-white';

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-semibold text-ink">{label}</label>
      <div
        onDragOver={(e) => { e.preventDefault(); if (!disabled) setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const dropped = e.dataTransfer.files?.[0];
          if (!disabled && dropped) onSelect(dropped);
        }}
        className={`rounded-3xl border-2 border-dashed p-5 transition duration-200 ${frame} ${disabled ? 'opacity-60' : ''}`}
      >
        {file && previewUrl ? (
          <div className="flex flex-col items-center gap-4">
            {kind === 'video' ? (
              <video src={previewUrl} controls playsInline preload="metadata" className="max-h-60 w-full rounded-2xl bg-forest-night" />
            ) : (
              <img src={previewUrl} alt="Preview ng inyong GCash QR code" className="h-48 w-48 rounded-2xl border border-forest/10 bg-cream object-contain p-2" />
            )}
            <div className="text-center text-sm">
              <p className="max-w-xs truncate font-medium text-ink">{file.name}</p>
              <p className="text-ink/60">{formatBytes(file.size)}</p>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <Button size="sm" variant="secondary" onClick={openPicker} disabled={disabled}>
                <i className="fa-solid fa-arrows-rotate mr-2" aria-hidden="true" />
                Replace
              </Button>

              <Button size="sm" variant="christmas" onClick={onRemove} disabled={disabled}>
                <i className="fa-solid fa-trash-can mr-2" aria-hidden="true" />
                Delete
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-forest/10 text-forest">
              <i className={`fa-solid ${kind === 'video' ? 'fa-photo-film' : 'fa-qrcode'} text-xl`} aria-hidden="true" />
            </span>
            <p className="text-sm text-ink/80">Drop your files here or browse</p>
            <FilePickButton onClick={openPicker} disabled={disabled}>{buttonLabel}</FilePickButton>
          </div>
        )}
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={accept}
          disabled={disabled}
          className="sr-only"
          onChange={(e) => {
            const picked = e.target.files?.[0];
            if (picked) onSelect(picked);
            e.target.value = '';
          }}
        />
      </div>
      <p className={`text-xs ${error ? 'font-medium text-christmas' : 'text-ink/60'}`} role={error ? 'alert' : undefined}>
        {error || hint}
      </p>
    </div>
  );
}