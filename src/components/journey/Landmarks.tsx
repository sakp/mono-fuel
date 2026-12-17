import type { LandmarkKind } from "@/lib/journey";

// Hand-drawn SVG silhouettes, one per landmark. Each is drawn in a 240 x 170
// box with its base on y=170. `c1` is the main colour, `c2` a lighter tone for
// detail, `cut` the horizon colour (for arches / openings), `glow` a lit-window colour.

export type Palette = { c1: string; c2: string; cut: string; glow: string };

/** A stepped Thai/Khmer prang tower centred on cx. */
function prang(cx: number, h: number, w: number, base = 170) {
  const y = (f: number) => base - h * f;
  return [
    `M${cx - w} ${base}`,
    `L${cx - w} ${y(0.35)} L${cx - w * 0.75} ${y(0.35)} L${cx - w * 0.75} ${y(0.6)}`,
    `L${cx - w * 0.5} ${y(0.6)} L${cx - w * 0.5} ${y(0.8)} L${cx - w * 0.22} ${y(0.8)}`,
    `L${cx} ${y(1)} L${cx + w * 0.22} ${y(0.8)} L${cx + w * 0.5} ${y(0.8)} L${cx + w * 0.5} ${y(0.6)}`,
    `L${cx + w * 0.75} ${y(0.6)} L${cx + w * 0.75} ${y(0.35)} L${cx + w} ${y(0.35)} L${cx + w} ${base}Z`,
  ].join(" ");
}

/** A lotus-bud tower (Angkor) centred on cx. */
function bud(cx: number, h: number, w: number, base = 170) {
  return `M${cx - w} ${base} L${cx - w} ${base - h * 0.55} Q${cx - w} ${base - h * 0.85} ${cx} ${base - h} Q${cx + w} ${base - h * 0.85} ${cx + w} ${base - h * 0.55} L${cx + w} ${base}Z`;
}

/** An onion dome: a flat base of width 18s centred on cx at height y, bulging out then tapering to a tip. */
function onion(cx: number, y: number, s: number) {
  return `M${cx - 9 * s} ${y} C${cx - 23 * s} ${y - 10 * s} ${cx - 18 * s} ${y - 30 * s} ${cx} ${y - 50 * s} C${cx + 18 * s} ${y - 30 * s} ${cx + 23 * s} ${y - 10 * s} ${cx + 9 * s} ${y}Z`;
}

const Home = ({ c1, c2 }: Palette) => (
  <g>
    <path d="M10 170 L10 128 L52 94 L94 128 L94 170Z" fill={c1} />
    <rect x="40" y="136" width="24" height="34" fill={c2} />
    <rect x="18" y="132" width="14" height="14" fill={c2} />
    <path d="M100 170 L100 140 L134 114 L168 140 L168 170Z" fill={c1} />
    <rect x="122" y="146" width="16" height="24" fill={c2} />
    <rect x="178" y="150" width="52" height="20" fill={c1} />
    <path d="M172 152 L204 128 L236 152Z" fill={c1} />
    <rect x="148" y="40" width="3" height="76" fill={c1} />
    <path d="M151 42 L186 52 L151 62Z" fill={c2} />
    <circle cx="206" cy="108" r="14" fill={c1} />
    <rect x="204" y="118" width="4" height="34" fill={c1} />
  </g>
);

const Ayutthaya = ({ c1, c2 }: Palette) => (
  <g>
    <path d={prang(120, 120, 34)} fill={c1} />
    <path d={prang(48, 80, 24)} fill={c1} />
    <path d={prang(196, 70, 22)} fill={c1} />
    <path d="M0 170 L0 150 L18 150 L18 142 L36 142 L36 160 L70 160 L70 150 L84 150 L84 170Z" fill={c2} />
    <path d="M150 170 L150 156 L166 156 L166 148 L222 148 L222 170Z" fill={c2} opacity="0.85" />
    <rect x="112" y="118" width="16" height="22" rx="8" fill={c2} opacity="0.7" />
  </g>
);

