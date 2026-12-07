import { useMemo } from 'react';

const SIZES = [12, 16, 20];
const COLORS = ['#FFFFFF', '#F2FAFF', '#DDEFFA'];
const FLAKE_PATH = 'M12 2v20M2 12h20M6 6l12 12M6 18L18 6';

// Performance: every animation moves or rotates an element with transform only, so the browser
// runs it on the compositor instead of re-laying out the page each frame. Each flake is three
// nested layers: the outer one falls, the middle one sways, the SVG spins. The outline is a
// second, wider stroke under the flake rather than a CSS drop-shadow filter, which is costly
// to repaint on every frame.
const STYLES = `
@keyframes snow-fall-smooth {
  from { transform: translate3d(0, -12vh, 0); }
  to   { transform: translate3d(0, 112vh, 0); }
}
@keyframes snow-sway {
  from { transform: translate3d(calc(var(--drift) * -1), 0, 0); }
  to   { transform: translate3d(var(--drift), 0, 0); }
}
@keyframes snow-spin {
  to { transform: rotate(360deg); }
}
.snow-flake, .snow-sway, .snow-spin { will-change: transform; }
/* Reduced motion keeps the snow visible but still. Flakes stay where they were placed. */
@media (prefers-reduced-motion: reduce) {
  .snow-flake, .snow-sway, .snow-spin { animation: none !important; }
  .snow-flake { transform: translate3d(0, var(--static-y), 0) !important; }
}
`;

/**
 * Snow across the whole viewport, on every device. Decorative only: pointer-events are disabled,
 * so it never blocks taps or the video controls.
 */
const FallingSnow = ({ count, className = 'fixed inset-0' }) => {
  const total = count ?? (typeof window !== 'undefined' && window.innerWidth < 640 ? 22 : 36);

  const flakes = useMemo(
    () =>
      Array.from({ length: total }, (_, i) => {
        const dur = 10 + Math.random() * 6;
        return {
          id: i,
          left: `${Math.random() * 100}%`,
          size: SIZES[Math.floor(Math.random() * SIZES.length)],
          opacity: 0.8 + Math.random() * 0.2,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          drift: `${(Math.random() - 0.5) * 60}px`,
          swayDur: 3 + Math.random() * 3,
          dur,
          spinDur: 6 + Math.random() * 5,
          // A negative delay starts each flake partway down, so the screen is full from the first frame.
          delay: -Math.random() * dur,
          staticY: `${Math.round(Math.random() * 100)}vh`,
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
            '--drift': f.drift,
            '--static-y': f.staticY,
            animation: `snow-fall-smooth ${f.dur}s linear ${f.delay}s infinite`,
          }}
        >
          <span
            className="snow-sway"
            style={{
              display: 'block',
              width: '100%',
              height: '100%',
              animation: `snow-sway ${f.swayDur}s ease-in-out infinite alternate`,
            }}
          >
            <svg
              className="snow-spin"
              viewBox="0 0 24 24"
              width="100%"
              height="100%"
              fill="none"
              strokeLinecap="round"
              style={{ display: 'block', animation: `snow-spin ${f.spinDur}s linear infinite` }}
            >
              {/* Dark outline under a light flake, so it reads on both the cream and green sections. */}
              <path d={FLAKE_PATH} stroke="#0b2a20" strokeOpacity="0.45" strokeWidth="4" />
              <path d={FLAKE_PATH} stroke={f.color} strokeWidth="2" />
            </svg>
          </span>
        </span>
      ))}
    </div>
  );
};

export default FallingSnow;
