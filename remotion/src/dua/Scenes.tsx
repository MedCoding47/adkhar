// Cinematic environments for voice reels. Each scene: full 1080x1920 SVG group.
// t = seconds into the scene, d = scene duration, u = unique id prefix.
import React from "react";
import { interpolate, random } from "remotion";
import { Man, Pose } from "./Man";

export type SP = { t: number; d: number; u: string; pose: Pose };
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const G = 1300; // ground line where feet stand

// ---------- building blocks ----------
const Sky: React.FC<{ u: string; stops: [number, string][] }> = ({ u, stops }) => (
  <>
    <defs>
      <linearGradient id={`${u}-sky`} x1="0" y1="0" x2="0" y2="1">
        {stops.map(([o, c], i) => <stop key={i} offset={o} stopColor={c} />)}
      </linearGradient>
    </defs>
    <rect width={1080} height={1920} fill={`url(#${u}-sky)`} />
  </>
);

const Glow: React.FC<{ u: string; k: string; cx: number; cy: number; r: number; c: string; o?: number }> = ({ u, k, cx, cy, r, c, o = 1 }) => (
  <>
    <defs>
      <radialGradient id={`${u}-${k}`}>
        <stop offset="0" stopColor={c} stopOpacity={o} />
        <stop offset="0.4" stopColor={c} stopOpacity={o * 0.35} />
        <stop offset="1" stopColor={c} stopOpacity={0} />
      </radialGradient>
    </defs>
    <circle cx={cx} cy={cy} r={r} fill={`url(#${u}-${k})`} />
  </>
);

const Stars: React.FC<{ t: number; n?: number; maxY?: number; seed?: string }> = ({ t, n = 120, maxY = 1100, seed = "st" }) => (
  <g>
    {Array.from({ length: n }).map((_, i) => {
      const x = random(`${seed}x${i}`) * 1080, y = random(`${seed}y${i}`) * maxY;
      const r = 0.8 + random(`${seed}r${i}`) * 2.2;
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * (0.6 + random(`${seed}s${i}`) * 1.6) + i));
      return <circle key={i} cx={x} cy={y} r={r} fill="#FFF6E0" opacity={tw} />;
    })}
  </g>
);

const Rain: React.FC<{ t: number; n?: number; o?: number; slant?: number; seed?: string }> = ({ t, n = 140, o = 0.35, slant = 0.18, seed = "rn" }) => (
  <g opacity={o}>
    {Array.from({ length: n }).map((_, i) => {
      const sp = 1500 + random(`${seed}v${i}`) * 900;
      const x0 = random(`${seed}x${i}`) * 1300 - 120;
      const y = ((random(`${seed}y${i}`) * 2200 + t * sp) % 2200) - 200;
      const len = 40 + random(`${seed}l${i}`) * 50;
      const x = x0 - y * slant;
      return <line key={i} x1={x} y1={y} x2={x - len * slant} y2={y + len} stroke="#CFE0F0" strokeWidth={2} strokeLinecap="round" />;
    })}
  </g>
);

const Dust: React.FC<{ t: number; n?: number; c?: string; box?: [number, number, number, number]; seed?: string }> = ({ t, n = 40, c = "#FFE2B0", box = [200, 200, 880, 1500], seed = "ds" }) => (
  <g>
    {Array.from({ length: n }).map((_, i) => {
      const [x0, y0, x1, y1] = box;
      const x = x0 + random(`${seed}x${i}`) * (x1 - x0) + Math.sin(t * 0.5 + i) * 18;
      const y = y0 + ((random(`${seed}y${i}`) * (y1 - y0) - t * (12 + random(`${seed}v${i}`) * 20)) % (y1 - y0) + (y1 - y0)) % (y1 - y0);
      return <circle key={i} cx={x} cy={y} r={1.5 + random(`${seed}r${i}`) * 2.5} fill={c} opacity={0.25 + 0.5 * Math.abs(Math.sin(t + i))} />;
    })}
  </g>
);

const Rays: React.FC<{ u: string; x: number; y: number; t: number; c?: string; n?: number; o?: number; spread?: number }> = ({ u, x, y, t, c = "#FFE2B0", n = 7, o = 0.18, spread = 60 }) => (
  <g>
    <defs>
      <linearGradient id={`${u}-ray`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={c} stopOpacity={o} />
        <stop offset="1" stopColor={c} stopOpacity={0} />
      </linearGradient>
    </defs>
    {Array.from({ length: n }).map((_, i) => {
      const a = (i - (n - 1) / 2) * (spread / n) + Math.sin(t * 0.4 + i) * 2;
      const w = 40 + (i % 3) * 30;
      return <path key={i} d={`M ${x - 8} ${y} L ${x + 8} ${y} L ${x + w} ${y + 1500} L ${x - w} ${y + 1500} Z`} fill={`url(#${u}-ray)`} transform={`rotate(${a} ${x} ${y})`} />;
    })}
  </g>
);

const Hills: React.FC<{ layers: { y: number; c: string; amp?: number; ph?: number }[]; px?: number }> = ({ layers, px = 0 }) => (
  <g>
    {layers.map((l, i) => {
      const a = l.amp ?? 40, ph = l.ph ?? i * 1.7, off = px * (i + 1) * 6;
      const pts = Array.from({ length: 13 }).map((_, k) => {
        const x = -100 + k * 107;
        return `${x + off},${l.y + Math.sin(k * 0.9 + ph) * a}`;
      });
      return <path key={i} d={`M -200 1920 L ${pts.join(" L ")} L 1300 1920 Z`} fill={l.c} />;
    })}
  </g>
);

const Lantern: React.FC<{ x: number; y: number; s?: number; t: number; u: string; k: string }> = ({ x, y, s = 1, t, u, k }) => {
  const sw = Math.sin(t * 1.1 + x) * 3;
  return (
    <g transform={`rotate(${sw} ${x} ${y - 300 * s})`}>
      <line x1={x} y1={y - 300 * s} x2={x} y2={y - 40 * s} stroke="#8A6A3C" strokeWidth={3 * s} />
      <Glow u={u} k={k} cx={x} cy={y + 20 * s} r={150 * s} c="#FFB15C" o={0.7} />
      <path d={`M ${x - 22 * s} ${y - 40 * s} L ${x + 22 * s} ${y - 40 * s} L ${x + 30 * s} ${y + 50 * s} L ${x} ${y + 75 * s} L ${x - 30 * s} ${y + 50 * s} Z`} fill="#FFCF80" stroke="#9C6B2E" strokeWidth={4 * s} />
      <path d={`M ${x} ${y - 40 * s} V ${y + 72 * s} M ${x - 28 * s} ${y + 10 * s} H ${x + 28 * s}`} stroke="#B9823F" strokeWidth={2 * s} opacity={0.6} />
    </g>
  );
};

const Mosque: React.FC<{ x: number; y: number; s?: number; c: string; win?: string; t: number }> = ({ x, y, s = 1, c, win = "#FFC46B", t }) => {
  const fl = 0.75 + 0.25 * Math.sin(t * 3 + x);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-230} y={-200} width={460} height={200} fill={c} />
      <path d="M -160 -200 C -160 -380, 160 -380, 160 -200 Z" fill={c} />
      <path d="M -6 -360 L 0 -400 L 6 -360 Z" fill={c} />
      <path d="M 0 -415 a 12 12 0 1 0 8 4 a 9 9 0 1 1 -8 -4" fill={win} opacity={0.9} />
      {[-300, 300].map((mx) => (
        <g key={mx}>
          <rect x={mx - 18} y={-470} width={36} height={470} fill={c} />
          <rect x={mx - 26} y={-360} width={52} height={14} fill={c} />
          <path d={`M ${mx - 18} -470 L ${mx} -530 L ${mx + 18} -470 Z`} fill={c} />
          <rect x={mx - 6} y={-440} width={12} height={22} rx={6} fill={win} opacity={fl} />
        </g>
      ))}
      {[-150, -75, 0, 75, 150].map((wx) => (
        <path key={wx} d={`M ${wx - 18} -40 V -110 C ${wx - 18} -140, ${wx + 18} -140, ${wx + 18} -110 V -40 Z`} fill={win} opacity={fl * 0.9} />
      ))}
    </g>
  );
};