const WatArun = ({ c1, c2 }: Palette) => (
  <g>
    <path d={prang(120, 168, 40)} fill={c1} />
    <path d={prang(52, 90, 22)} fill={c1} />
    <path d={prang(188, 90, 22)} fill={c1} />
    <rect x="116" y="0" width="8" height="16" fill={c2} />
    <rect x="0" y="152" width="240" height="18" fill={c2} opacity="0.75" />
    <rect x="104" y="112" width="32" height="40" rx="14" fill={c2} opacity="0.55" />
  </g>
);

const Angkor = ({ c1, c2 }: Palette) => (
  <g>
    <rect x="14" y="152" width="212" height="18" fill={c1} />
    <rect x="34" y="136" width="172" height="16" fill={c1} />
    <rect x="54" y="120" width="132" height="16" fill={c1} />
    <path d={bud(120, 118, 17, 120)} fill={c1} />
    <path d={bud(78, 84, 13, 120)} fill={c1} />
    <path d={bud(162, 84, 13, 120)} fill={c1} />
    <path d={bud(48, 64, 11, 136)} fill={c1} />
    <path d={bud(192, 64, 11, 136)} fill={c1} />
    <rect x="114" y="132" width="12" height="20" rx="6" fill={c2} />
    <rect x="70" y="140" width="10" height="12" rx="5" fill={c2} />
    <rect x="160" y="140" width="10" height="12" rx="5" fill={c2} />
  </g>
);

const Beach = ({ c1, c2 }: Palette) => (
  <g strokeLinecap="round" fill="none">
    <path d="M70 170 Q78 120 100 64" stroke={c1} strokeWidth="7" />
    <path d="M100 64 Q70 40 36 62 M100 64 Q112 30 150 40 M100 64 Q132 62 150 90 M100 64 Q86 36 58 28 M100 64 Q70 70 56 98" stroke={c1} strokeWidth="6" />
    <path d="M178 170 Q176 130 190 100" stroke={c1} strokeWidth="5" />
    <path d="M190 100 Q168 86 148 100 M190 100 Q196 76 220 78 M190 100 Q212 100 222 120 M190 100 Q170 118 166 130" stroke={c1} strokeWidth="4.5" />
    <path d="M118 166 Q150 176 196 160 L186 172 Q150 178 124 172Z" fill={c2} stroke="none" />
    <path d="M150 164 L150 146 L170 164Z" fill={c1} stroke="none" />
  </g>
);

const Singapore = ({ c1, c2, glow }: Palette) => (
  <g>
    {[[8, 70], [28, 104], [196, 84], [214, 110]].map(([x, h]) => (
      <rect key={x} x={x} y={170 - h} width="18" height={h} fill={c1} />
    ))}
    <path d="M60 170 L66 54 L92 54 L96 170Z" fill={c1} />
    <path d="M104 170 L108 54 L132 54 L136 170Z" fill={c1} />
    <path d="M144 170 L148 54 L174 54 L180 170Z" fill={c1} />
    <path d="M48 52 L192 52 Q204 50 218 40 L204 56 L52 56Z" fill={c2} />
    <rect x="62" y="48" width="130" height="6" rx="3" fill={c1} />
    {[78, 98, 118, 138].map((y) => (
      <g key={y} fill={glow} opacity="0.85">
        <rect x="76" y={y} width="5" height="5" />
        <rect x="116" y={y} width="5" height="5" />
        <rect x="158" y={y} width="5" height="5" />
      </g>
    ))}
    <path d="M196 170 Q200 140 214 132 Q222 150 230 170Z" fill={c2} opacity="0.8" />
  </g>
);

