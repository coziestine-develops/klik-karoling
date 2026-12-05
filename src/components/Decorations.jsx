import { useId, useMemo } from 'react';
import bellImg from '../assets/christmas-bell.png';

const INK = '#0B2A20';
const RED = '#C8102E';
const GOLD = '#F2B632';
const CREAM = '#FFF7E8';

/** Falling snow. CSS only, and hidden when the user prefers reduced motion. */
export function Snowfall({ count = 24, className = '' }) {
  const flakes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: `${(i * 37) % 100}%`,
        size: 4 + ((i * 7) % 6),
        dur: `${9 + ((i * 3) % 8)}s`,
        delay: `${-((i * 1.7) % 12)}s`,
        drift: `${((i % 5) - 2) * 16}px`,
      })),
    [count],
  );
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {flakes.map((f) => (
        <span
          key={f.id}
          className="snowflake"
          style={{ left: f.left, width: f.size, height: f.size, '--dur': f.dur, '--delay': f.delay, '--drift': f.drift }}
        />
      ))}
    </div>
  );
}

/* ---------- String lights ---------- */

const BULBS = [RED, GOLD, '#F3F1E7', GOLD, RED, '#F3F1E7'];
const SEGMENT_W = 160;
// y of the sagging wire at x = 20, 60, 100, 140 (quadratic curve from (0,3) to (160,3), control y = 27)
const BULB_POS = [
  [20, 8.5],
  [60, 14.5],
  [100, 14.5],
  [140, 8.5],
];

function LightSegment({ index }) {
  return (
    <svg width={SEGMENT_W} height="42" viewBox={`0 0 ${SEGMENT_W} 42`} className="block flex-none" aria-hidden="true">
      <path d="M0 3 Q80 27 160 3" fill="none" stroke="#DCE4DF" strokeWidth="1.4" />
      {BULB_POS.map(([x, y], i) => {
        const color = BULBS[(index * 3 + i) % BULBS.length];
        return (
          <g key={i} className="twinkle" style={{ '--delay': `${((index * 4 + i) * 0.43) % 3}s` }}>
            <circle cx={x} cy={y + 9} r="10" fill={color} opacity="0.22" />
            <rect x={x - 2} y={y - 1} width="4" height="4" rx="1" fill="#8FA39A" />
            <path
              d={`M${x - 4.5} ${y + 3} h9 q1 9 -4.5 12 q-5.5 -3 -4.5 -12 z`}
              fill={color}
              stroke={INK}
              strokeWidth="0.8"
              strokeOpacity="0.5"
            />
          </g>
        );
      })}
    </svg>
  );
}

/** A long swag of Christmas lights that fills any width. */
export function Lights({ className = '', segments = 22 }) {
  return (
    <div aria-hidden="true" className={`flex w-full overflow-hidden ${className}`}>
      {Array.from({ length: segments }, (_, i) => (
        <LightSegment key={i} index={i} />
      ))}
    </div>
  );
}

/* ---------- Star (logo and tree topper) ---------- */

function starPoints(cx, cy, outer, inner) {
  return Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
  }).join(' ');
}

/** Christmas bell, used as the logo and in the gift popup. */
export function BellMark({ className = 'h-9 w-9' }) {
  return <img src={bellImg} alt="" aria-hidden="true" draggable="false" className={className} />;
}

/* ---------- Hanging ornament ---------- */

export function Ornament({ color = RED, band = GOLD, stringLength = 40, className = '' }) {
  const id = useId();
  const top = stringLength;
  const cy = top + 28;
  const h = cy + 24;
  return (
    <svg viewBox={`0 0 48 ${h}`} className={className} aria-hidden="true">
      <defs>
        <clipPath id={id}>
          <circle cx="24" cy={cy} r="21" />
        </clipPath>
      </defs>
      <line x1="24" y1="0" x2="24" y2={top} stroke="#E4EAE6" strokeWidth="1.6" />
      <rect x="19" y={top} width="10" height="8" rx="2" fill={GOLD} stroke={INK} strokeWidth="2" />
      <circle cx="24" cy={cy} r="21" fill={color} />
      <g clipPath={`url(#${id})`}>
        <path
          d={`M0 ${cy - 4} l6 7 l6 -7 l6 7 l6 -7 l6 7 l6 -7 l6 7 l6 -7`}
          fill="none"
          stroke={band}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path d={`M-2 ${cy + 9} l6 7 l6 -7 l6 7 l6 -7 l6 7 l6 -7 l6 7 l6 -7`} fill="none" stroke={band} strokeWidth="3.2" strokeLinejoin="round" />
        <ellipse cx="16" cy={cy - 12} rx="4" ry="2.4" fill="#fff" opacity="0.35" transform={`rotate(-35 16 ${cy - 12})`} />
      </g>
      <circle cx="24" cy={cy} r="21" fill="none" stroke={INK} strokeWidth="2.4" />
    </svg>
  );
}

/** Star on top of the hero card, with red rays. */
export function StarTopper({ className = '' }) {
  return (
    <svg viewBox="0 0 80 100" className={className} aria-hidden="true">
      <path d="M26 66 L18 94 M40 70 L40 100 M54 66 L62 94" stroke={RED} strokeWidth="4.5" strokeLinecap="round" />
      <polygon points={starPoints(40, 38, 36, 17.5)} fill={GOLD} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <circle cx="40" cy="39" r="9.5" fill={RED} stroke={INK} strokeWidth="2.6" />
      <circle cx="37" cy="36" r="2.2" fill="#fff" opacity="0.7" />
    </svg>
  );
}

/* ---------- Flat, outlined scenery for the CTA band ---------- */

export function OutlineTree({ className = '' }) {
  const dots = [
    [50, 46, RED],
    [38, 66, '#fff'],
    [62, 70, GOLD],
    [50, 88, RED],
    [30, 98, GOLD],
    [72, 100, '#fff'],
  ];
  return (
    <svg viewBox="0 0 100 132" className={className} aria-hidden="true">
      <rect x="41" y="108" width="18" height="21" fill="#8B5A2B" stroke={INK} strokeWidth="3" />
      <polygon points="50,50 92,112 8,112" fill="#2B8257" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <polygon points="50,28 80,76 20,76" fill="#2B8257" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <polygon points="50,12 70,46 30,46" fill="#2B8257" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M33 58 Q50 68 67 58 M24 90 Q50 104 76 90" fill="none" stroke={GOLD} strokeWidth="2.6" strokeLinecap="round" />
      {dots.map(([x, y, c], i) => (
        <circle key={i} cx={x} cy={y} r="3.6" fill={c} stroke={INK} strokeWidth="1.6" />
      ))}
      <polygon points={starPoints(50, 9, 8, 3.8)} fill={GOLD} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

export function OutlineGift({ className = '' }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="6" y="26" width="52" height="34" fill={GOLD} stroke={INK} strokeWidth="3" />
      <rect x="2" y="18" width="60" height="12" fill={GOLD} stroke={INK} strokeWidth="3" />
      <rect x="27" y="18" width="10" height="42" fill={RED} stroke={INK} strokeWidth="3" />
      <path d="M32 18 C20 2 8 10 22 18 Z M32 18 C44 2 56 10 42 18 Z" fill={RED} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}

export { CREAM };
