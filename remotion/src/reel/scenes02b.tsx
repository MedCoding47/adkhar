// Reel 02B — "أنت ضيف عزيز": not a number, the world was prepared for you.
import React from "react";
import { interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { Bean, mix } from "./Cartoon";
import { FLOOR, Floor, Label } from "./Scenes";
import { C, EASE, F } from "./theme";

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = { ...cl, easing: EASE };
const useT = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return f / fps;
};
const appear = (t: number, at: number, d = 0.42) => interpolate(t, [at, at + d], [0, 1], ease);

// ---------- crowd: one among billions, like an ant ----------
const CrowdScene: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT();
  const z = interpolate(t, [0.3, dur * 0.7], [1, 0.16], ease);
  const dots = 420;
  return (
    <g>
      {Array.from({ length: dots }).map((_, i) => {
        const x = random(`cx${i}`) * 1080;
        const y = 560 + random(`cy${i}`) * 760;
        const d = Math.hypot(x - 540, y - 1000);
        const p = interpolate(t, [0.3 + (d / 700) * dur * 0.5, 0.6 + (d / 700) * dur * 0.5], [0, 1], cl);
        return <circle key={i} cx={x + Math.sin(t * 3 + i) * 3} cy={y} r={5} fill={C.text} opacity={0.22 * p} />;
      })}
      <g transform={`translate(540 1000) scale(${z}) translate(-540 -1000)`}>
        <Bean x={540} y={1000 + 330} s={1} mood={z < 0.5 ? "sad" : "calm"} />
      </g>
      <Label x={540} y={1260} text="واحد من ٨ مليار" p={appear(t, dur * 0.55)} size={40} />
    </g>
  );
};

// ---------- guesthouse: everything prepared before the guest arrives ----------
const GuesthouseScene: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT();
  const step = (i: number) => appear(t, 0.3 + i * (dur * 0.13), 0.4);
  const door = appear(t, dur * 0.72, 0.6);
  return (
    <g>
      <Floor />
      {/* lamps switching on */}
      {[300, 780].map((x, i) => (
        <g key={i}>
          <rect x={x - 3} y={560} width={6} height={110} fill={C.text} opacity={0.4} />
          <path d={`M ${x - 50} 700 L ${x + 50} 700 L ${x + 30} 660 L ${x - 30} 660 Z`} fill={step(i) > 0.5 ? C.glow : C.surface} />
          <ellipse cx={x} cy={760} rx={140} ry={90} fill={C.glow} opacity={0.25 * step(i)} filter="url(#blur30)" />
        </g>
      ))}
      {/* table set piece by piece */}
      <rect x={250} y={1110} width={580} height={26} rx={12} fill={C.surface} />
      <rect x={290} y={1136} width={22} height={FLOOR - 1136} fill={C.surface} />
      <rect x={768} y={1136} width={22} height={FLOOR - 1136} fill={C.surface} />
      {[340, 460, 620, 740].map((x, i) => (
        <g key={i} opacity={step(2 + (i % 2))} transform={`translate(0 ${(1 - step(2 + (i % 2))) * -20})`}>
          <ellipse cx={x} cy={1102} rx={48} ry={10} fill={C.text} />
          {i % 2 ? <rect x={x - 14} y={1040} width={28} height={56} rx={8} fill={C.positive} /> : <circle cx={x} cy={1078} r={22} fill={C.accent} />}
        </g>
      ))}
      <g opacity={step(4)}>
        <path d="M 540 1040 q -30 -50 0 -90 q 30 40 0 90" fill={C.accent} />
        <rect x={528} y={1040} width={24} height={60} rx={6} fill={C.text} />
      </g>
      {/* the door opens: you arrive */}
      <g opacity={door}>
        <ellipse cx={920} cy={1000} rx={170} ry={240} fill={C.glow} opacity={0.3} filter="url(#blur30)" />
        <rect x={860} y={860} width={130} height={FLOOR - 860} rx={18} fill={mix(C.surface, C.glow, door * 0.7)} />
        <Bean x={925} y={FLOOR} s={0.45} mood="happy" look={-1} />
      </g>
    </g>
  );
};

// ---------- zero: you feel like nothing… then the light finds you ----------
const ZeroScene: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT();
  const light = appear(t, dur * 0.32, 0.9);
  const s = interpolate(t, [0, dur * 0.3], [0.7, 0.32], ease) + light * 0.38;
  const labels = ["الجنّة لأجلك", "سجدت الملائكة لأبيك آدم", "أنت المقصود"];
  return (
    <g>
      <Floor />
      <circle cx={540} cy={1050} r={250} fill="none" stroke={C.text} strokeWidth={26} opacity={0.18 * (1 - light)} />
      <path d={`M ${430} 560 L ${650} 560 L ${760} ${FLOOR} L ${320} ${FLOOR} Z`} fill={C.glow} opacity={0.18 * light} filter="url(#blur12)" />
      <ellipse cx={540} cy={FLOOR} rx={220} ry={34} fill={C.glow} opacity={0.4 * light} />
      <Bean x={540} y={FLOOR} s={s} mood={light > 0.5 ? "happy" : "sad"} color={mix("#8C948F", C.text, light)} armUp={light > 0.9 ? appear(t, dur * 0.6) : 0} />
      {labels.map((l, i) => (
        <Label
          key={i}
          x={i === 2 ? 540 : i === 0 ? 270 : 760}
          y={i === 2 ? 640 : 780 + i * 10}
          text={l}
          p={appear(t, dur * 0.45 + i * dur * 0.15)}
          color={i === 2 ? C.accent : C.text}
          size={i === 2 ? 46 : 32}
        />
      ))}
    </g>
  );
};