const Taj = ({ c1, c2, cut }: Palette) => (
  <g>
    <rect x="22" y="152" width="196" height="18" fill={c1} />
    <rect x="76" y="92" width="88" height="60" fill={c1} />
    <path d="M96 92 Q96 38 120 38 Q144 38 144 92Z" fill={c1} />
    <rect x="119" y="14" width="2" height="26" fill={c1} />
    <circle cx="120" cy="14" r="3" fill={c1} />
    <path d="M106 152 L106 112 Q120 90 134 112 L134 152Z" fill={cut} opacity="0.8" />
    <circle cx="82" cy="88" r="8" fill={c1} />
    <circle cx="158" cy="88" r="8" fill={c1} />
    <rect x="34" y="62" width="11" height="90" fill={c1} />
    <rect x="195" y="62" width="11" height="90" fill={c1} />
    <path d="M31 62 Q39.5 40 48 62Z" fill={c1} />
    <path d="M192 62 Q200.5 40 209 62Z" fill={c1} />
    <rect x="30" y="100" width="19" height="4" fill={c2} />
    <rect x="191" y="100" width="19" height="4" fill={c2} />
  </g>
);

const GreatWall = ({ c1, c2 }: Palette) => (
  <g>
    <path d="M0 170 L0 118 L36 84 L70 108 L112 52 L150 96 L192 66 L240 112 L240 170Z" fill={c1} opacity="0.9" />
    <path d="M0 126 L36 92 L70 116 L112 60 L150 104 L192 74 L240 120" stroke={c2} strokeWidth="7" fill="none" strokeLinejoin="round" />
    {[[36, 92], [112, 60], [192, 74]].map(([x, y]) => (
      <g key={x}>
        <rect x={x - 11} y={y - 24} width="22" height="26" fill={c2} />
        <path d={`M${x - 12} ${y - 24} h5 v-5 h4 v5 h6 v-5 h4 v5 h5`} fill="none" stroke={c2} strokeWidth="3" />
        <rect x={x - 3} y={y - 16} width="6" height="9" fill={c1} />
      </g>
    ))}
  </g>
);

const Fuji = ({ c1, c2 }: Palette) => (
  <g>
    <path d="M0 170 L88 32 Q120 14 152 32 L240 170Z" fill={c1} />
    <path d="M88 32 Q120 14 152 32 L164 52 L146 46 L132 62 L118 46 L102 60 L84 54Z" fill="#f4f6fb" />
    <path d="M0 170 L52 118 L96 170Z" fill={c2} opacity="0.45" />
    <rect x="176" y="112" width="5" height="58" fill="#d64541" />
    <rect x="212" y="112" width="5" height="58" fill="#d64541" />
    <rect x="170" y="106" width="53" height="6" rx="2" fill="#d64541" />
    <rect x="176" y="120" width="41" height="4" fill="#d64541" />
  </g>
);

const Dubai = ({ c1, c2, glow }: Palette) => (
  <g>
    {[[10, 64], [34, 92], [58, 54], [168, 76], [194, 100], [218, 60]].map(([x, h]) => (
      <g key={x}>
        <rect x={x} y={170 - h} width="20" height={h} fill={c1} opacity="0.9" />
        <rect x={x + 5} y={170 - h + 10} width="3" height="3" fill={glow} opacity="0.9" />
        <rect x={x + 12} y={170 - h + 26} width="3" height="3" fill={glow} opacity="0.9" />
      </g>
    ))}
    <path
      d="M100 170 L102 124 L108 124 L110 92 L114 92 L116 62 L118 62 L119 28 L120 0 L121 28 L122 62 L124 62 L126 92 L130 92 L132 124 L138 124 L140 170Z"
      fill={c2}
    />
    <path d="M120 0 L121 28 L122 62 L124 62 L126 92 L130 92 L132 124 L138 124 L140 170 L120 170Z" fill={c1} opacity="0.35" />
  </g>
);

