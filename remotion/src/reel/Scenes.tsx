import React from "react";
import { interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { Bean, Chick, Note, Tray } from "./Cartoon";
import { C, EASE, F } from "./theme";

export const FLOOR = 1290;
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = { ...cl, easing: EASE };
const useT = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return f / fps;
};
const appear = (t: number, at: number, d = 0.42) => interpolate(t, [at, at + d], [0, 1], ease);

export const Floor: React.FC<{ o?: number }> = ({ o = 1 }) => (
  <g opacity={o}>
    <rect x={0} y={FLOOR} width={1080} height={4} fill={C.text} opacity={0.12} />
  </g>
);

export const Label: React.FC<{ x: number; y: number; text: string; p: number; color?: string; size?: number; bg?: string }> = ({
  x,
  y,
  text,
  p,
  color = C.text,
  size = 40,
  bg = C.surface,
}) => {
  const w = text.length * size * 0.52 + 56;
  return (
    <g transform={`translate(${x} ${y + (1 - p) * 16})`} opacity={p}>
      <rect x={-w / 2} y={-size * 0.9} width={w} height={size * 1.8} rx={size * 0.9} fill={bg} stroke={color} strokeOpacity={0.35} strokeWidth={2} />
      <text x={0} y={size * 0.34} textAnchor="middle" fontFamily={F.ar} fontWeight={600} fontSize={size} fill={color} direction="rtl">
        {text}
      </text>
    </g>
  );
};

// ---------- 1. Hook: "the best" podium vs your own stairs ----------
export const Stairs: React.FC<{ p: number; steps?: number; x0?: number }> = ({ p, steps = 5, x0 = 840 }) => (
  <g>
    {Array.from({ length: steps }).map((_, i) => {
      const q = interpolate(p, [i / steps, (i + 1) / steps], [0, 1], ease);
      return (
        <rect
          key={i}
          x={x0 - (i + 1) * 130}
          y={FLOOR - (i + 1) * 70}
          width={130}
          height={(i + 1) * 70}
          rx={10}
          fill={C.surface}
          stroke={C.text}
          strokeOpacity={0.12}
          opacity={q}
          transform={`translate(0 ${(1 - q) * 30})`}
        />
      );
    })}
  </g>
);

export const HookScene: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT();
  const half = dur * 0.45;
  const crowdOut = interpolate(t, [half - 0.3, half + 0.3], [1, 0], ease);
  const stairsP = interpolate(t, [half, half + 1.2], [0, 1], cl);
  const climb = interpolate(t, [half + 1, dur - 0.4], [0, 4], cl);
  const step = Math.floor(climb);
  const frac = climb - step;
  const hopY = Math.sin(Math.min(1, frac * 2.2) * Math.PI) * 40;
  const bx = 840 - 65 - step * 130 - (frac > 0.45 ? 130 * EASE(Math.min(1, (frac - 0.45) / 0.4)) : 0);
  const by = FLOOR - 70 - step * 70 - (frac > 0.45 ? 70 * EASE(Math.min(1, (frac - 0.45) / 0.4)) : 0) - hopY;
  return (
    <g>
      <Floor />
      {/* crowd fighting for one top spot */}
      <g opacity={crowdOut}>
        <rect x={430} y={900} width={220} height={FLOOR - 900} rx={14} fill={C.surface} />
        <path d="M 490 840 l 25 -55 l 25 35 l 25 -45 l 25 45 l 25 -35 l 25 55 Z" fill={C.accent} transform={`translate(0 ${Math.sin(t * 3) * 6})`} />
        <text x={540} y={990} textAnchor="middle" fontFamily={F.ar} fontWeight={700} fontSize={44} fill={C.text}>
          الأفضل
        </text>
        {[200, 330, 750, 880, 300, 800].map((x, i) => (
          <Bean
            key={i}
            x={x + Math.sin(t * 7 + i) * 14}
            y={FLOOR - (i > 3 ? 0 : 0)}
            s={i > 3 ? 0.55 : 0.68}
            color={i % 2 ? "#8C948F" : "#B9B3A6"}
            mood="sad"
            look={x < 540 ? 1 : -1}
            armUp={0.5 + Math.sin(t * 9 + i) * 0.5}
            bob={Math.abs(Math.sin(t * 8 + i))}
          />
        ))}
      </g>
      {/* your own stairs */}
      <Stairs p={stairsP} />
      <g opacity={appear(t, half + 0.6)}>
        <Bean x={bx} y={by + 70} s={0.62} mood="happy" look={-1} bob={frac < 0.45 ? frac * 2 : 0} />
      </g>
      {[0, 1, 2, 3].map((i) => (
        <Label key={i} x={840 - 65 - (i + 1) * 130} y={FLOOR - (i + 2) * 70 - 300} text="+١" p={step > i ? 1 : 0} color={C.positive} size={34} />
      ))}
    </g>
  );
};