// ---------- colors: a grey world gets painted, seasons turn ----------
const FLOWER_COLORS = ["#FF7A3D", "#E5484D", "#FFD45C", "#B98CFF", "#3FB8AF", "#FF9BC2"];
const SKY = ["#9CC8E8", "#5FA8E0", "#F28C5B", "#1B2440"];
const ColorsScene: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT();
  const paint = interpolate(t, [0.3, dur * 0.35], [0, 1], ease);
  const dayP = interpolate(t, [dur * 0.35, dur * 0.95], [0, 3], cl);
  const k = Math.min(2, Math.floor(dayP));
  const sky = mix(SKY[k], SKY[k + 1], dayP - k);
  const skyCol = mix("#2A302D", sky, paint);
  const sunA = Math.PI - (dayP / 3) * Math.PI;
  return (
    <g>
      <rect x={60} y={560} width={960} height={FLOOR - 560} rx={40} fill={skyCol} />
      <circle cx={540 + Math.cos(sunA) * 360} cy={1150 - Math.sin(sunA) * 480} r={56} fill={mix("#5B625E", dayP > 2.4 ? "#F2EBDD" : "#FFD45C", paint)} />
      <path d="M 60 1150 Q 300 1000 540 1120 T 1020 1080 L 1020 1290 L 60 1290 Z" fill={mix("#3A403C", "#3FB8AF", paint)} />
      <path d="M 60 1210 Q 360 1130 640 1200 T 1020 1180 L 1020 1290 L 60 1290 Z" fill={mix("#30362F", "#2E8F6B", paint)} />
      {Array.from({ length: 12 }).map((_, i) => {
        const x = 110 + i * 78 + random(`fx${i}`) * 20;
        const bloom = interpolate(paint, [i / 14, i / 14 + 0.25], [0, 1], cl);
        return (
          <g key={i} transform={`translate(${x} ${1250 - random(`fy${i}`) * 40})`}>
            <rect x={-3} y={0} width={6} height={40} fill={mix("#4A504C", "#2E8F6B", bloom)} />
            {[0, 72, 144, 216, 288].map((r) => (
              <ellipse key={r} cx={0} cy={-14} rx={9 * (0.4 + bloom * 0.6)} ry={16 * (0.4 + bloom * 0.6)} transform={`rotate(${r} 0 0)`} fill={mix("#5B625E", FLOWER_COLORS[i % 6], bloom)} />
            ))}
            <circle r={7} fill={mix("#6B706C", "#FFD45C", bloom)} />
          </g>
        );
      })}
      <g>
        {["الشتاء", "المطر", "الصيف", "الخريف"].map((s, i) => (
          <Label key={i} x={880 - i * 240} y={630} text={s} p={appear(t, dur * 0.4 + i * dur * 0.12) * (i === Math.min(3, Math.floor(interpolate(t, [dur * 0.4, dur * 0.95], [0, 4], cl))) ? 1 : 0.45)} size={30} color={C.text} />
        ))}
      </g>
    </g>
  );
};

// ---------- guest: you are an honoured guest ----------
const GuestScene: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT();
  const glow = 0.55 + Math.sin(t * 2.6) * 0.15;
  return (
    <g>
      <Floor />
      <ellipse cx={540} cy={1020} rx={260} ry={340} fill={C.glow} opacity={glow * 0.35} filter="url(#blur30)" />
      <rect x={400} y={720} width={280} height={FLOOR - 720} rx={140} fill={mix(C.surface, C.glow, 0.55)} />
      <rect x={360} y={FLOOR - 12} width={360} height={14} rx={7} fill={C.accent} />
      <Bean x={540} y={FLOOR - 12} s={0.7} mood="happy" armUp={appear(t, 0.4)} />
      <Label x={540} y={640} text="شاركه مع من يشعر أنه بلا قيمة" p={appear(t, Math.max(0.5, dur - 3))} color={C.accent} size={34} />
    </g>
  );
};

export const SCENES_02B: Record<string, React.FC<{ dur: number }>> = {
  crowd: CrowdScene,
  guesthouse: GuesthouseScene,
  zero: ZeroScene,
  colors: ColorsScene,
  guest: GuestScene,
};
