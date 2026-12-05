import { useMemo } from "react";

const SIZES = [12, 16, 20, 24];
const COLORS = ["#E0F4FF", "#B8E6FF", "#C9E9FF", "#D6F0FF", "#FFFFFF", "#F0F8FF"];
const FLAKE_PATH = "M12 2v20M2 12h20M6 6l12 12M6 18L18 6";

// Movement uses percentages of the container's own height (top) and width (translateX),
// not vh or container-query units. Percentages work in every browser, including older
// iOS Safari and Android WebViews, and they scale to phones, tablets and desktops alike.
// The spin and sway run on separate elements, so the falling animation never re-lays out.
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
@media (prefers-reduced-motion: reduce) {
  .snow-flake { display: none !important; }
}
`;

/**
 * Falling snowflakes. A fixed set of flakes is created once and animated with CSS,
 * so there is no per-frame React work and no new elements are created while it runs.
 * Decorative only: pointer-events are disabled, and the effect is hidden when the
 * user prefers reduced motion.
 *
 * The parent should be positioned (absolute, fixed or relative) with a height of its own.
 * Flakes fall across the full height of that parent on every screen size.
 */
const FallingSnow = ({ count = 40, className = "fixed inset-0" }) => {
  const flakes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const dur = 8 + Math.random() * 4;
        return {
          id: i,
          left: `${Math.random() * 100}%`,
          size: SIZES[Math.floor(Math.random() * SIZES.length)],
          opacity: 0.6 + Math.random() * 0.4,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          drift: `${(Math.random() - 0.5) * 50}px`,
          swayDur: 3 + Math.random() * 3,
          dur,
          spinDur: 4 + Math.random() * 4,
          // Negative delay starts each flake partway down, so the screen is full from the first frame.
          delay: -Math.random() * dur,
        };
      }),
    [count]
  );

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none overflow-hidden ${className}`}
    >
      <style>{STYLES}</style>
      {flakes.map((f) => (
        <span
          key={f.id}
          className="snow-flake"
          style={{
            position: "absolute",
            top: 0,
            left: f.left,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            willChange: "top, transform",
            "--drift": f.drift,
            animation: [
              `snow-fall-smooth ${f.dur}s linear ${f.delay}s infinite`,
              `snow-sway ${f.swayDur}s ease-in-out infinite alternate`,
            ].join(", "),
          }}
        >
          <svg
            viewBox="0 0 24 24"
            width="100%"
            height="100%"
            fill="none"
            stroke={f.color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ display: "block", animation: `snow-spin ${f.spinDur}s linear infinite` }}
          >
            <path d={FLAKE_PATH} />
          </svg>
        </span>
      ))}
    </div>
  );
};

export default FallingSnow;
