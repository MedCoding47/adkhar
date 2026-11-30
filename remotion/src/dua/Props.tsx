// Symbol props: one object per line that pops in with a bounce and floats above the
// character (the "one idea = one object" touch). Drawn in our warm gold style.
// t = seconds since the line started; the prop sits centred at (x, y).
import React from "react";
import { interpolate, random, spring } from "remotion";

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const GOLD = "#F2C48A", GOLD2 = "#C8914F", CREAM = "#FFF3DC", INK = "#2A1E16", OK = "#5FC48C", NO = "#E0645A";

type PP = { t: number; u: string; fps: number };

// pop: 0 -> 1 with overshoot, staggered by `delay` seconds
const pop = (t: number, fps: number, delay = 0) =>
  spring({ frame: Math.max(0, (t - delay) * fps), fps, config: { damping: 9, stiffness: 140, mass: 0.7 } });

const Halo: React.FC<{ u: string; k: string; r: number; c?: string; o?: number }> = ({ u, k, r, c = GOLD, o = 0.55 }) => (
  <>
    <defs>
      <radialGradient id={`${u}-${k}`}>
        <stop offset="0" stopColor={c} stopOpacity={o} />
        <stop offset="0.45" stopColor={c} stopOpacity={o * 0.3} />
        <stop offset="1" stopColor={c} stopOpacity={0} />
      </radialGradient>
    </defs>
    <circle r={r} fill={`url(#${u}-${k})`} />
  </>
);

export const Sparkles: React.FC<{ t: number; seed: string; n?: number; r?: number }> = ({ t, seed, n = 10, r = 230 }) => (
  <g>
    {Array.from({ length: n }).map((_, i) => {
      const a = random(`${seed}a${i}`) * Math.PI * 2, d = r * (0.55 + random(`${seed}d${i}`) * 0.6);
      const ph = random(`${seed}p${i}`) * 3, sp = 1.4 + random(`${seed}s${i}`) * 1.6;
      const k = Math.max(0, Math.sin(t * sp + ph));
      const s = (6 + random(`${seed}z${i}`) * 9) * k;
      return (
        <path key={i} transform={`translate(${Math.cos(a) * d} ${Math.sin(a) * d})`}
          d={`M 0 ${-s} Q 0 0 ${s} 0 Q 0 0 0 ${s} Q 0 0 ${-s} 0 Q 0 0 0 ${-s} Z`} fill={CREAM} opacity={0.9 * k} />
      );
    })}
  </g>
);

const Badge: React.FC<{ x: number; y: number; ok: boolean; s: number }> = ({ x, y, ok, s }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle r={26} fill={ok ? OK : NO} stroke={CREAM} strokeWidth={4} />
    <path d={ok ? "M -11 1 L -3 9 L 12 -8" : "M -9 -9 L 9 9 M 9 -9 L -9 9"} stroke="#fff" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </g>
);

// ---------- props ----------
const Star: React.FC<PP> = ({ t, u, fps }) => {
  const s = pop(t, fps);
  return (
    <g transform={`scale(${s}) rotate(${t * 12})`}>
      <Halo u={u} k="h" r={230} c={CREAM} o={0.7} />
      <path d="M 0 -78 Q 8 -8 78 0 Q 8 8 0 78 Q -8 8 -78 0 Q -8 -8 0 -78 Z" fill={CREAM} />
      <circle r={16} fill="#fff" />
    </g>
  );
};

const Crown: React.FC<PP> = ({ t, u, fps }) => {
  const s = pop(t, fps);
  return (
    <g transform={`scale(${s})`}>
      <Halo u={u} k="h" r={240} />
      <path d="M -110 50 L -120 -50 L -60 0 L 0 -80 L 60 0 L 120 -50 L 110 50 Z" fill={GOLD} stroke={GOLD2} strokeWidth={6} strokeLinejoin="round" />
      <rect x={-112} y={50} width={224} height={30} rx={8} fill={GOLD2} />
      {[-120, 0, 120].map((x, i) => <circle key={i} cx={x} cy={x === 0 ? -86 : -56} r={13} fill={CREAM} />)}
      {[-60, 0, 60].map((x, i) => <circle key={i} cx={x} cy={65} r={8} fill={i === 1 ? NO : "#7FB7E8"} />)}
    </g>
  );
};