const Sydney = ({ c1, c2 }: Palette) => {
  const shell = "M0 0 C0 -45 25 -75 70 -85 C58 -50 62 -20 70 0Z";
  return (
    <g>
      <path d="M0 150 Q70 40 130 90" stroke={c1} strokeWidth="5" fill="none" opacity="0.5" />
      <rect x="6" y="148" width="228" height="22" fill={c1} />
      <g transform="translate(16 150)">
        <path d={shell} fill={c2} />
        <path d={shell} fill={c1} opacity="0.18" transform="translate(16 0) scale(0.8)" />
      </g>
      <g transform="translate(116 150) scale(0.78)">
        <path d={shell} fill={c2} />
      </g>
      <g transform="translate(150 150) scale(-0.55 0.55) translate(-60 0)">
        <path d={shell} fill={c2} />
      </g>
      <g transform="translate(224 150) scale(-1 1)">
        <path d={shell} fill={c2} opacity="0.95" />
      </g>
    </g>
  );
};

const Giza = ({ c1, c2 }: Palette) => (
  <g>
    <path d="M6 170 L78 44 L150 170Z" fill={c1} />
    <path d="M78 44 L150 170 L78 170Z" fill="#000" opacity="0.18" />
    <path d="M112 170 L172 82 L232 170Z" fill={c1} />
    <path d="M172 82 L232 170 L172 170Z" fill="#000" opacity="0.18" />
    <path d="M0 170 L34 130 L60 170Z" fill={c2} opacity="0.85" />
    <path d="M200 170 L216 146 L240 170Z" fill={c2} opacity="0.8" />
  </g>
);

const Moscow = ({ c1 }: Palette) => (
  <g>
    <rect x="102" y="76" width="36" height="94" fill={c1} />
    <path d="M98 76 L120 14 L142 76Z" fill="#a83a3a" />
    <path d={onion(120, 16, 0.62)} fill="#e0b050" />
    <rect x="52" y="104" width="22" height="66" fill={c1} />
    <path d={onion(63, 104, 1)} fill="#3e8f5a" />
    <rect x="166" y="104" width="22" height="66" fill={c1} />
    <path d={onion(177, 104, 1)} fill="#3f6fb5" />
    <rect x="24" y="126" width="18" height="44" fill={c1} />
    <path d={onion(33, 126, 0.78)} fill="#c8453a" />
    <rect x="198" y="126" width="18" height="44" fill={c1} />
    <path d={onion(207, 126, 0.78)} fill="#8e4aa8" />
    <rect x="76" y="136" width="88" height="34" fill={c1} />
    <circle cx="120" cy="-15" r="2.5" fill="#e0b050" />
  </g>
);

const Colosseum = ({ c1, cut }: Palette) => (
  <g>
    <path d="M8 170 L8 92 Q8 52 120 52 Q150 52 174 60 L190 80 L206 72 L226 88 L232 104 L232 170Z" fill={c1} />
    {[62, 96, 130].map((y) =>
      Array.from({ length: 8 }, (_, i) => 26 + i * 25).map((x) => (
        <path key={`${y}-${x}`} d={`M${x} ${y + 24} v-14 a7 7 0 0 1 14 0 v14Z`} fill={cut} opacity={y === 62 && x > 150 ? 0 : 0.85} />
      )),
    )}
  </g>
);

const Eiffel = ({ glow }: Palette) => {
  const iron = "#c99a3b";
  return (
    <g>
      <path d="M78 170 Q108 112 115 62 L117 20 L120 0 L123 20 L125 62 Q132 112 162 170 L148 170 Q130 128 120 106 Q110 128 92 170Z" fill={iron} />
      <rect x="102" y="90" width="36" height="6" fill={iron} />
      <rect x="108" y="54" width="24" height="5" fill={iron} />
      <path d="M96 150 Q120 118 144 150" stroke={iron} strokeWidth="4" fill="none" />
      <path d="M104 126 L136 126 M110 108 L130 108 M114 80 L126 80 M116 40 L124 40" stroke="#7a5a1f" strokeWidth="2" />
      <path d="M100 170 L134 106 M140 170 L106 106 M112 90 L128 62 M128 90 L112 62" stroke="#7a5a1f" strokeWidth="1.5" opacity="0.8" />
      {[[92, 96], [148, 96], [112, 56], [128, 56], [120, 18]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="2" fill={glow} />
      ))}
    </g>
  );
};

