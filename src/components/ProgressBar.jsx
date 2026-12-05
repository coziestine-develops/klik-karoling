export default function ProgressBar({ value, label }) {
  const pct = Math.round(Math.min(Math.max(value, 0), 1) * 100);
  return (
    <div className="w-full">
      <div className="mb-1.5 flex justify-between text-xs font-medium text-ink/75">
        <span>{label}</span>
        <span>{pct}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-forest/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <div className="h-full rounded-full bg-gradient-to-r from-christmas to-gold transition-[width] duration-200" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