const Palm: React.FC<{ x: number; y: number; s?: number; c: string; t: number }> = ({ x, y, s = 1, c, t }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M -8 0 C -14 -200, 10 -380, 20 -500 L 32 -500 C 24 -380, 4 -200, 10 0 Z" fill={c} />
    {Array.from({ length: 7 }).map((_, i) => {
      const a = -160 + i * 50 + Math.sin(t + i) * 3;
      return <path key={i} d="M 26 -500 C 90 -540, 170 -520, 230 -470 C 160 -500, 90 -505, 26 -490 Z" fill={c} transform={`rotate(${a} 26 -500)`} />;
    })}
  </g>
);

const Tree: React.FC<{ x: number; y: number; s?: number; c: string; leaf: string[]; t: number; seed?: string }> = ({ x, y, s = 1, c, leaf, t, seed = "tr" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M -40 0 C -30 -200, -60 -380, -20 -520 L 20 -520 C 40 -380, 30 -200, 50 0 Z" fill={c} />
    <path d="M -10 -380 C -120 -440, -200 -470, -260 -560 M 10 -440 C 120 -500, 200 -520, 250 -620" stroke={c} strokeWidth={26} fill="none" strokeLinecap="round" />
    {Array.from({ length: 26 }).map((_, i) => {
      const cx = -260 + random(`${seed}x${i}`) * 520, cy = -820 + random(`${seed}y${i}`) * 380;
      const r = 70 + random(`${seed}r${i}`) * 70;
      return <circle key={i} cx={cx + Math.sin(t * 0.7 + i) * 4} cy={cy} r={r} fill={leaf[i % leaf.length]} opacity={0.95} />;
    })}
  </g>
);

const Leaves: React.FC<{ t: number; c: string[]; n?: number; seed?: string }> = ({ t, c, n = 22, seed = "lf" }) => (
  <g>
    {Array.from({ length: n }).map((_, i) => {
      const sp = 90 + random(`${seed}v${i}`) * 90;
      const y = ((random(`${seed}y${i}`) * 1700 + t * sp) % 1700) + 100;
      const x = random(`${seed}x${i}`) * 1080 + Math.sin(t * 1.3 + i) * 50;
      return <ellipse key={i} cx={x} cy={y} rx={13} ry={7} fill={c[i % c.length]} transform={`rotate(${t * 90 + i * 40} ${x} ${y})`} />;
    })}
  </g>
);

const Mat: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M -230 -40 L 230 -40 L 270 40 L -270 40 Z" fill="#7A1F2B" />
    <path d="M -205 -30 L 205 -30 L 238 30 L -238 30 Z" fill="none" stroke="#D9A54A" strokeWidth={5} />
    <path d="M -60 -30 Q 0 -70 60 -30" fill="none" stroke="#D9A54A" strokeWidth={5} />
  </g>
);

// ---------- scenes ----------
const MosqueOut: React.FC<SP> = ({ t, d, u, pose }) => {
  const p = t / d;
  return (
    <g>
      <Sky u={u} stops={[[0, "#141A33"], [0.45, "#40355A"], [0.62, "#B8644A"], [0.72, "#F0A35E"], [1, "#2A1E1A"]]} />
      <Stars t={t} n={50} maxY={600} seed="mo" />
      <Glow u={u} k="sun" cx={540} cy={1000} r={520} c="#FFB36A" o={0.6} />
      <g transform={`translate(${-p * 20} 0)`}>
        <Mosque x={640} y={1180} s={1.25} c="#1B1420" t={t} />
        <Palm x={130} y={1200} s={1.1} c="#120D14" t={t} />
        <Palm x={980} y={1220} s={0.9} c="#120D14" t={t + 1} />
      </g>
      <rect x={0} y={1180} width={1080} height={740} fill="#221815" />
      <Glow u={u} k="floor" cx={640} cy={1190} r={500} c="#FFB36A" o={0.25} />
      <Man uid={`${u}-m`} x={interpolate(t, [0, d], [250, 420], cl)} y={G + 60} s={0.78} pose={pose} t={t} rimSide={1} rim="#FFC27A" />
    </g>
  );
};

const NightSky: React.FC<SP> = ({ t, d, u, pose }) => (
  <g>
    <Sky u={u} stops={[[0, "#050A1C"], [0.6, "#0E1C3A"], [1, "#1B2E45"]]} />
    <Glow u={u} k="mw" cx={420} cy={500} r={700} c="#5C6FA8" o={0.25} />
    <Stars t={t} n={220} maxY={1250} seed="ns" />
    <Glow u={u} k="moon" cx={800} cy={420} r={260} c="#E8EEFF" o={0.5} />
    <path d="M 800 340 a 80 80 0 1 0 60 140 a 64 64 0 1 1 -60 -140" fill="#F4F1E6" />
    <Hills layers={[{ y: 1260, c: "#0B1626", amp: 30 }, { y: 1330, c: "#081120", amp: 18, ph: 2 }]} px={t / d} />
    <Man uid={`${u}-m`} x={540} y={G + 20} s={0.82} pose={pose} t={t} rimSide={1} rim="#BFD3FF" thobe="#E9EEF5" shade="#8E99AE" skin="#B07A55" />
  </g>
);

