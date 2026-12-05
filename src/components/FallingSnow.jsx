import { useMemo } from 'react';

const SIZES = [10, 14, 18, 22];
const COLORS = ['#FFFFFF', '#F2FAFF', '#DDEFFA', '#FFFFFF'];
const FLAKE_PATH = 'M12 2v20M2 12h20M6 6l12 12M6 18L18 6';

// Movement uses percentages of the layer's own height (top) and width (translateX), so it fits
// phones, tablets, and desktops. The spin and sway run on separate elements from the fall.
const STYLES = `
@keyframes snow-fall-smooth {
  from { top: -10%; }
  to   { top: 110%; }
}
@keyframes snow-sway {
  from { transform: translate3d(calc(var(--drift) * -1), 0, 0); }
  to   { transform: translate3d(var(--drift), 0, 0); }
}
@keyframes snow-spin {
  to { transform: rotate(360deg); }
}
/* Reduced motion keeps the snow visible but still. Flakes stay where they were placed. */
@media (prefers-reduced-motion: reduce) {
  .snow-flake, .snow-flake * { animation: none !important; }
  .snow-flake { top: var(--static-top) !important; }
}
`;

/**
 * Snow that covers the whole screen, on every device.
 * The layer is fixed to the viewport, so flakes fall across the visible screen while the
 * user scrolls. The count depends on screen width, so a phone is not left with a few flakes.
 * Each flake has a faint dark outline, so it stays visible on the cream sections as well as the green ones.
 * Decorative only: pointer-events are disabled, so it never blocks taps or the video controls.
 */
const FallingSnow = ({ count, className = 'fixed inset-0' }) => {
  const total = count ?? (typeof window !== 'undefined' && window.innerWidth < 640 ? 36 : 64);

  const flakes = useMemo(
    () =>
      Array.from({ length: total }, (_, i) => {
        const dur = 9 + Math.random() * 6;
        return {
          id: i,
          left: `${Math.random() * 100}%`,
          size: SIZES[Math.floor(Math.random() * SIZES.length)],
          opacity: 0.75 + Math.random() * 0.25,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          drift: `${(Math.random() - 0.5) * 60}px`,
          swayDur: 3 + Math.random() * 3,
          dur,
          spinDur: 5 + Math.random() * 5,
          // A negative delay starts each flake partway down, so the screen is full from the first frame.
          delay: -Math.random() * dur,
          staticTop: `${Math.round(Math.random() * 100)}%`,
        };
      }),
    [total],
  );

  return (
    <div aria-hidden="true" className={`pointer-events-none z-[5] overflow-hidden ${className}`}>
      <style>{STYLES}</style>
      {flakes.map((f) => (
        <span
          key={f.id}
          className="snow-flake"
          style={{
            position: 'absolute',
            top: 0,
            left: f.left,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            filter: 'drop-shadow(0 0 1.5px rgba(11, 42, 32, 0.55))',
            willChange: 'top, transform',
            '--drift': f.drift,
            '--static-top': f.staticTop,
            animation: [
              `snow-fall-smooth ${f.dur}s linear ${f.delay}s infinite`,
              `snow-sway ${f.swayDur}s ease-in-out infinite alternate`,
            ].join(', '),
          }}
        >
          <svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke={f.color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
            style={{ display: 'block', animation: `snow-spin ${f.spinDur}s linear infinite` }}>
            <path d={FLAKE_PATH} />
          </svg>
        </span>
      ))}
    </div>
  );
};

export default FallingSnow;
