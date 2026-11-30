// Reel 02A — "لا تستعجل نجاحك": six stages, months, years, step by step.
import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Bean } from "./Cartoon";
import { FLOOR, Floor, Label, Stairs } from "./Scenes";
import { C, EASE, F } from "./theme";

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = { ...cl, easing: EASE };
const useT = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return f / fps;
};
const appear = (t: number, at: number, d = 0.42) => interpolate(t, [at, at + d], [0, 1], ease);
export const arNum = (n: number) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);

// ---------- cosmos: the word "كُن" and a forming universe ----------
const CosmosScene: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT();
  const word = appear(t, 0.2, 0.6);
  const orbits = [180, 280, 380];
  return (
    <g>
      <circle cx={540} cy={920} r={150 + Math.sin(t * 2.6) * 8} fill={C.accent} opacity={0.18 * word} filter="url(#blur30)" />
      <text x={540} y={960} textAnchor="middle" fontFamily={F.accent} fontWeight={700} fontSize={150} fill={C.text} opacity={word}>
        كُن
      </text>
      {orbits.map((r, i) => {
        const p = appear(t, 0.6 + i * dur * 0.15, 0.8);
        const a = t * (0.5 - i * 0.12) + i * 2;
        return (
          <g key={i} opacity={p}>
            <ellipse cx={540} cy={920} rx={r} ry={r * 0.38} fill="none" stroke={C.text} strokeOpacity={0.14} strokeWidth={2} />
            <circle cx={540 + Math.cos(a) * r} cy={920 + Math.sin(a) * r * 0.38} r={[18, 28, 22][i] * p} fill={[C.positive, C.glow, C.text][i]} />
          </g>
        );
      })}
    </g>
  );
};

// ---------- stages: six tiles light up one by one ----------
const StageIcon: React.FC<{ k: number }> = ({ k }) => {
  const s = { fill: C.text } as const;
  if (k === 0) return <g>{[0, 45, 90, 135].map((r) => <rect key={r} x={-4} y={-40} width={8} height={80} rx={4} transform={`rotate(${r})`} {...s} />)}</g>;
  if (k === 1) return <g><circle r={30} {...s} /><ellipse rx={50} ry={14} fill="none" stroke={C.text} strokeWidth={5} /></g>;
  if (k === 2) return <path d="M -50 30 L -10 -35 L 10 0 L 25 -20 L 55 30 Z" {...s} />;
  if (k === 3) return <path d="M -50 0 q 12 -16 25 0 t 25 0 t 25 0 t 25 0 M -50 22 q 12 -16 25 0 t 25 0 t 25 0 t 25 0" stroke={C.text} strokeWidth={6} fill="none" strokeLinecap="round" />;
  if (k === 4) return <g><rect x={-6} y={0} width={12} height={36} {...s} /><circle cy={-12} r={30} fill={C.positive} /></g>;
  return <path d="M 0 -38 L 11 -12 L 38 -12 L 16 5 L 24 32 L 0 16 L -24 32 L -16 5 L -38 -12 L -11 -12 Z" fill={C.glow} />;
};