const Dawn: React.FC<SP> = ({ t, d, u, pose }) => {
  const sunY = interpolate(t, [0, d], [1090, 1010], cl);
  return (
    <g>
      <Sky u={u} stops={[[0, "#0C221B"], [0.45, "#1A4436"], [0.62, "#8A6A3C"], [0.7, "#E0A866"], [1, "#E0A866"]]} />
      <Glow u={u} k="halo" cx={540} cy={sunY} r={650} c="#FFB37A" o={0.8} />
      <circle cx={540} cy={sunY} r={130} fill="#FFF1D2" />
      {Array.from({ length: 5 }).map((_, i) => {
        const bx = ((t * 60 + i * 140) % 1300) - 100, by = 700 + i * 30 + Math.sin(t * 4 + i) * 8;
        return <path key={i} d={`M ${bx - 14} ${by} Q ${bx} ${by - 10 - Math.sin(t * 9 + i) * 6} ${bx} ${by} Q ${bx} ${by - 10 - Math.sin(t * 9 + i) * 6} ${bx + 14} ${by}`} stroke="#18302A" strokeWidth={3} fill="none" />;
      })}
      <Hills layers={[{ y: 1100, c: "#2F7559", amp: 30 }, { y: 1180, c: "#25624B", amp: 36 }, { y: 1290, c: "#1C4D3C", amp: 30 }, { y: 1420, c: "#123A2E", amp: 26 }]} px={t / d} />
      <path d="M 560 1290 C 545 1330, 600 1350, 590 1400 C 580 1460, 430 1520, 410 1920 L 700 1920 C 700 1530, 700 1460, 690 1400 C 680 1350, 590 1330, 572 1290 Z" fill="#F2E3BF" opacity={0.92} />
      <Man uid={`${u}-m`} x={interpolate(t, [0, d], [590, 610], cl)} y={1390} s={0.6} pose={pose} t={t} rimSide={-1} rim="#FFD9A0" />
    </g>
  );
};

const TreeScene: React.FC<SP> = ({ t, u, pose }) => (
  <g>
    <Sky u={u} stops={[[0, "#3A3036"], [0.6, "#8A6450"], [1, "#4A362C"]]} />
    <Glow u={u} k="sun" cx={850} cy={820} r={600} c="#FFB27A" o={0.45} />
    <Hills layers={[{ y: 1200, c: "#5A4034", amp: 20 }, { y: 1310, c: "#3B2A22", amp: 12 }]} />
    <Tree x={360} y={1320} s={1.05} c="#2A1C17" leaf={["#C2622F", "#D98A3A", "#A84A24", "#E3A54E"]} t={t} />
    <Leaves t={t} c={["#D98A3A", "#C2622F", "#E3A54E"]} />
    <Man uid={`${u}-m`} x={560} y={G + 40} s={0.8} pose={pose} t={t} rimSide={1} rim="#FFC08A" />
  </g>
);

const Room: React.FC<SP> = ({ t, u, pose }) => (
  <g>
    <Sky u={u} stops={[[0, "#11141F"], [1, "#1E2232"]]} />
    {/* window */}
    <rect x={640} y={420} width={300} height={440} rx={150} fill="#0B1630" />
    <Stars t={t} n={30} maxY={300} seed="rm" />
    <circle cx={820} cy={540} r={42} fill="#EEF0FF" />
    <path d="M 640 640 H 940 M 790 420 V 860" stroke="#2C3248" strokeWidth={12} />
    <rect x={640} y={420} width={300} height={440} rx={150} fill="none" stroke="#3A3F58" strokeWidth={18} />
    <path d="M 660 860 L 920 860 L 760 1500 L 180 1500 Z" fill="#BFD0FF" opacity={0.07} />
    <rect x={0} y={1200} width={1080} height={720} fill="#191B26" />
    <Glow u={u} k="lamp" cx={200} cy={1080} r={360} c="#FFB15C" o={0.55} />
    <path d="M 170 1200 L 230 1200 L 215 1090 L 185 1090 Z" fill="#6A4A2A" />
    <ellipse cx={200} cy={1070} rx={46} ry={34} fill="#FFD08A" />
    <Mat x={540} y={1300} s={1.1} />
    <Dust t={t} n={26} c="#DDE6FF" box={[300, 800, 900, 1400]} />
    <Man uid={`${u}-m`} x={540} y={1320} s={0.92} pose={pose} t={t} rimSide={1} rim="#CFDBFF" />
  </g>
);

const Street: React.FC<SP> = ({ t, d, u, pose }) => {
  const p = t / d;
  return (
    <g>
      <Sky u={u} stops={[[0, "#9CC3D9"], [0.5, "#EED9B0"], [1, "#D6B386"]]} />
      <g transform={`translate(${-p * 30} 0)`}>
        <rect x={-60} y={300} width={360} height={1100} fill="#C99B68" />
        <rect x={780} y={260} width={400} height={1140} fill="#B9875A" />
        <path d="M 60 1300 V 900 C 60 780, 220 780, 220 900 V 1300 Z" fill="#5E3B26" />
        <path d="M 860 1300 V 860 C 860 740, 1040 740, 1040 860 V 1300 Z" fill="#2F5E5A" />
        <rect x={110} y={520} width={90} height={120} rx={45} fill="#3E2A1E" />
        <rect x={900} y={480} width={90} height={120} rx={45} fill="#3E2A1E" />
        <path d="M 300 420 H 780" stroke="#7A5A3A" strokeWidth={4} />
        {[360, 470, 580, 690].map((x, i) => <path key={i} d={`M ${x} 420 l 30 70 l 30 -70 Z`} fill={["#C2622F", "#2F7559", "#D9A54A", "#7A1F2B"][i]} />)}
      </g>
      <rect x={0} y={1290} width={1080} height={630} fill="#C7A276" />
      <path d="M 300 1290 L 780 1290 L 1080 1920 L 0 1920 Z" fill="#B8936A" />
      <Man uid={`${u}-a`} x={400} y={G + 60} s={0.82} pose={pose} t={t} rimSide={1} />
      <Man uid={`${u}-b`} x={720} y={G + 60} s={0.8} pose="stand" t={t} phase={1.3} thobe="#E2D6BE" shade="#B3A385" skin="#A9714A" beard="#1C1612" rimSide={-1} />
    </g>
  );
};

const Table: React.FC<SP> = ({ t, u, pose }) => (
  <g>
    <Sky u={u} stops={[[0, "#2A1D16"], [1, "#3A281D"]]} />
    <Lantern x={540} y={520} s={1.3} t={t} u={u} k="ln" />
    <rect x={0} y={1180} width={1080} height={740} fill="#2C1E16" />
    <Man uid={`${u}-m`} x={540} y={1290} s={0.9} pose={pose} t={t} rimSide={1} />
    {/* low table in front */}
    <ellipse cx={540} cy={1330} rx={330} ry={60} fill="#5A3A22" />
    <rect x={240} y={1330} width={600} height={70} fill="#4A2F1B" />
    <ellipse cx={420} cy={1310} rx={90} ry={26} fill="#E2B76E" />
    <ellipse cx={420} cy={1302} rx={70} ry={16} fill="#C99550" />
    <ellipse cx={620} cy={1312} rx={70} ry={22} fill="#8A5A3A" />
    {Array.from({ length: 7 }).map((_, i) => <ellipse key={i} cx={585 + (i % 4) * 22} cy={1300 - Math.floor(i / 4) * 12} rx={11} ry={7} fill="#4A2416" />)}
    <path d="M 720 1250 h 44 l -6 64 h -32 Z" fill="#9CC3D9" opacity={0.7} />
    {[0, 1, 2].map((i) => <path key={i} d={`M ${400 + i * 20} ${1270 - ((t * 40 + i * 30) % 90)} q 10 -20 0 -40`} stroke="#fff" strokeWidth={3} opacity={0.18} fill="none" />)}
  </g>
);

