import { useId } from "react";
import type { Stage } from "@/lib/journey";
import { LandmarkArt } from "./Landmarks";

export type SceneStage = Pick<Stage, "id" | "kind" | "sky" | "far" | "ground" | "sun">;

const VIEW = "0 0 800 360";
const FIT = "xMidYMax slice";

const STARS = Array.from({ length: 28 }, (_, i) => ({
  x: (i * 197) % 790 + 6,
  y: (i * 61) % 170 + 8,
  r: i % 5 === 0 ? 1.8 : 1.1,
  delay: -((i * 0.37) % 3),
}));

const CLOUDS = [
  { y: 46, scale: 1, duration: 95, delay: -20 },
  { y: 92, scale: 0.7, duration: 130, delay: -75 },
  { y: 64, scale: 0.85, duration: 110, delay: -50 },
];

/** Everything behind the rider. Fades in when the stage changes. */
export function Backdrop({ stage }: { stage: SceneStage }) {
  const uid = useId().replace(/:/g, "");
  const night = stage.sun === "moon";
  const overcast = stage.sun === "none";
  const [top, horizon] = stage.sky;

  return (
    <svg
      className="scene-layer absolute inset-0 h-full w-full"
      viewBox={VIEW}
      preserveAspectRatio={FIT}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={horizon} />
        </linearGradient>
        <radialGradient id={`glow-${uid}`}>
          <stop offset="0" stopColor="#fff6cf" stopOpacity="0.85" />
          <stop offset="1" stopColor="#fff6cf" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="800" height="360" fill={`url(#sky-${uid})`} />

      {night && STARS.map((s, i) => (
        <circle key={i} className="star" cx={s.x} cy={s.y} r={s.r} fill="#fff" style={{ animationDelay: `${s.delay}s` }} />
      ))}

      {stage.sun === "sun" && (
        <g>
          <circle cx="640" cy="78" r="86" fill={`url(#glow-${uid})`} />
          <circle cx="640" cy="78" r="30" fill="#fff4c2" />
        </g>
      )}
      {night && (
        <g>
          <circle cx="654" cy="64" r="22" fill="#f6f3e4" />
          <circle cx="663" cy="58" r="19" fill={top} opacity="0.92" />
        </g>
      )}

      {/* far hills, drifting slowly */}
      <g className="far-hills" fill={stage.far} opacity="0.42">
        {[0, 800].map((dx) => (
          <path
            key={dx}
            transform={`translate(${dx} 0)`}
            d="M0 272 L0 236 Q50 196 110 232 T230 220 T350 238 T470 206 T590 238 T710 216 T800 232 L800 272Z"
          />
        ))}
      </g>

      {/* clouds */}
      <g fill={overcast ? "#e9edf1" : "#ffffff"} opacity={overcast ? 0.95 : night ? 0.18 : 0.82}>
        {CLOUDS.concat(overcast ? [{ y: 30, scale: 1.2, duration: 160, delay: -90 }] : []).map((c, i) => (
          <g key={i} className="cloud" style={{ animationDuration: `${c.duration}s`, animationDelay: `${c.delay}s` }}>
            <g transform={`translate(0 ${c.y}) scale(${c.scale})`}>
              <ellipse cx="40" cy="20" rx="38" ry="14" />
              <ellipse cx="68" cy="10" rx="26" ry="14" />
              <ellipse cx="20" cy="12" rx="18" ry="10" />
            </g>
          </g>
        ))}
      </g>

      {/* the landmark itself */}
      <g transform="translate(372 82) scale(1.05)">
        <LandmarkArt
          kind={stage.kind}
          c1={stage.far}
          c2={`color-mix(in srgb, ${stage.far} 52%, #ffffff)`}
          cut={horizon}
          glow="#ffd76a"
        />
      </g>

      {/* ground and road */}
      <rect y="262" width="800" height="98" fill={stage.ground} />
      <rect y="262" width="800" height="5" fill="#fff" opacity="0.14" />
      <rect y="304" width="800" height="56" fill="#2f343d" />
      <rect y="304" width="800" height="3" fill="#f2f4f7" opacity="0.55" />
      <rect y="356" width="800" height="4" fill="#f2f4f7" opacity="0.3" />
    </svg>
  );
}