const Heart: React.FC<PP> = ({ t, u, fps }) => {
  const s = pop(t, fps) * (1 + Math.sin(t * 5) * 0.04);
  return (
    <g transform={`scale(${s})`}>
      <Halo u={u} k="h" r={240} c="#FFB59A" />
      <path d="M 0 70 C -120 -10, -90 -110, 0 -50 C 90 -110, 120 -10, 0 70 Z" fill="#F08F7A" stroke={CREAM} strokeWidth={5} />
      <path d="M -50 -45 Q -70 -30 -66 -8" stroke="#fff" strokeWidth={8} strokeLinecap="round" fill="none" opacity={0.6} />
    </g>
  );
};

const Globe: React.FC<PP> = ({ t, u, fps }) => {
  const s = pop(t, fps), ring = interpolate(t, [0.2, 0.9], [0, 1], cl);
  return (
    <g transform={`scale(${s})`}>
      <Halo u={u} k="h" r={260} c="#9BD3E8" o={0.45} />
      <defs><clipPath id={`${u}-gc`}><circle r={120} /></clipPath></defs>
      <circle r={120} fill="#5BB3D0" />
      <g clipPath={`url(#${u}-gc)`}>
        <g transform={`translate(${((t * 30) % 240) - 120} 0)`}>
          {[-240, 0, 240].map((o) => (
            <g key={o} transform={`translate(${o} 0)`} fill="#9CCB7A">
              <path d="M -70 -60 Q -20 -90 10 -50 Q 30 -10 -20 0 Q -60 20 -80 -20 Z" />
              <path d="M 30 20 Q 80 0 90 50 Q 60 90 20 70 Z" />
            </g>
          ))}
        </g>
      </g>
      <circle r={120} fill="none" stroke={CREAM} strokeWidth={4} opacity={0.6} />
      <ellipse rx={190} ry={48} fill="none" stroke={CREAM} strokeWidth={3} strokeDasharray="10 12" opacity={0.8 * ring} transform={`rotate(-14) scale(${ring})`} strokeDashoffset={-t * 40} />
    </g>
  );
};

const Shield: React.FC<PP> = ({ t, u, fps }) => {
  const s = pop(t, fps);
  return (
    <g transform={`scale(${s})`}>
      <Halo u={u} k="h" r={240} />
      <path d="M 0 -110 L 95 -70 Q 95 60 0 115 Q -95 60 -95 -70 Z" fill={GOLD} stroke={CREAM} strokeWidth={6} />
      <path d="M 0 -80 L 68 -52 Q 68 44 0 85 Z" fill={GOLD2} opacity={0.6} />
      <path d="M -34 0 L -8 26 L 38 -24" stroke="#fff" strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </g>
  );
};

// prayer beads: beads light up one by one, with a counter
const Tasbih: React.FC<PP & { n?: number }> = ({ t, u, fps, n = 33 }) => {
  const s = pop(t, fps), lit = Math.floor(interpolate(t, [0.3, 3.2], [0, n], cl));
  return (
    <g transform={`scale(${s})`}>
      <Halo u={u} k="h" r={250} />
      {Array.from({ length: n }).map((_, i) => {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2;
        return <circle key={i} cx={Math.cos(a) * 120} cy={Math.sin(a) * 120} r={11} fill={i < lit ? CREAM : "#8C6A44"} stroke={GOLD2} strokeWidth={2} />;
      })}
      <path d="M 0 120 L 0 175" stroke={GOLD2} strokeWidth={5} />
      <circle cx={0} cy={185} r={14} fill={GOLD} />
    </g>
  );
};

const Scale: React.FC<PP> = ({ t, u, fps }) => {
  const s = pop(t, fps), tip = interpolate(t, [0.6, 1.4], [0, 9], cl) + Math.sin(t * 2) * 1.2;
  return (
    <g transform={`scale(${s})`}>
      <Halo u={u} k="h" r={250} />
      <rect x={-6} y={-90} width={12} height={190} fill={GOLD2} />
      <path d="M -60 100 L 60 100 L 40 80 L -40 80 Z" fill={GOLD} />
      <g transform={`rotate(${-tip} 0 -90)`}>
        <rect x={-150} y={-96} width={300} height={10} rx={5} fill={GOLD} />
        {[-140, 140].map((x, i) => (
          <g key={i} transform={`translate(${x} -90) rotate(${tip})`}>
            <path d="M 0 0 L -45 80 M 0 0 L 45 80" stroke={GOLD2} strokeWidth={3} />
            <path d="M -55 80 Q 0 120 55 80 Z" fill={GOLD} />
            <Badge x={0} y={50} ok={i === 0} s={pop(t, fps, 0.5 + i * 0.25)} />
          </g>
        ))}
      </g>
      <circle cy={-96} r={12} fill={CREAM} />
    </g>
  );
};