const BigBen = ({ c1, c2, glow }: Palette) => (
  <g>
    <rect x="100" y="44" width="40" height="126" fill={c1} />
    <rect x="96" y="40" width="48" height="8" fill={c1} />
    <path d="M100 40 L120 0 L140 40Z" fill={c1} />
    <rect x="94" y="62" width="6" height="24" fill={c1} />
    <rect x="140" y="62" width="6" height="24" fill={c1} />
    <circle cx="120" cy="70" r="14" fill={glow} opacity="0.95" />
    <path d="M120 70 V60 M120 70 L128 74" stroke={c1} strokeWidth="2" />
    <rect x="108" y="92" width="6" height="16" rx="3" fill={c2} />
    <rect x="126" y="92" width="6" height="16" rx="3" fill={c2} />
    <rect x="148" y="116" width="86" height="54" fill={c1} />
    {[154, 172, 190, 208, 224].map((x) => (
      <path key={x} d={`M${x - 3} 116 L${x} 100 L${x + 3} 116Z`} fill={c1} />
    ))}
    {[156, 176, 196, 216].map((x) => (
      <rect key={x} x={x} y="130" width="6" height="14" rx="3" fill={c2} opacity="0.7" />
    ))}
    <rect x="6" y="142" width="86" height="28" fill={c1} opacity="0.85" />
  </g>
);

const GoldenGate = ({ c1 }: Palette) => {
  const orange = "#d9543b";
  return (
    <g>
      <path d="M0 170 L0 128 L240 128 L240 170Z" fill={c1} opacity="0.35" />
      <rect x="0" y="118" width="240" height="6" fill={orange} />
      {[70, 170].map((x) => (
        <g key={x} fill={orange}>
          <rect x={x - 9} y="18" width="5" height="150" />
          <rect x={x + 4} y="18" width="5" height="150" />
          {[34, 62, 90].map((y) => (
            <rect key={y} x={x - 9} y={y} width="18" height="4" />
          ))}
        </g>
      ))}
      <path d="M0 108 Q35 100 70 22 Q120 112 170 22 Q205 100 240 108" stroke={orange} strokeWidth="2.5" fill="none" />
      {[90, 110, 130, 150].map((x) => (
        <rect key={x} x={x} y={44 + Math.abs(x - 120) * 0.0 + (120 - Math.abs(x - 120)) * 0.62} width="1.5" height={118 - (44 + (120 - Math.abs(x - 120)) * 0.62)} fill={orange} opacity="0.7" />
      ))}
      <ellipse cx="120" cy="150" rx="140" ry="12" fill="#fff" opacity="0.38" />
      <ellipse cx="60" cy="132" rx="90" ry="8" fill="#fff" opacity="0.3" />
    </g>
  );
};