// ---------- 2. You compete with others' destinies ----------
const Card: React.FC<{ x: number; y: number; icon: "house" | "car" | "cup"; p: number; t: number; i: number }> = ({ x, y, icon, p, t, i }) => (
  <g transform={`translate(${x} ${y + Math.sin(t * 1.6 + i) * 14}) scale(${0.85 + p * 0.15})`} opacity={p}>
    <rect x={-110} y={-100} width={220} height={200} rx={28} fill={C.surface} stroke={C.text} strokeOpacity={0.15} strokeWidth={2} />
    {icon === "house" && <path d="M -50 30 v -50 l 50 -40 l 50 40 v 50 Z" fill={C.text} opacity={0.85} />}
    {icon === "car" && (
      <g fill={C.text} opacity={0.85}>
        <rect x={-62} y={-10} width={124} height={40} rx={14} />
        <path d="M -36 -10 l 16 -28 h 44 l 16 28 Z" />
        <circle cx={-34} cy={34} r={14} fill={C.bg} stroke={C.text} strokeWidth={6} />
        <circle cx={34} cy={34} r={14} fill={C.bg} stroke={C.text} strokeWidth={6} />
      </g>
    )}
    {icon === "cup" && (
      <g fill={C.text} opacity={0.85}>
        <path d="M -40 -50 h 80 v 20 q 0 50 -40 56 q -40 -6 -40 -56 Z" />
        <rect x={-8} y={24} width={16} height={22} />
        <rect x={-34} y={44} width={68} height={14} rx={6} />
      </g>
    )}
    <text x={0} y={84} textAnchor="middle" fontFamily={F.ar} fontWeight={600} fontSize={30} fill={C.accent}>
      قدَرُه
    </text>
  </g>
);

export const OthersScene: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT();
  const turn = dur * 0.55;
  const cardsOut = interpolate(t, [turn - 0.2, turn + 0.4], [1, 0], ease);
  const plant = interpolate(t, [turn + 0.2, turn + 1.6], [0, 1], ease);
  return (
    <g>
      <Floor />
      <g opacity={cardsOut}>
        <Card x={250} y={720} icon="house" p={appear(t, 0.2)} t={t} i={0} />
        <Card x={540} y={620} icon="car" p={appear(t, 0.6)} t={t} i={1} />
        <Card x={830} y={720} icon="cup" p={appear(t, 1.0)} t={t} i={2} />
      </g>
      <Bean x={540 + plant * 80} y={FLOOR} s={0.78} mood={plant > 0.5 ? "happy" : "sad"} look={plant > 0.3 ? -1 : 0} />
      {/* own plant */}
      <g transform={`translate(380 ${FLOOR})`} opacity={plant}>
        <rect x={-50} y={-70} width={100} height={70} rx={12} fill={C.accent} />
        <path d={`M 0 -70 v ${-140 * plant}`} stroke={C.positive} strokeWidth={10} strokeLinecap="round" />
        <ellipse cx={-34} cy={-70 - 110 * plant} rx={36 * plant} ry={18 * plant} fill={C.positive} transform={`rotate(-30 -34 ${-70 - 110 * plant})`} />
        <ellipse cx={34} cy={-70 - 150 * plant} rx={36 * plant} ry={18 * plant} fill={C.positive} transform={`rotate(30 34 ${-70 - 150 * plant})`} />
      </g>
    </g>
  );
};

// ---------- 3. Story: the dancing chicks at the market ----------
export const MarketScene: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT();
  const beat = t * 2.2; // music pulse
  const buyersIn = interpolate(t, [dur * 0.35, dur * 0.6], [0, 1], ease);
  const taken = interpolate(t, [dur * 0.75, dur * 0.95], [0, 1], ease);
  return (
    <g>
      <Floor />
      {/* seller + table */}
      <Bean x={760} y={FLOOR} s={0.72} hat mood="happy" look={-1} />
      <rect x={300} y={1090} width={420} height={30} rx={12} fill={C.surface} />
      <rect x={330} y={1120} width={24} height={FLOOR - 1120} fill={C.surface} />
      <rect x={666} y={1120} width={24} height={FLOOR - 1120} fill={C.surface} />
      <Tray x={510} y={1080} w={360} />
      {[400, 510, 620].map((x, i) => {
        const ph = Math.sin(beat * Math.PI + i * 1.3);
        const gone = i === 0 ? taken : 0;
        return (
          <Chick
            key={i}
            x={x - gone * 260}
            y={1066 - gone * 120}
            s={0.8}
            lift={ph}
            hop={Math.max(0, ph) * 0.3}
            look={-0.5}
            opacity={1 - gone * 0.2}
          />
        );
      })}
      {/* speaker + notes */}
      <rect x={830} y={980} width={90} height={110} rx={16} fill={C.surface} />
      <circle cx={875} cy={1035} r={26} fill={C.bg} stroke={C.text} strokeOpacity={0.3} strokeWidth={4} />
      {[0, 1, 2].map((i) => {
        const ph = (t * 0.6 + i / 3) % 1;
        return <Note key={i} x={880 - ph * 260 + i * 30} y={950 - ph * 260} s={0.9} opacity={Math.sin(ph * Math.PI)} />;
      })}
      {/* buyers rush in */}
      {[0, 1, 2].map((i) => (
        <Bean
          key={i}
          x={-120 + buyersIn * (220 - i * 70)}
          y={FLOOR}
          s={0.62 - i * 0.05}
          color={i ? "#B9B3A6" : C.text}
          mood="happy"
          look={1}
          bob={Math.abs(Math.sin(t * 8 + i))}
          opacity={buyersIn}
        />
      ))}
    </g>
  );
};

