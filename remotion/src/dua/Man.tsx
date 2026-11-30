// A Muslim man in thobe and kufi, drawn in SVG with soft shading and rim light.
// (x, y) = point between the feet. Height at s=1 is about 560px.
import React from "react";

export type Pose = "stand" | "dua" | "walk" | "sit" | "kneel" | "talk" | "lookup";
export type ManProps = {
  x: number; y: number; s?: number; pose?: Pose; t: number;
  thobe?: string; shade?: string; skin?: string; beard?: string | null; cap?: string | null;
  rim?: string; rimSide?: 1 | -1; uid: string; phase?: number;
};

const arm = (sx: number, sy: number, ex: number, ey: number, hx: number, hy: number) =>
  `M ${sx} ${sy} Q ${ex} ${ey} ${hx} ${hy}`;

export const Man: React.FC<ManProps> = ({
  x, y, s = 1, pose = "stand", t, thobe = "#F3EEE4", shade = "#C9C1B2", skin = "#C68A5E",
  beard = "#2B211C", cap = "#F7F3EA", rim = "#FFD9A0", rimSide = 1, uid, phase = 0,
}) => {
  const tt = t + phase;
  const seated = pose === "sit" || pose === "kneel";
  const walk = pose === "walk";
  const step = walk ? Math.sin(tt * 6.2) : 0;
  const bob = walk ? Math.abs(Math.cos(tt * 6.2)) * 8 : Math.sin(tt * 1.6) * 2.5; // breathing
  const blink = (tt % 3.4) > 3.28 ? 0.15 : 1;
  const tilt = pose === "lookup" ? -9 : seated ? 2 : walk ? step * 1.5 : Math.sin(tt * 0.8) * 1.2;
  const headUp = pose === "lookup" ? -10 : 0;

  // body geometry
  const sh = seated ? -300 : -420; // shoulder line
  const hem = 0;
  const headY = sh - 78 + bob * -1;
  const g = `${uid}-thobe`;
  const sk = `${uid}-skin`;

  // arms: [shoulder, elbow, hand] per side
  let L: number[], R: number[];
  if (pose === "dua" || pose === "kneel") {
    const lift = Math.sin(tt * 1.4) * 4;
    L = [-66, sh + 22, -128, sh + 150, -40, sh + 30 + lift];
    R = [66, sh + 22, 128, sh + 150, 40, sh + 30 + lift];
  } else if (pose === "talk") {
    const g2 = Math.sin(tt * 3.1) * 14;
    L = [-66, sh + 22, -86, sh + 140, -80, sh + 240];
    R = [66, sh + 22, 120, sh + 110, 120 + g2 * 0.4, sh + 20 + g2];
  } else if (pose === "lookup") {
    L = [-66, sh + 22, -110, sh + 130, -120, sh + 220];
    R = [66, sh + 22, 110, sh + 130, 120, sh + 220];
  } else if (seated) {
    L = [-66, sh + 22, -100, sh + 160, -90, sh + 250];
    R = [66, sh + 22, 100, sh + 160, 90, sh + 250];
  } else {
    const sw = step * 26;
    L = [-66, sh + 22, -84 + sw * 0.4, sh + 140, -80 + sw, sh + 245];
    R = [66, sh + 22, 84 - sw * 0.4, sh + 140, 80 - sw, sh + 245];
  }

  const body = seated
    ? `M -70 ${sh + 10} C -110 ${sh + 80}, -150 ${-60}, -200 ${-20} C -210 ${-4}, -180 ${hem + 8}, -120 ${hem + 8} L 120 ${hem + 8} C 180 ${hem + 8}, 210 ${-4}, 200 ${-20} C 150 ${-60}, 110 ${sh + 80}, 70 ${sh + 10} C 40 ${sh - 8}, -40 ${sh - 8}, -70 ${sh + 10} Z`
    : `M -72 ${sh + 12} C -96 ${sh + 140}, -104 ${-180}, -100 ${hem - 6} Q 0 ${hem + 10} 100 ${hem - 6} C 104 ${-180}, 96 ${sh + 140}, 72 ${sh + 12} C 40 ${sh - 8}, -40 ${sh - 8}, -72 ${sh + 12} Z`;

  return (
    <g transform={`translate(${x} ${y - bob * 0.3}) scale(${s})`}>
      <defs>
        <linearGradient id={g} x1={rimSide > 0 ? 0 : 1} y1="0" x2={rimSide > 0 ? 1 : 0} y2="0">
          <stop offset="0" stopColor={shade} />
          <stop offset="0.55" stopColor={thobe} />
          <stop offset="1" stopColor={thobe} />
        </linearGradient>
        <radialGradient id={sk} cx={rimSide > 0 ? 0.62 : 0.38} cy="0.38" r="0.7">
          <stop offset="0" stopColor={skin} />
          <stop offset="1" stopColor={shadeOf(skin)} />
        </radialGradient>
      </defs>
      {/* ground shadow */}
      <ellipse cx={0} cy={6} rx={seated ? 230 : 120} ry={18} fill="#000" opacity={0.35} />
      {/* feet */}
      {!seated && (
        <>
          <ellipse cx={-34 + step * 18} cy={-2} rx={30} ry={12} fill="#3A2C22" />
          <ellipse cx={34 - step * 18} cy={-2} rx={30} ry={12} fill="#3A2C22" />
        </>
      )}
      {/* back arm (behind body) when walking */}
      {/* body */}
      <path d={body} fill={`url(#${g})`} />
      {/* rim light along the lit edge */}
      <path d={body} fill="none" stroke={rim} strokeWidth={4} opacity={0.22} />
      {/* placket + buttons */}
      <path d={`M 0 ${sh + 2} L 0 ${sh + 150}`} stroke={shade} strokeWidth={3} opacity={0.8} />
      {[0, 1, 2].map((i) => <circle key={i} cx={0} cy={sh + 40 + i * 40} r={4} fill={shade} />)}
      {/* collar */}
      <path d={`M -34 ${sh - 2} Q 0 ${sh + 22} 34 ${sh - 2}`} fill="none" stroke={shade} strokeWidth={5} />
      {/* folds */}
      {!seated && <path d={`M -40 ${sh + 200} Q -48 ${-120} -52 ${-14} M 46 ${sh + 220} Q 52 ${-120} 58 ${-14}`} stroke={shade} strokeWidth={3} fill="none" opacity={0.5} />}
      {/* arms (sleeves) + hands */}
      {[L, R].map((a, i) => (
        <g key={i}>
          <path d={arm(a[0], a[1], a[2], a[3], a[4], a[5])} stroke={`url(#${g})`} strokeWidth={46} strokeLinecap="round" fill="none" />
          <path d={arm(a[0], a[1], a[2], a[3], a[4], a[5])} stroke={shade} strokeWidth={46} strokeLinecap="round" fill="none" opacity={0.18} />
          {pose === "dua" || pose === "kneel" ? (
            <path d={`M ${a[4] - 30} ${a[5] - 14} Q ${a[4] - 4} ${a[5] + 34} ${a[4] + 30} ${a[5] - 14} Q ${a[4]} ${a[5] - 2} ${a[4] - 30} ${a[5] - 14} Z`} fill={`url(#${sk})`} transform={`rotate(${i ? -18 : 18} ${a[4]} ${a[5]})`} />
          ) : (
            <circle cx={a[4]} cy={a[5] + 6} r={19} fill={`url(#${sk})`} />
          )}
        </g>
      ))}
      {/* neck */}
      <rect x={-20} y={sh - 30} width={40} height={36} rx={14} fill={shadeOf(skin)} />
      {/* head */}
      <g transform={`rotate(${tilt} 0 ${headY + 60})`}>
        <ellipse cx={0} cy={headY} rx={60} ry={68} fill={`url(#${sk})`} />
        {/* ears */}
        <ellipse cx={-60} cy={headY + 4} rx={10} ry={16} fill={shadeOf(skin)} />
        <ellipse cx={60} cy={headY + 4} rx={10} ry={16} fill={shadeOf(skin)} />
        {/* beard */}
        {beard && (
          <path d={`M -58 ${headY - 2} C -58 ${headY + 60}, -30 ${headY + 98}, 0 ${headY + 100} C 30 ${headY + 98}, 58 ${headY + 60}, 58 ${headY - 2} C 50 ${headY + 30}, 34 ${headY + 22}, 0 ${headY + 26} C -34 ${headY + 22}, -50 ${headY + 30}, -58 ${headY - 2} Z`} fill={beard} />
        )}
        {/* eyes + brows */}
        <g transform={`translate(${rimSide * 4} ${headUp})`}>
          <ellipse cx={-21} cy={headY - 6} rx={6.5} ry={8 * blink} fill="#1A1410" />
          <ellipse cx={21} cy={headY - 6} rx={6.5} ry={8 * blink} fill="#1A1410" />
          <circle cx={-19} cy={headY - 9} r={2} fill="#fff" opacity={blink > 0.5 ? 0.8 : 0} />
          <circle cx={23} cy={headY - 9} r={2} fill="#fff" opacity={blink > 0.5 ? 0.8 : 0} />
          <path d={`M -33 ${headY - 24} Q -21 ${headY - 30} -10 ${headY - 24} M 10 ${headY - 24} Q 21 ${headY - 30} 33 ${headY - 24}`} stroke={beard ?? "#2B211C"} strokeWidth={5} strokeLinecap="round" fill="none" />
          {/* nose + mouth */}
          <path d={`M 0 ${headY + 2} Q 6 ${headY + 14} 0 ${headY + 18}`} stroke={shadeOf(skin)} strokeWidth={3} fill="none" />
          <path d={pose === "talk" && Math.sin(t * 9) > 0 ? `M -10 ${headY + 34} Q 0 ${headY + 44} 10 ${headY + 34} Z` : `M -10 ${headY + 35} Q 0 ${headY + 40} 10 ${headY + 35}`} stroke="#5A2E22" strokeWidth={3} fill={pose === "talk" ? "#5A2E22" : "none"} strokeLinecap="round" />
          {beard && <path d={`M -22 ${headY + 28} Q 0 ${headY + 20} 22 ${headY + 28}`} stroke={beard} strokeWidth={7} strokeLinecap="round" fill="none" />}
        </g>
        {/* kufi */}
        {cap && (
          <g>
            <path d={`M -61 ${headY - 26} C -60 ${headY - 92}, 60 ${headY - 92}, 61 ${headY - 26} Z`} fill={cap} />
            <path d={`M -61 ${headY - 26} Q 0 ${headY - 16} 61 ${headY - 26}`} stroke={shadeOf(cap)} strokeWidth={6} fill="none" />
            {Array.from({ length: 18 }).map((_, i) => {
              const row = Math.floor(i / 6), col = i % 6;
              return <circle key={i} cx={-40 + col * 16 + (row % 2) * 8} cy={headY - 40 - row * 14} r={2.6} fill={shadeOf(cap)} />;
            })}
          </g>
        )}
        {/* rim light on head */}
        <path d={`M ${rimSide * 52} ${headY - 40} Q ${rimSide * 66} ${headY} ${rimSide * 50} ${headY + 46}`} stroke={rim} strokeWidth={4} opacity={0.45} fill="none" strokeLinecap="round" />
      </g>
    </g>
  );
};

function shadeOf(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * 0.78), g = Math.round(((n >> 8) & 255) * 0.78), b = Math.round((n & 255) * 0.78);
  return `rgb(${r},${g},${b})`;
}