const Liberty = ({ c1, c2 }: Palette) => {
  const green = "#6fb5a0";
  return (
    <g>
      {[[6, 74], [26, 104], [48, 62], [178, 88], [198, 116], [218, 70]].map(([x, h]) => (
        <rect key={x} x={x} y={170 - h} width="18" height={h} fill={c1} opacity="0.85" />
      ))}
      <path d="M86 170 L92 128 L148 128 L154 170Z" fill={c2} />
      <rect x="98" y="116" width="44" height="14" fill={c2} />
      <path d="M104 118 L108 74 Q110 58 120 54 Q130 58 132 74 L136 118Z" fill={green} />
      <circle cx="120" cy="46" r="8" fill={green} />
      {[[-18, 0], [-9, -6], [0, -9], [9, -6], [18, 0]].map(([dx, dy], i) => (
        <path key={i} d={`M${120 + dx * 0.45} ${42 + dy * 0.4} L${120 + dx} ${34 + dy * 1.4}`} stroke={green} strokeWidth="3" strokeLinecap="round" />
      ))}
      <path d="M130 62 L142 28" stroke={green} strokeWidth="7" strokeLinecap="round" />
      <path d="M142 28 L140 14 Q147 6 150 14 L148 26Z" fill="#ffb84d" />
      <rect x="100" y="76" width="9" height="14" fill={green} transform="rotate(-12 104 83)" />
    </g>
  );
};

const Christ = ({ c1, c2 }: Palette) => (
  <g>
    <path d="M0 170 L0 126 Q56 82 116 90 Q184 100 240 138 L240 170Z" fill={c1} />
    <path d="M178 170 Q196 118 214 150 L240 150 L240 170Z" fill={c2} opacity="0.55" />
    <path d="M112 90 L113 40 L127 40 L128 90Z" fill="#e9ecef" />
    <path d="M70 52 L170 52 L168 60 L112 60 L72 60Z" fill="#e9ecef" />
    <circle cx="120" cy="32" r="7" fill="#e9ecef" />
    <path d="M112 60 L108 92 L132 92 L128 60Z" fill="#e9ecef" />
  </g>
);

const Machu = ({ c1, c2 }: Palette) => (
  <g>
    <path d="M112 170 L134 18 Q146 10 156 30 L184 170Z" fill={c1} />
    <path d="M0 170 L0 112 L36 112 L36 122 L70 122 L70 132 L110 132 L110 142 L150 142 L150 152 L204 152 L204 162 L240 162 L240 170Z" fill={c2} />
    <path d="M0 112 L36 112 M36 122 L70 122 M70 132 L110 132 M110 142 L150 142" stroke={c1} strokeWidth="2" opacity="0.6" />
    {[[44, 122], [92, 132], [124, 142]].map(([x, y]) => (
      <g key={x}>
        <rect x={x} y={y - 12} width="16" height="12" fill={c1} />
        <path d={`M${x - 2} ${y - 12} L${x + 8} ${y - 22} L${x + 18} ${y - 12}Z`} fill={c1} />
      </g>
    ))}
    <g fill={c1} transform="translate(176 112)">
      <ellipse cx="14" cy="22" rx="14" ry="8" />
      <path d="M22 18 L27 5 L31 6 L28 20Z" />
      <ellipse cx="31" cy="4" rx="5.5" ry="3.2" transform="rotate(-12 31 4)" />
      <path d="M28 1 L28.6 -4 L30.8 1Z M32 1 L33.6 -4 L34.8 2Z" />
      {[4, 10, 19, 25].map((x) => (
        <rect key={x} x={x} y="26" width="3" height="14" />
      ))}
      <circle cx="0" cy="20" r="3" />
    </g>
  </g>
);

const SHAPES: Record<LandmarkKind, (p: Palette) => React.ReactElement> = {
  home: Home,
  ayutthaya: Ayutthaya,
  "wat-arun": WatArun,
  angkor: Angkor,
  beach: Beach,
  singapore: Singapore,
  taj: Taj,
  greatwall: GreatWall,
  fuji: Fuji,
  dubai: Dubai,
  sydney: Sydney,
  giza: Giza,
  moscow: Moscow,
  colosseum: Colosseum,
  eiffel: Eiffel,
  bigben: BigBen,
  goldengate: GoldenGate,
  liberty: Liberty,
  christ: Christ,
  machu: Machu,
};

export function LandmarkArt({ kind, ...palette }: { kind: LandmarkKind } & Palette) {
  const Shape = SHAPES[kind];
  return <Shape {...palette} />;
}