const StagesScene: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT();
  return (
    <g>
      {Array.from({ length: 6 }).map((_, i) => {
        const col = 2 - (i % 3); // right-to-left order
        const row = Math.floor(i / 3);
        const x = 230 + col * 310;
        const y = 760 + row * 330;
        const on = appear(t, 0.3 + i * ((dur - 1) / 6), 0.35);
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(${0.92 + on * 0.08})`}>
            <rect x={-130} y={-130} width={260} height={260} rx={36} fill={C.surface} stroke={on > 0.5 ? C.accent : C.text} strokeOpacity={on > 0.5 ? 0.9 : 0.12} strokeWidth={4} />
            <g opacity={0.25 + on * 0.75} transform="translate(0 -14)">
              <StageIcon k={i} />
            </g>
            <text x={0} y={102} textAnchor="middle" fontFamily={F.ar} fontWeight={700} fontSize={38} fill={on > 0.5 ? C.accent : C.textDim}>
              {arNum(i + 1)}
            </text>
          </g>
        );
      })}
    </g>
  );
};

// ---------- months: a seed of life grows inside a ring of months ----------
const MonthsScene: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT();
  const prog = interpolate(t, [0.4, dur - 0.6], [0, 9], cl);
  const m = Math.min(9, Math.max(1, Math.ceil(prog)));
  return (
    <g>
      {Array.from({ length: 9 }).map((_, i) => {
        const a = -Math.PI / 2 - (i / 9) * Math.PI * 2;
        const on = prog > i;
        return <circle key={i} cx={540 + Math.cos(a) * 270} cy={930 + Math.sin(a) * 270} r={on ? 22 : 14} fill={on ? C.accent : C.surface} stroke={C.text} strokeOpacity={0.15} strokeWidth={2} />;
      })}
      <circle cx={540} cy={930} r={60 + prog * 16} fill={C.glow} opacity={0.16} filter="url(#blur30)" />
      <circle cx={540} cy={930} r={30 + prog * 11} fill={C.surface} stroke={C.glow} strokeWidth={4} strokeOpacity={0.6} />
      <path d="M 0 18 C -40 -10 -22 -42 0 -22 C 22 -42 40 -10 0 18 Z" transform={`translate(540 ${934}) scale(${1 + prog * 0.32})`} fill={C.accent} />
      <text x={540} y={1300} textAnchor="middle" fontFamily={F.ar} fontWeight={700} fontSize={56} fill={C.text}>
        {`الشهر ${arNum(m)}`}
      </text>
    </g>
  );
};

// ---------- tree: seed → tree → fruit across years ----------
const TreeScene: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT();
  const g = interpolate(t, [0.3, dur * 0.8], [0, 1], cl);
  const fruit = appear(t, dur * 0.8, 0.5);
  const year = Math.min(3, Math.max(1, Math.ceil(g * 3)));
  const trunkH = 40 + g * 330;
  return (
    <g>
      <Floor />
      <ellipse cx={540} cy={FLOOR} rx={240} ry={40} fill={C.surface} />
      <rect x={530 - g * 14} y={FLOOR - trunkH} width={20 + g * 28} height={trunkH} rx={10} fill="#6B5545" />
      {g > 0.2 &&
        [
          [540, FLOOR - trunkH - 40, 150],
          [430, FLOOR - trunkH + 40, 110],
          [650, FLOOR - trunkH + 40, 110],
        ].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r * interpolate(g, [0.2 + i * 0.1, 0.8], [0, 1], cl)} fill={C.positive} opacity={0.92} />)}
      {[
        [490, FLOOR - trunkH - 60],
        [600, FLOOR - trunkH - 20],
        [420, FLOOR - trunkH + 60],
        [670, FLOOR - trunkH + 70],
        [545, FLOOR - trunkH + 10],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={20 * appear(t, dur * 0.8 + i * 0.12, 0.3)} fill={C.accent} />
      ))}
      <Label x={540} y={720} text={`سنة ${arNum(year)}`} p={1} color={fruit > 0.5 ? C.accent : C.text} size={44} />
    </g>
  );
};

// ---------- rush: one giant leap… and a fall ----------
const RushScene: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT();
  const jump = interpolate(t, [dur * 0.25, dur * 0.6], [0, 1], cl);
  const fall = interpolate(t, [dur * 0.6, dur * 0.8], [0, 1], { ...cl, easing: (x) => x * x });
  const x = 820 - jump * 300 + fall * 120;
  const peak = Math.sin(jump * Math.PI * 0.62) * 520;
  const y = FLOOR - (jump < 1 ? peak : peak * (1 - fall));
  const landed = fall >= 1;
  return (
    <g>
      <Floor />
      <Stairs p={1} />
      <g transform={`translate(${840 - 65 - 4 * 130} ${FLOOR - 5 * 70})`}>
        <rect x={-4} y={-150} width={8} height={150} fill={C.text} />
        <path d={`M 4 -150 L 90 ${-125 + Math.sin(t * 4) * 6} L 4 -100 Z`} fill={C.accent} />
      </g>
      <Bean x={x} y={y} s={0.6} mood={landed ? "sad" : jump > 0 ? "surprised" : "happy"} look={-1} armUp={jump > 0 && !landed ? 1 : 0} bob={landed ? 0.6 : 0} />
      <g opacity={landed ? appear(t, dur * 0.8, 0.25) : 0}>
        <Label x={x} y={FLOOR - 470} text="!" p={1} color={C.alert} size={52} />
      </g>
    </g>
  );
};

// ---------- steps: step by step… you arrive ----------
const StepsScene: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT();
  const climb = interpolate(t, [0.4, dur - 1.6], [0, 5], cl);
  const step = Math.min(4, Math.floor(climb));
  const frac = climb >= 5 ? 1 : climb - Math.floor(climb);
  const arrived = climb >= 5;
  const move = frac > 0.45 ? EASE(Math.min(1, (frac - 0.45) / 0.4)) : 0;
  const hop = Math.sin(Math.min(1, frac * 2.2) * Math.PI) * 40;
  const s0 = arrived ? 4 : step - 1;
  const bx = s0 < 0 ? 900 - move * 125 : 840 - 65 - s0 * 130 - (arrived ? 0 : move * 130);
  const by = s0 < 0 ? FLOOR - move * 70 - hop : FLOOR - 70 - s0 * 70 - (arrived ? 0 : move * 70) - (arrived ? 0 : hop);
  const glow = arrived ? 0.5 + Math.sin(t * 2.6) * 0.15 : 0;
  return (
    <g>
      <Floor />
      <Stairs p={1} />
      <ellipse cx={840 - 65 - 4 * 130} cy={FLOOR - 5 * 70 - 160} rx={170} ry={170} fill={C.accent} opacity={glow * 0.5} filter="url(#blur30)" />
      <g transform={`translate(${840 - 65 - 4 * 130 - 40} ${FLOOR - 5 * 70})`}>
        <rect x={-4} y={-150} width={8} height={150} fill={C.text} />
        <path d={`M 4 -150 L 90 ${-125 + Math.sin(t * 4) * 6} L 4 -100 Z`} fill={C.accent} />
      </g>
      <Bean x={bx} y={by} s={0.6} mood="happy" look={-1} armUp={arrived ? appear(t, dur - 1.6) : 0} bob={frac < 0.45 && !arrived ? frac * 2 : 0} />
      {[0, 1, 2, 3, 4].map((i) => (
        <text key={i} x={840 - 65 - i * 130} y={FLOOR - i * 70 - 20} textAnchor="middle" fontFamily={F.ar} fontWeight={700} fontSize={34} fill={climb > i + 0.5 ? C.positive : C.textDim}>
          {arNum(i + 1)}
        </text>
      ))}
      <Label x={540} y={640} text="احفظه ليوم تستعجل فيه" p={appear(t, Math.max(0.5, dur - 3))} color={C.accent} size={36} />
    </g>
  );
};

export const SCENES_02A: Record<string, React.FC<{ dur: number }>> = {
  cosmos: CosmosScene,
  stages: StagesScene,
  months: MonthsScene,
  tree: TreeScene,
  rush: RushScene,
  steps: StepsScene,
};