const Garden: React.FC<SP> = ({ t, u, pose }) => (
  <g>
    <Sky u={u} stops={[[0, "#BFE3D6"], [0.55, "#F6E7C2"], [1, "#6FA35E"]]} />
    <Glow u={u} k="sun" cx={540} cy={600} r={700} c="#FFF2C9" o={0.8} />
    <Hills layers={[{ y: 1050, c: "#8DBE72", amp: 24 }, { y: 1150, c: "#6FA35E", amp: 30 }]} />
    <Tree x={140} y={1180} s={0.8} c="#4A3A2A" leaf={["#3F8A55", "#56A36A", "#2F7559"]} t={t} seed="g1" />
    <Tree x={960} y={1160} s={0.7} c="#4A3A2A" leaf={["#56A36A", "#3F8A55", "#78B86E"]} t={t} seed="g2" />
    <path d="M 0 1240 C 300 1200, 700 1300, 1080 1230 L 1080 1330 C 700 1400, 300 1300, 0 1340 Z" fill="#6FB7C9" />
    {Array.from({ length: 10 }).map((_, i) => <path key={i} d={`M ${((t * 50 + i * 120) % 1200) - 60} ${1270 + (i % 3) * 18} h 50`} stroke="#E8F7FA" strokeWidth={4} strokeLinecap="round" opacity={0.6} />)}
    <rect x={0} y={1320} width={1080} height={600} fill="#4E8A4A" />
    {Array.from({ length: 30 }).map((_, i) => <circle key={i} cx={random(`gf${i}`) * 1080} cy={1360 + random(`gy${i}`) * 300} r={8} fill={["#F2C14E", "#F28C8C", "#FFFFFF"][i % 3]} />)}
    <Dust t={t} n={30} c="#FFFFFF" />
    <Man uid={`${u}-m`} x={540} y={1370} s={0.78} pose={pose} t={t} rimSide={1} />
  </g>
);

const Family: React.FC<SP> = ({ t, d, u, pose }) => {
  const x = interpolate(t, [0, d], [380, 520], cl);
  return (
    <g>
      <Sky u={u} stops={[[0, "#3B2A4A"], [0.5, "#D9785A"], [0.68, "#F5B66A"], [1, "#5A3A2A"]]} />
      <Glow u={u} k="sun" cx={760} cy={1080} r={600} c="#FFC07A" o={0.75} />
      <circle cx={760} cy={1100} r={110} fill="#FFE1A8" />
      <Hills layers={[{ y: 1180, c: "#7A4A3A", amp: 20 }, { y: 1290, c: "#4A2E24", amp: 14 }]} />
      <Man uid={`${u}-f`} x={x} y={G + 50} s={0.84} pose={pose} t={t} rimSide={1} rim="#FFC27A" />
      <Man uid={`${u}-c`} x={x + 190} y={G + 50} s={0.52} pose={pose} t={t} phase={0.4} beard={null} skin="#C9926A" rimSide={1} rim="#FFC27A" />
    </g>
  );
};

const RainScene: React.FC<SP> = ({ t, u, pose }) => (
  <g>
    <Sky u={u} stops={[[0, "#1A2230"], [1, "#2A3342"]]} />
    {/* big window with rain */}
    <rect x={120} y={360} width={840} height={760} rx={30} fill="#3C5268" />
    <Glow u={u} k="out" cx={540} cy={700} r={500} c="#9FB8CF" o={0.35} />
    <Rain t={t} n={90} o={0.35} slant={0.05} seed="rw" />
    {Array.from({ length: 30 }).map((_, i) => {
      const y = 380 + ((random(`dr${i}`) * 720 + t * (20 + random(`dv${i}`) * 60)) % 720);
      return <ellipse key={i} cx={140 + random(`dx${i}`) * 800} cy={y} rx={5} ry={8} fill="#DDEBF7" opacity={0.5} />;
    })}
    <path d="M 540 360 V 1120 M 120 740 H 960" stroke="#232C3A" strokeWidth={22} />
    <rect x={120} y={360} width={840} height={760} rx={30} fill="none" stroke="#232C3A" strokeWidth={30} />
    <rect x={0} y={1180} width={1080} height={740} fill="#202734" />
    <Glow u={u} k="lamp" cx={880} cy={1240} r={340} c="#FFB15C" o={0.45} />
    <Man uid={`${u}-m`} x={480} y={1330} s={0.9} pose={pose} t={t} rimSide={1} rim="#FFC27A" />
    <path d="M 720 1250 h 70 l -8 70 h -54 Z" fill="#E9DCC6" />
    {[0, 1].map((i) => <path key={i} d={`M ${745 + i * 18} ${1240 - ((t * 35 + i * 40) % 80)} q 10 -18 0 -36`} stroke="#fff" strokeWidth={3} opacity={0.25} fill="none" />)}
  </g>
);

const Sea: React.FC<SP> = ({ t, u, pose }) => (
  <g>
    <Sky u={u} stops={[[0, "#0A1124"], [0.55, "#1D2C4E"], [0.6, "#2A3C5E"], [1, "#0A1222"]]} />
    <Stars t={t} n={90} maxY={950} seed="se" />
    <Glow u={u} k="moon" cx={540} cy={640} r={320} c="#E8EEFF" o={0.55} />
    <circle cx={540} cy={640} r={70} fill="#F4F1E6" />
    <rect x={0} y={1060} width={1080} height={860} fill="#0E1A33" />
    {Array.from({ length: 26 }).map((_, i) => {
      const y = 1080 + i * 22, w = 40 + i * 9 + Math.sin(t * 2 + i) * 20;
      return <rect key={i} x={540 - w / 2 + Math.sin(t * 1.5 + i * 0.7) * 10} y={y} width={w} height={4} rx={2} fill="#DCE6FF" opacity={0.5 - i * 0.015} />;
    })}
    <path d="M 240 1920 L 440 1290 L 640 1290 L 840 1920 Z" fill="#2A2420" />
    {[0, 1, 2, 3].map((i) => <path key={i} d={`M ${440 - i * 50} ${1290 + i * 160} H ${640 + i * 50}`} stroke="#1A1512" strokeWidth={6} />)}
    <Man uid={`${u}-m`} x={540} y={1370} s={0.68} pose={pose} t={t} rimSide={1} rim="#CFDBFF" thobe="#E9EEF5" shade="#8E99AE" />
  </g>
);