/** The road markings and the motorbike. Drawn once, on top; never restarts. */
export function RiderLayer({ night }: { night: boolean }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox={VIEW}
      preserveAspectRatio={FIT}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`beam-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff6c0" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff6c0" stopOpacity="0" />
        </linearGradient>
      </defs>

      <g className="road-dashes" fill="#f5f7fa" opacity="0.85">
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x={i * 80 - 80} y="331" width="42" height="5" rx="2" />
        ))}
      </g>

      {[
        { y: 286, delay: 0 },
        { y: 300, delay: -0.25 },
        { y: 318, delay: -0.5 },
        { y: 334, delay: -0.15 },
      ].map((l) => (
        <rect key={l.y} className="speed-line" x="132" y={l.y} width="24" height="2.5" rx="1.25" fill="#fff" style={{ animationDelay: `${l.delay}s` }} />
      ))}

      <g transform="translate(176 244)">
        {night && <polygon points="118,44 330,18 330,92" fill={`url(#beam-${uid})`} />}
        <ellipse cx="78" cy="102" rx="78" ry="5" fill="#000" opacity="0.28" />
        <g className="bike">
          <Motorbike />
        </g>
      </g>
    </svg>
  );
}

function Wheel({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r="22" fill="#14161b" />
      <circle cx={cx} cy={cy} r="15" fill="#aeb4c0" />
      <circle cx={cx} cy={cy} r="12.5" fill="#2b2f38" />
      <g className="wheel" stroke="#aeb4c0" strokeWidth="2" strokeLinecap="round">
        <line x1={cx - 11} y1={cy} x2={cx + 11} y2={cy} />
        <line x1={cx} y1={cy - 11} x2={cx} y2={cy + 11} />
        <line x1={cx - 7.8} y1={cy - 7.8} x2={cx + 7.8} y2={cy + 7.8} />
        <line x1={cx - 7.8} y1={cy + 7.8} x2={cx + 7.8} y2={cy - 7.8} />
      </g>
      <circle cx={cx} cy={cy} r="3.5" fill="#d9dde4" />
    </g>
  );
}

function Motorbike() {
  const skin = "#f1c9a5";
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <Wheel cx={28} cy={78} />
      <Wheel cx={128} cy={78} />

      {/* exhaust, swingarm, engine, frame */}
      <path d="M44 80 L8 84" stroke="#8d94a1" strokeWidth="6" />
      <path d="M28 78 L64 72" stroke="#2a2e36" strokeWidth="5" />
      <rect x="56" y="58" width="34" height="22" rx="5" fill="#3b4048" />
      <rect x="62" y="64" width="12" height="8" rx="2" fill="#6b727e" />
      <path d="M104 44 L86 62" stroke="#2a2e36" strokeWidth="6" fill="none" />

      {/* front fork, fender, handlebar, headlight */}
      <path d="M104 40 L126 78" stroke="#aeb4c0" strokeWidth="5" fill="none" />
      <path d="M110 54 Q128 44 148 62" stroke="#e5484d" strokeWidth="5" fill="none" />
      <path d="M102 34 L96 24" stroke="#2a2e36" strokeWidth="5" fill="none" />
      <circle cx="113" cy="44" r="5.5" fill="#fff3b0" stroke="#2a2e36" strokeWidth="2" />

      {/* tank, seat, tail */}
      <path d="M70 44 Q90 32 108 40 L110 52 L74 56Z" fill="#e5484d" />
      <path d="M30 56 Q44 46 74 50 L76 58 L34 62Z" fill="#1f2229" />
      <path d="M12 58 Q24 52 38 56 L34 66 L10 66Z" fill="#e5484d" />

      {/* rider */}
      <path d="M52 52 Q58 22 76 18 L90 28 Q80 40 76 54Z" fill="#2d6cdf" />
      <path d="M58 46 L80 56 L74 76" stroke="#1f3b73" strokeWidth="9" fill="none" />
      <ellipse cx="74" cy="78" rx="8" ry="3.5" fill="#1c1f26" />
      <path d="M80 28 L100 36" stroke="#2d6cdf" strokeWidth="7" fill="none" />
      <circle cx="101" cy="36" r="4" fill={skin} />
      <circle cx="88" cy="14" r="9.5" fill={skin} />
      <path d="M77 14 Q76 1 89 1 Q100 3 99 15 L77 15Z" fill="#ffcf33" />
      <rect x="90" y="9" width="10" height="6" rx="2.5" fill="#1c2a44" opacity="0.85" />
    </g>
  );
}