// ---------- 4. At home: it won't dance ----------
export const HomeScene: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT();
  const q = appear(t, dur * 0.35, 0.3);
  const try2 = Math.floor(t / 0.9) % 2;
  return (
    <g>
      <Floor />
      {/* window + speaker = home */}
      <rect x={120} y={640} width={240} height={280} rx={20} fill={C.surface} />
      <rect x={236} y={640} width={8} height={280} fill={C.bg} />
      <rect x={120} y={776} width={240} height={8} fill={C.bg} />
      <rect x={800} y={1160} width={90} height={130} rx={16} fill={C.surface} />
      {[0, 1].map((i) => {
        const ph = (t * 0.6 + i / 2) % 1;
        return <Note key={i} x={820 - ph * 220} y={1120 - ph * 200} s={0.8} opacity={Math.sin(ph * Math.PI)} />;
      })}
      <Chick x={420} y={FLOOR} s={1.05} look={try2 ? 0.6 : -0.6} />
      <Bean x={640} y={FLOOR} s={0.78} mood={q > 0.5 ? "sad" : "calm"} look={-1} armUp={q * 0.4} />
      <g opacity={q} transform={`translate(420 ${1060 - q * 20})`}>
        <circle r={54} fill={C.surface} stroke={C.accent} strokeWidth={4} />
        <text y={22} textAnchor="middle" fontFamily={F.ar} fontWeight={700} fontSize={64} fill={C.accent}>
          ؟
        </text>
      </g>
    </g>
  );
};

// ---------- 5. Reveal: the plate was hot ----------
export const RevealScene: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT();
  const heat = interpolate(t, [dur * 0.15, dur * 0.55], [0, 1], ease);
  return (
    <g>
      <g transform="translate(540 1150) scale(1.7) translate(-540 -1150)">
        <Tray x={540} y={1150} w={460} heat={heat} t={t} />
        {[430, 540, 650].map((x, i) => {
          const ph = Math.sin(t * 7 + i * 1.7);
          return <Chick key={i} x={x} y={1136} s={0.8} lift={ph * heat} hop={Math.max(0, ph) * 0.25 * heat} look={0} />;
        })}
      </g>
    </g>
  );
};

// ---------- 6. Meaning: you took the chick, not the plate ----------
const HIDDEN = ["دعوة أمّ", "تربية", "صدقة خفيّة", "ابتلاء بالخير", "قدَرُ الله"];
export const MeaningScene: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT();
  const walk = interpolate(t, [0.2, dur * 0.35], [0, 1], ease);
  const pos = [
    [250, 760],
    [830, 760],
    [200, 980],
    [880, 980],
    [540, 660],
  ];
  return (
    <g>
      <Floor />
      <Tray x={540} y={1150} w={380} heat={0.85} t={t} />
      {HIDDEN.map((h, i) => (
        <Label
          key={i}
          x={pos[i][0]}
          y={pos[i][1]}
          text={h}
          p={appear(t, dur * 0.3 + i * (dur * 0.1))}
          color={i === 4 ? C.accent : C.text}
          size={i === 4 ? 44 : 38}
        />
      ))}
      {/* the buyer walks off with only the chick */}
      <Bean x={540 - walk * 380} y={FLOOR} s={0.6} look={1} mood="calm" opacity={1 - walk * 0.4} />
      <Chick x={600 - walk * 380} y={FLOOR - 4} s={0.6} opacity={1 - walk * 0.4} />
    </g>
  );
};

// ---------- 7. Close ----------
export const CloseScene: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT();
  const glow = 0.6 + Math.sin(t * (Math.PI * 2) / 2.4) * 0.2;
  return (
    <g>
      <Floor />
      <Stairs p={1} />
      <ellipse cx={840 - 65 - 4 * 130} cy={FLOOR - 5 * 70 - 160} rx={160} ry={160} fill={C.accent} opacity={glow * 0.35} filter="url(#blur30)" />
      <Bean x={840 - 65 - 4 * 130} y={FLOOR - 5 * 70} s={0.62} mood="happy" look={1} armUp={appear(t, 0.4)} />
      <Label x={540} y={640} text="احفظه لمن يقارن نفسه بالآخرين" p={appear(t, Math.max(0.5, dur - 3.5))} color={C.accent} size={36} />
    </g>
  );
};