const Light: React.FC<SP> = ({ t, u, pose }) => (
  <g>
    <Sky u={u} stops={[[0, "#2A2418"], [0.5, "#14110C"], [1, "#0B0907"]]} />
    <Rays u={u} x={540} y={-80} t={t} n={9} o={0.3} spread={50} />
    <Glow u={u} k="top" cx={540} cy={0} r={700} c="#FFE2B0" o={0.55} />
    <Dust t={t} n={60} />
    <ellipse cx={540} cy={G + 30} rx={360} ry={50} fill="#FFE2B0" opacity={0.12} />
    <Man uid={`${u}-m`} x={540} y={G + 30} s={0.86} pose={pose} t={t} rimSide={1} rim="#FFE9C2" />
  </g>
);

const Road: React.FC<SP> = ({ t, d, u, pose }) => (
  <g>
    <Sky u={u} stops={[[0, "#0B0F1C"], [0.55, "#1C2440"], [0.62, "#3A3550"], [1, "#0E0F14"]]} />
    <Glow u={u} k="end" cx={540} cy={1000} r={520} c="#FFD9A0" o={0.6} />
    <rect x={0} y={1000} width={1080} height={920} fill="#14161C" />
    <path d="M 500 1000 L 580 1000 L 1000 1920 L 80 1920 Z" fill="#23262E" />
    {Array.from({ length: 8 }).map((_, i) => {
      const k = ((i + t * 0.8) % 8) / 8, y = 1000 + k * k * 920, h = 10 + k * 70;
      return <rect key={i} x={540 - (2 + k * 10)} y={y} width={4 + k * 20} height={h} fill="#E8D9A8" opacity={0.7} />;
    })}
    {Array.from({ length: 6 }).map((_, i) => {
      const k = ((i + t * 0.8) % 6) / 6, sc = 0.2 + k * k * 1.6, x = 540 - (140 + k * k * 600), y = 1000 + k * k * 700;
      return (
        <g key={i}>
          <rect x={x} y={y - 420 * sc} width={8 * sc} height={420 * sc} fill="#2C2F38" />
          <circle cx={x + 30 * sc} cy={y - 420 * sc} r={40 * sc} fill="#FFD08A" opacity={0.25} />
          <circle cx={x + 30 * sc} cy={y - 420 * sc} r={10 * sc} fill="#FFE2B0" />
        </g>
      );
    })}
    <Rain t={t} n={80} o={0.2} seed="rd" />
    <Man uid={`${u}-m`} x={540} y={interpolate(t, [0, d], [1400, 1360], cl)} s={0.56} pose={pose} t={t} rimSide={1} rim="#FFD9A0" />
  </g>
);

const Storm: React.FC<SP> = ({ t, u, pose }) => {
  const flash = (t % 2.6) > 2.45 ? 1 : 0;
  return (
    <g>
      <Sky u={u} stops={[[0, "#14161E"], [0.6, "#2A2E3A"], [1, "#101218"]]} />
      {Array.from({ length: 8 }).map((_, i) => (
        <ellipse key={i} cx={((i * 220 + t * 40) % 1500) - 200} cy={260 + (i % 3) * 120} rx={260} ry={90} fill="#3A3E4C" opacity={0.7} />
      ))}
      <rect width={1080} height={1920} fill="#DDE6FF" opacity={flash * 0.25} />
      <Rain t={t} n={200} o={0.45} slant={0.25} seed="sr" />
      <rect x={0} y={1290} width={1080} height={630} fill="#15171D" />
      {/* lamp post: the man stands safe in its light */}
      <rect x={720} y={620} width={14} height={680} fill="#2A2C33" />
      <path d="M 727 620 q 0 -40 -60 -40" stroke="#2A2C33" strokeWidth={12} fill="none" />
      <Glow u={u} k="lamp" cx={660} cy={620} r={420} c="#FFC27A" o={0.6} />
      <path d="M 640 600 L 680 600 L 900 1330 L 380 1330 Z" fill="#FFC27A" opacity={0.12} />
      <circle cx={660} cy={598} r={18} fill="#FFE2B0" />
      <Man uid={`${u}-m`} x={600} y={G + 30} s={0.84} pose={pose} t={t} rimSide={1} rim="#FFC27A" />
    </g>
  );
};

const MosqueIn: React.FC<SP & { wide?: boolean }> = ({ t, d, u, pose, wide }) => {
  const s = wide ? 0.62 : 0.92;
  return (
    <g>
      <Sky u={u} stops={[[0, "#1A1410"], [1, "#2B2018"]]} />
      {/* arches */}
      {[-1, 0, 1].map((k) => (
        <g key={k} transform={`translate(${540 + k * 380} 0)`}>
          <path d="M -150 1280 V 620 C -150 420, 150 420, 150 620 V 1280 Z" fill={k === 0 ? "#3A2A1E" : "#2E2219"} />
          <path d="M -150 1280 V 620 C -150 420, 150 420, 150 620 V 1280" fill="none" stroke="#C99550" strokeWidth={8} opacity={0.6} />
        </g>
      ))}
      {/* mihrab pattern */}
      <g opacity={0.55}>
        {Array.from({ length: 6 }).map((_, i) => (
          <g key={i} transform={`translate(540 ${760 + i * 80})`}>
            <path d="M 0 -30 L 30 0 L 0 30 L -30 0 Z" fill="none" stroke="#D9A54A" strokeWidth={3} />
            <path d="M -60 0 L -30 0 M 30 0 L 60 0" stroke="#D9A54A" strokeWidth={3} />
          </g>
        ))}
      </g>
      <Rays u={u} x={540} y={300} t={t} n={5} o={0.18} spread={30} />
      {(wide ? [180, 360, 540, 720, 900] : [300, 540, 780]).map((x, i) => <Lantern key={x} x={x} y={wide ? 520 : 470} s={wide ? 0.9 : 1.1} t={t + i} u={u} k={`l${i}`} />)}
      {/* carpet rows */}
      <rect x={0} y={1280} width={1080} height={640} fill="#5E1A22" />
      {Array.from({ length: 7 }).map((_, i) => <rect key={i} x={0} y={1290 + i * 90} width={1080} height={6} fill="#C99550" opacity={0.5} />)}
      <Dust t={t} n={36} />
      <Man uid={`${u}-m`} x={540} y={wide ? 1370 : 1360} s={s} pose={pose} t={t} rimSide={1} rim="#FFC27A" />
      {wide && <Man uid={`${u}-m2`} x={290} y={1390} s={0.56} pose="kneel" t={t} phase={1.1} thobe="#E2D6BE" shade="#B3A385" skin="#A9714A" rimSide={1} />}
      {wide && <Man uid={`${u}-m3`} x={790} y={1390} s={0.56} pose="kneel" t={t} phase={2.1} thobe="#ECE8E0" skin="#D0A07A" beard="#6A5A50" rimSide={-1} />}
    </g>
  );
};