// sea foam, dark specks (sins) dissolving into light
const Foam: React.FC<PP> = ({ t, u, fps }) => {
  const s = pop(t, fps), clean = interpolate(t, [0.8, 2.6], [0, 1], cl);
  return (
    <g transform={`scale(${s})`}>
      <Halo u={u} k="h" r={260} c="#A6D8E8" o={0.4} />
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M -200 ${30 + i * 40} ${Array.from({ length: 9 }).map((_, k) => `Q ${-175 + k * 50} ${10 + i * 40 + Math.sin(t * 2 + k + i) * 10} ${-150 + k * 50} ${30 + i * 40}`).join(" ")}`}
          stroke={i === 0 ? CREAM : "#8FC7D8"} strokeWidth={10 - i * 2} fill="none" strokeLinecap="round" opacity={1 - i * 0.25} />
      ))}
      {Array.from({ length: 26 }).map((_, i) => {
        const x = -180 + random(`${u}fx${i}`) * 360, y = -110 + random(`${u}fy${i}`) * 120 - clean * 60 * random(`${u}fv${i}`);
        const r = 6 + random(`${u}fr${i}`) * 9;
        const dark = random(`${u}fd${i}`) < 0.5;
        return <circle key={i} cx={x} cy={y} r={r * (dark ? 1 - clean * 0.4 : 1)} fill={dark ? (clean > random(`${u}fc${i}`) ? CREAM : "#3B3640") : "#E8F6FA"} opacity={dark ? 0.95 : 0.8} />;
      })}
    </g>
  );
};

const Scroll: React.FC<PP> = ({ t, u, fps }) => {
  const s = pop(t, fps), open = interpolate(t, [0.15, 0.7], [0.05, 1], cl);
  return (
    <g transform={`scale(${s})`}>
      <Halo u={u} k="h" r={240} />
      <rect x={-120} y={-95 * open} width={240} height={190 * open} fill="#F6E7C8" />
      {[0, 1, 2, 3].map((i) => <rect key={i} x={-80} y={(-55 + i * 32) * open} width={i === 3 ? 100 : 160} height={8 * open} rx={4} fill="#C9A878" />)}
      {[-1, 1].map((k) => <rect key={k} x={-140} y={k * 95 * open - 14} width={280} height={28} rx={14} fill={GOLD2} />)}
      <Badge x={-60} y={150} ok s={pop(t, fps, 0.8)} />
      <Badge x={60} y={150} ok={false} s={pop(t, fps, 1.0)} />
    </g>
  );
};

const Gift: React.FC<PP> = ({ t, u, fps }) => {
  const s = pop(t, fps), lid = interpolate(t, [1.2, 1.7], [0, -70], cl), glow = interpolate(t, [1.2, 2], [0, 1], cl);
  return (
    <g transform={`scale(${s})`}>
      <Halo u={u} k="h" r={260 + glow * 80} c={CREAM} o={0.4 + glow * 0.4} />
      <rect x={-100} y={-40} width={200} height={140} rx={10} fill={GOLD} />
      <rect x={-16} y={-40} width={32} height={140} fill="#E07A8A" />
      <g transform={`translate(0 ${lid}) rotate(${lid / 6})`}>
        <rect x={-115} y={-75} width={230} height={40} rx={10} fill={GOLD2} />
        <rect x={-16} y={-75} width={32} height={40} fill="#E07A8A" />
        <path d="M 0 -75 C -60 -130, -70 -70, 0 -75 C 70 -70, 60 -130, 0 -75" fill="#E07A8A" />
      </g>
    </g>
  );
};

const Burst: React.FC<PP> = ({ t, u, fps }) => {
  const s = pop(t, fps);
  return (
    <g transform={`scale(${s})`}>
      <g transform={`rotate(${t * 10})`}>
        {Array.from({ length: 14 }).map((_, i) => (
          <path key={i} d="M -14 0 L 14 0 L 40 420 L -40 420 Z" fill={CREAM} opacity={0.16} transform={`rotate(${(i * 360) / 14})`} />
        ))}
      </g>
      <Halo u={u} k="h" r={300} c={CREAM} o={0.9} />
      <circle r={60} fill="#fff" opacity={0.9} />
    </g>
  );
};

// eight arches; doors swing open one after another
const Gates: React.FC<PP> = ({ t, u, fps }) => {
  const s = pop(t, fps);
  return (
    <g transform={`scale(${s})`}>
      <Halo u={u} k="h" r={330} c={CREAM} o={0.55} />
      {Array.from({ length: 8 }).map((_, i) => {
        const row = i < 4 ? 0 : 1, col = i % 4;
        const x = -165 + col * 110, y = row ? 55 : -85;
        const op = interpolate(t, [0.4 + i * 0.22, 0.75 + i * 0.22], [1, 0.12], cl);
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path d="M -40 60 L -40 -20 Q -40 -62 0 -66 Q 40 -62 40 -20 L 40 60 Z" fill="#FFF8E8" stroke={GOLD} strokeWidth={5} />
            <rect x={-36} y={-40} width={36 * op} height={98} fill={GOLD2} />
            <rect x={36 - 36 * op} y={-40} width={36 * op} height={98} fill={GOLD2} />
          </g>
        );
      })}
    </g>
  );
};

const Kaaba: React.FC<PP> = ({ t, u, fps }) => {
  const s = pop(t, fps);
  return (
    <g transform={`scale(${s})`}>
      <Halo u={u} k="h" r={260} c={CREAM} />
      <path d="M -110 -60 L 30 -90 L 120 -60 L 120 90 L 30 120 L -110 90 Z" fill="#141010" />
      <path d="M 30 -90 L 120 -60 L 120 90 L 30 120 Z" fill="#221A18" />
      <path d="M -110 -30 L 30 -58 L 120 -30 L 120 -14 L 30 -42 L -110 -14 Z" fill={GOLD} />
    </g>
  );
};

const Bed: React.FC<PP> = ({ t, u, fps }) => {
  const s = pop(t, fps);
  return (
    <g transform={`scale(${s})`}>
      <Halo u={u} k="h" r={250} c="#B9C8F0" o={0.45} />
      {[0, 1, 2].map((i) => (
        <text key={i} x={-40 + i * 34} y={-70 - i * 30 - ((t * 20) % 20)} fontSize={30 + i * 6} fill={CREAM} opacity={0.4 + 0.2 * i} fontFamily="serif">z</text>
      ))}
      <rect x={-160} y={10} width={320} height={60} rx={20} fill="#E9DFCF" />
      <rect x={-150} y={-20} width={120} height={46} rx={22} fill="#FFF8EC" />
      <rect x={-170} y={60} width={340} height={26} rx={10} fill={GOLD2} />
    </g>
  );
};

const Lamp: React.FC<PP> = ({ t, u, fps }) => {
  const s = pop(t, fps), fl = 1 + Math.sin(t * 9) * 0.05;
  return (
    <g transform={`scale(${s})`}>
      <Halo u={u} k="h" r={260 * fl} c="#FFB15C" o={0.7} />
      <path d="M -40 -60 L 40 -60 L 56 70 L 0 110 L -56 70 Z" fill="#FFCF80" stroke="#9C6B2E" strokeWidth={6} />
      <path d="M 0 -60 V 106 M -50 20 H 50" stroke="#B9823F" strokeWidth={3} opacity={0.6} />
      <path d="M -24 -60 Q 0 -110 24 -60" stroke="#9C6B2E" strokeWidth={6} fill="none" />
    </g>
  );
};

export const PROPS: Record<string, React.FC<PP>> = {
  star: Star, crown: Crown, heart: Heart, globe: Globe, shield: Shield, tasbih: Tasbih, scale: Scale,
  foam: Foam, scroll: Scroll, gift: Gift, burst: Burst, gates: Gates, kaaba: Kaaba, bed: Bed, lamp: Lamp,
};

// wrapper: pop in, gentle float, sparkles, fade out at the end of the line
export const PropLayer: React.FC<{ name: string; t: number; dur: number; u: string; fps: number; x?: number; y?: number; s?: number }> = ({ name, t, dur, u, fps, x = 540, y = 640, s = 1 }) => {
  const P = PROPS[name];
  if (!P) return null;
  const out = interpolate(t, [dur - 0.35, dur + 0.1], [1, 0], cl);
  const fy = Math.sin(t * 1.6) * 10;
  return (
    <g transform={`translate(${x} ${y + fy}) scale(${s})`} opacity={out}>
      <P t={t} u={u} fps={fps} />
      <Sparkles t={t} seed={u} />
    </g>
  );
};