const Group: React.FC<SP> = ({ t, d, u, pose }) => {
  const dx = interpolate(t, [0, d], [0, 110], cl);
  const men = [
    { x: 250, s: 0.7, th: "#F3EEE4", sk: "#C68A5E", b: "#2B211C", ph: 0 },
    { x: 450, s: 0.78, th: "#E2D6BE", sk: "#A9714A", b: "#1C1612", ph: 0.5 },
    { x: 660, s: 0.72, th: "#ECE8E0", sk: "#D0A07A", b: "#6A5A50", ph: 1.0 },
    { x: 840, s: 0.6, th: "#F3EEE4", sk: "#C9926A", b: null, ph: 1.5 },
  ];
  return (
    <g>
      <Sky u={u} stops={[[0, "#1A2A44"], [0.5, "#5A6A8A"], [0.68, "#F2C08A"], [1, "#3A2E28"]]} />
      <Glow u={u} k="sun" cx={540} cy={1060} r={620} c="#FFD3A0" o={0.6} />
      <Mosque x={540} y={1120} s={0.8} c="#2A2230" t={t} />
      <rect x={0} y={1110} width={1080} height={810} fill="#3A2E28" />
      {men.map((m, i) => (
        <Man key={i} uid={`${u}-g${i}`} x={m.x - 120 + dx} y={G + 50 + (i % 2) * 20} s={m.s} pose={pose} t={t} phase={m.ph} thobe={m.th} skin={m.sk} beard={m.b} rimSide={1} rim="#FFD3A0" />
      ))}
    </g>
  );
};

// Friday (Jumuah) morning, after the user's request on 04/12: bright sky, a white mosque with a
// green dome, and many people walking to it. close = nearer to the door.
const DayMosque: React.FC<{ x: number; y: number; s?: number; t: number }> = ({ x, y, s = 1, t }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {[-330, 330].map((mx) => (
      <g key={mx}>
        <rect x={mx - 24} y={-560} width={48} height={560} fill="#F6F1E6" />
        <rect x={mx - 24} y={-560} width={14} height={560} fill="#E4DCCB" />
        <rect x={mx - 36} y={-430} width={72} height={16} fill="#D9CDB4" />
        <rect x={mx - 30} y={-610} width={60} height={50} fill="#F6F1E6" />
        <path d={`M ${mx - 30} -610 C ${mx - 30} -660, ${mx + 30} -660, ${mx + 30} -610 Z`} fill="#2F8F6B" />
        <path d={`M ${mx} -668 a 9 9 0 1 0 6 3 a 7 7 0 1 1 -6 -3`} fill="#E9B949" />
        <rect x={mx - 7} y={-520} width={14} height={30} rx={7} fill="#2B5E57" />
      </g>
    ))}
    <rect x={-260} y={-240} width={520} height={240} fill="#FAF6EE" />
    <rect x={-260} y={-240} width={520} height={18} fill="#E7DCC6" />
    <rect x={-120} y={-300} width={240} height={60} fill="#F3EDE1" />
    <path d="M -175 -300 C -175 -480, 175 -480, 175 -300 Z" fill="#2F8F6B" />
    <path d="M -175 -300 C -175 -480, 0 -470, 0 -455 C -60 -450, -140 -400, -150 -300 Z" fill="#46A882" opacity={0.6} />
    <path d="M -5 -455 L 0 -500 L 5 -455 Z" fill="#E9B949" />
    <path d="M 0 -520 a 13 13 0 1 0 9 4 a 10 10 0 1 1 -9 -4" fill="#E9B949" />
    {[-190, -110, 110, 190].map((wx) => (
      <path key={wx} d={`M ${wx - 22} -60 V -150 C ${wx - 22} -185, ${wx + 22} -185, ${wx + 22} -150 V -60 Z`} fill="#2B5E57" />
    ))}
    <path d="M -55 0 V -150 C -55 -215, 55 -215, 55 -150 V 0 Z" fill="#7A5232" />
    <path d="M -42 0 V -148 C -42 -196, 42 -196, 42 -148 V 0 Z" fill="#FFD9A0" opacity={0.85 + 0.1 * Math.sin(t * 2)} />
    <path d="M -260 -240 H 260" stroke="#2F8F6B" strokeWidth={6} />
  </g>
);

const Cloud: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill="#FFFFFF" opacity={0.85}>
    <ellipse cx={0} cy={0} rx={110} ry={34} /><circle cx={-40} cy={-20} r={42} /><circle cx={30} cy={-30} r={52} />
  </g>
);

const CROWD = [
  { x0: 120, y: 1196, s: 0.36, th: "#F3EEE4", sk: "#C68A5E", b: "#2B211C", ph: 0.2, v: 34 },
  { x0: 990, y: 1200, s: 0.38, th: "#DCE7EE", sk: "#A9714A", b: "#1C1612", ph: 1.1, v: -36 },
  { x0: 40, y: 1222, s: 0.45, th: "#E8DDC6", sk: "#D0A07A", b: "#6A5A50", ph: 0.7, v: 40 },
  { x0: 1060, y: 1230, s: 0.47, th: "#F3EEE4", sk: "#B5784F", b: "#2B211C", ph: 1.6, v: -42 },
  { x0: 230, y: 1256, s: 0.55, th: "#EDEFF2", sk: "#C9926A", b: null as string | null, ph: 0.4, v: 30 },
  { x0: 880, y: 1262, s: 0.57, th: "#E2D6BE", sk: "#C68A5E", b: "#3A2C22", ph: 1.3, v: -30 },
  { x0: -60, y: 1300, s: 0.66, th: "#F3EEE4", sk: "#A9714A", b: "#1C1612", ph: 0.9, v: 46 },
  { x0: 1140, y: 1310, s: 0.68, th: "#D7E4DA", sk: "#D0A07A", b: "#2B211C", ph: 0.1, v: -48 },
];

const Jumua: React.FC<SP & { close?: boolean }> = ({ t, d, u, pose, close }) => {
  const k = close ? 1.45 : 1;
  return (
    <g>
      <Sky u={u} stops={[[0, "#7DB8E0"], [0.4, "#BFDDEE"], [0.58, "#F6E6CA"], [0.66, "#F7DDB2"], [1, "#E9D2AA"]]} />
      <Glow u={u} k="sun" cx={230} cy={520} r={520} c="#FFF2C8" o={0.9} />
      <circle cx={230} cy={520} r={70} fill="#FFFBEA" />
      <Rays u={u} x={230} y={520} t={t} c="#FFF6D8" n={9} o={0.16} spread={80} />
      <Cloud x={((t * 14 + 700) % 1400) - 160} y={430} s={1.1} />
      <Cloud x={((t * 9 + 200) % 1400) - 160} y={610} s={0.7} />
      {Array.from({ length: 6 }).map((_, i) => {
        const bx = ((t * 70 + i * 160) % 1300) - 100, by = 560 + i * 26 + Math.sin(t * 4 + i) * 8;
        return <path key={i} d={`M ${bx - 12} ${by} Q ${bx - 4} ${by - 9 - Math.sin(t * 9 + i) * 5} ${bx} ${by} Q ${bx + 4} ${by - 9 - Math.sin(t * 9 + i) * 5} ${bx + 12} ${by}`} stroke="#3B4A5A" strokeWidth={3} fill="none" />;
      })}
      <g transform={`translate(${540 - 540 * k} ${1180 - 1180 * k}) scale(${k})`}>
        <Palm x={90} y={1190} s={0.95} c="#4F7F57" t={t} />
        <Palm x={1000} y={1195} s={0.8} c="#5B8A60" t={t + 1} />
        <DayMosque x={560} y={1185} s={0.95} t={t} />
        <rect x={-400} y={1180} width={1880} height={800} fill="#EAD9B8" />
        <path d="M 470 1185 L 650 1185 L 900 1920 L 220 1920 Z" fill="#DCC69C" />
        {[1215, 1260, 1320, 1400].map((ly) => <path key={ly} d={`M -400 ${ly} H 1480`} stroke="#D6C094" strokeWidth={2} opacity={0.6} />)}
        {CROWD.map((m, i) => {
          // walk toward the door, then fade as they go in
          const x = m.x0 + m.v * t;
          const toDoor = Math.abs(x - 560);
          const o = interpolate(toDoor, [20, 90], [0, 1], cl);
          return o > 0.02 ? (
            <g key={i} opacity={o}>
              <Man uid={`${u}-c${i}`} x={x} y={m.y} s={m.s} pose="walk" t={t} phase={m.ph} thobe={m.th} skin={m.sk} beard={m.b} rimSide={m.v > 0 ? -1 : 1} rim="#FFF2C8" />
            </g>
          ) : null;
        })}
      </g>
      <Dust t={t} n={18} c="#FFF6DC" box={[100, 500, 980, 1300]} />
      <Man uid={`${u}-m`} x={pose === "walk" ? interpolate(t, [0, d], [380, 470], cl) : 420} y={G + 40} s={0.8} pose={pose} t={t} rimSide={-1} rim="#FFF2C8" />
    </g>
  );
};


// ---------- "night" look (12/12): cinematic stages for the sheikh-voice reels ----------
// spotlight cone from above onto the hero
const Spot: React.FC<{ u: string; x: number; top?: number; w?: number; y: number; o?: number }> = ({ u, x, top = 0, w = 420, y, o = 0.22 }) => (
  <>
    <defs>
      <linearGradient id={`${u}-spot`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFF1D6" stopOpacity={o} />
        <stop offset="1" stopColor="#FFF1D6" stopOpacity={0.02} />
      </linearGradient>
    </defs>
    <path d={`M ${x - 70} ${top} L ${x + 70} ${top} L ${x + w / 2} ${y} L ${x - w / 2} ${y} Z`} fill={`url(#${u}-spot)`} />
    <ellipse cx={x} cy={y} rx={w / 2} ry={34} fill="#FFF1D6" opacity={o * 0.7} />
  </>
);
const Skyline: React.FC<{ y: number; c: string; seed: string; win?: string; h?: number }> = ({ y, c, seed, win, h = 260 }) => {
  const b: React.ReactNode[] = [];
  let x = -20, i = 0;
  while (x < 1100) {
    const w = 50 + random(`${seed}w${i}`) * 90, hh = 60 + random(`${seed}h${i}`) * h;
    b.push(<rect key={`b${i}`} x={x} y={y - hh} width={w} height={hh + 4} fill={c} />);
    if (random(`${seed}d${i}`) > 0.7) b.push(<path key={`m${i}`} d={`M ${x + w / 2 - 22} ${y - hh} a 22 22 0 0 1 44 0 Z`} fill={c} />);
    if (random(`${seed}t${i}`) > 0.82) b.push(<rect key={`t${i}`} x={x + w / 2 - 5} y={y - hh - 90} width={10} height={92} fill={c} />);
    if (win) for (let k = 0; k < 4; k++) if (random(`${seed}q${i}${k}`) > 0.55) b.push(<rect key={`q${i}${k}`} x={x + 8 + random(`${seed}qx${i}${k}`) * (w - 22)} y={y - hh + 14 + random(`${seed}qy${i}${k}`) * (hh - 30)} width={7} height={10} fill={win} opacity={0.75} />);
    x += w + 4; i++;
  }
  return <g>{b}</g>;
};
const StringLights: React.FC<{ y: number; t: number; u: string }> = ({ y, t, u }) => (
  <g>
    <rect x={150} y={y - 40} width={8} height={1240 - y} fill="#1A1512" />
    <rect x={922} y={y - 40} width={8} height={1240 - y} fill="#1A1512" />
    <path d={`M 154 ${y - 30} Q 540 ${y + 70} 926 ${y - 30}`} stroke="#2A221C" strokeWidth={3} fill="none" />
    {[0.17, 0.34, 0.5, 0.66, 0.83].map((k, i) => {
      const x = 154 + k * 772, yy = y - 30 + 4 * k * (1 - k) * 100;
      return <Lantern key={i} x={x} y={yy + 140} s={0.5} t={t + i * 0.7} u={u} k={`sl${i}`} />;
    })}
  </g>
);

// 1) rooftop at dusk: city, string of lanterns, spotlight, a road of light
const Roof: React.FC<SP> = ({ t, d, u, pose }) => (
  <g>
    <Sky u={u} stops={[[0, "#0D1024"], [0.38, "#262247"], [0.56, "#7A4A5C"], [0.66, "#E08A4E"], [0.7, "#2A1C1A"]]} />
    <Stars t={t} n={50} maxY={600} seed="rf" />
    <Glow u={u} k="sun" cx={760} cy={1180} r={300} c="#FFB35C" o={0.6} />
    <Skyline y={1230} c="#1C1520" seed="rfa" h={300} win="#FFC77A" />
    <rect x={0} y={1226} width={1080} height={700} fill="#17110F" />
    <path d={`M 470 1226 L 610 1226 L 900 1920 L 180 1920 Z`} fill="#E8B27A" opacity={0.08} />
    <StringLights y={800} t={t} u={u} />
    <Spot u={u} x={540} y={G + 40} />
    <Dust t={t} n={22} c="#FFE7C2" box={[300, 300, 780, 1300]} />
    <Man uid={`${u}-m`} x={pose === "walk" ? interpolate(t, [0, d], [500, 580], cl) : 540} y={G + 40} s={0.72} pose={pose} t={t} rimSide={1} />
  </g>
);

// 2) hall: navy wall, tall arched window onto the night city, two wall lamps, polished floor with reflection
const Hall: React.FC<SP> = ({ t, u, pose }) => (
  <g>
    <Sky u={u} stops={[[0, "#0A0F1E"], [1, "#16203A"]]} />
    <defs>
      <clipPath id={`${u}-arch`}><path d="M 330 1280 V 640 C 330 400, 750 400, 750 640 V 1280 Z" /></clipPath>
      <linearGradient id={`${u}-night`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0B1A3A" /><stop offset="1" stopColor="#3A3A6A" /></linearGradient>
    </defs>
    <g clipPath={`url(#${u}-arch)`}>
      <rect x={330} y={400} width={420} height={900} fill={`url(#${u}-night)`} />
      <Stars t={t} n={40} maxY={900} seed="hl" />
      <circle cx={660} cy={720} r={30} fill="#F4F1FF" />
      <Skyline y={1290} c="#0E1428" seed="hla" h={200} win="#FFCF8A" />
    </g>
    <path d="M 330 1280 V 640 C 330 400, 750 400, 750 640 V 1280" fill="none" stroke="#C9A25E" strokeWidth={10} opacity={0.75} />
    <path d="M 300 1280 V 630 C 300 370, 780 370, 780 630 V 1280" fill="none" stroke="#C9A25E" strokeWidth={3} opacity={0.4} />
    {[170, 910].map((x, i) => (
      <g key={x}>
        <Glow u={u} k={`w${i}`} cx={x} cy={780} r={210} c="#FFC27A" o={0.5 + 0.08 * Math.sin(t * 3 + i)} />
        <rect x={x - 14} y={770} width={28} height={46} rx={8} fill="#FFE2B0" />
        <rect x={x - 22} y={816} width={44} height={10} rx={4} fill="#8A6A3A" />
      </g>
    ))}
    <rect x={0} y={1280} width={1080} height={640} fill="#0C1224" />
    <rect x={0} y={1280} width={1080} height={4} fill="#C9A25E" opacity={0.35} />
    {/* reflection */}
    <g transform={`translate(0 ${2 * (G + 30)}) scale(1 -1)`} opacity={0.18}>
      <Man uid={`${u}-r`} x={540} y={G + 30} s={0.86} pose={pose} t={t} rimSide={1} />
    </g>
    <Dust t={t} n={20} c="#DDE6FF" box={[300, 500, 780, 1300]} />
    <Man uid={`${u}-m`} x={540} y={G + 30} s={0.86} pose={pose} t={t} rimSide={1} />
  </g>
);

// 3) hourglass: dark stage, a big glass timer with falling sand next to the hero (scenes about time)
const Hourglass: React.FC<SP> = ({ t, d, u, pose }) => {
  const k = Math.min(1, t / Math.max(d, 1)) * 0.6 + 0.2; // sand already running
  const hx = 790, top = 640, mid = 960, bot = 1280;
  return (
    <g>
      <Sky u={u} stops={[[0, "#0B0A10"], [1, "#1C1620"]]} />
      <Glow u={u} k="g" cx={hx} cy={mid} r={420} c="#E8B27A" o={0.28} />
      <Spot u={u} x={420} y={G + 40} w={380} o={0.18} />
      <rect x={0} y={G + 20} width={1080} height={700} fill="#110E12" />
      <g>
        <rect x={hx - 150} y={top - 30} width={300} height={30} rx={8} fill="#6A4A2A" />
        <rect x={hx - 150} y={bot} width={300} height={30} rx={8} fill="#6A4A2A" />
        {[-140, 140].map((dx) => <rect key={dx} x={hx + dx - 7} y={top} width={14} height={bot - top} fill="#7A5832" />)}
        <path d={`M ${hx - 120} ${top} C ${hx - 120} ${mid - 120}, ${hx - 12} ${mid - 40}, ${hx - 12} ${mid} C ${hx - 12} ${mid + 40}, ${hx - 120} ${mid + 120}, ${hx - 120} ${bot} L ${hx + 120} ${bot} C ${hx + 120} ${mid + 120}, ${hx + 12} ${mid + 40}, ${hx + 12} ${mid} C ${hx + 12} ${mid - 40}, ${hx + 120} ${mid - 120}, ${hx + 120} ${top} Z`} fill="#BFD6F0" opacity={0.12} stroke="#E8DCC8" strokeWidth={3} strokeOpacity={0.5} />
        {/* sand top (shrinking) and bottom (growing) */}
        <path d={`M ${hx - 100 * (1 - k)} ${mid - 260 * (1 - k)} Q ${hx} ${mid - 250 * (1 - k) - 20} ${hx + 100 * (1 - k)} ${mid - 260 * (1 - k)} L ${hx + 10} ${mid - 8} L ${hx - 10} ${mid - 8} Z`} fill="#E8B86A" />
        <path d={`M ${hx - 118} ${bot} L ${hx + 118} ${bot} L ${hx + 118} ${bot - 30 - 160 * k} Q ${hx} ${bot - 90 - 200 * k} ${hx - 118} ${bot - 30 - 160 * k} Z`} fill="#E8B86A" />
        <rect x={hx - 3} y={mid - 6} width={6} height={bot - mid - 40 - 180 * k} fill="#F2C88A" opacity={0.9} />
        {Array.from({ length: 6 }).map((_, i) => <circle key={i} cx={hx + Math.sin(t * 7 + i) * 3} cy={mid + ((t * 380 + i * 60) % Math.max(20, bot - mid - 60 - 180 * k))} r={2.5} fill="#FFE2B0" />)}
      </g>
      <Dust t={t} n={18} c="#FFE2B0" box={[200, 500, 1000, 1300]} />
      <Man uid={`${u}-m`} x={400} y={G + 40} s={0.8} pose={pose} t={t} rimSide={1} />
    </g>
  );
};

// 4) desert night: dunes under a huge moon, lone hero
const Dunes: React.FC<SP> = ({ t, d, u, pose }) => (
  <g>
    <Sky u={u} stops={[[0, "#070A18"], [0.5, "#17213F"], [0.72, "#3B3A5A"]]} />
    <Stars t={t} n={140} maxY={1000} seed="dn" />
    <Glow u={u} k="moon" cx={540} cy={930} r={420} c="#E9E4FF" o={0.35} />
    <circle cx={540} cy={930} r={170} fill="#F1ECDD" />
    <circle cx={485} cy={895} r={24} fill="#DDD6C4" opacity={0.6} /><circle cx={600} cy={985} r={16} fill="#DDD6C4" opacity={0.5} />
    <Hills layers={[{ y: 1150, c: "#2E2A40", amp: 70, ph: 0.4 }, { y: 1230, c: "#463A44", amp: 50, ph: 1.7 }, { y: 1320, c: "#5C4838", amp: 40, ph: 2.6 }]} px={t * 4} />
    <Man uid={`${u}-m`} x={pose === "walk" ? interpolate(t, [0, d], [480, 600], cl) : 540} y={G + 60} s={0.62} pose={pose} t={t} rimSide={-1} rim="#E9E4FF" />
  </g>
);

export const SCENES: Record<string, React.FC<SP>> = {
  roof: Roof, hall: Hall, hourglass: Hourglass, dunes: Dunes,
  mosque_out: MosqueOut, night_sky: NightSky, dawn: Dawn, tree: TreeScene, room: Room, street: Street,
  table: Table, garden: Garden, family: Family, rain: RainScene, sea: Sea, light: Light, road: Road,
  storm: Storm, mosque_in: (p) => <MosqueIn {...p} />, mosque_in_wide: (p) => <MosqueIn {...p} wide />, group: Group,
  jumua: Jumua, jumua_close: (p) => <Jumua {...p} close />,
};
