import React from "react";
import { C } from "./theme";

// All parts are SVG <g> groups placed in a 1080x1920 viewBox.

type BeanProps = {
  x: number;
  y: number; // feet position
  s?: number;
  color?: string;
  mood?: "calm" | "happy" | "sad" | "surprised";
  look?: number; // -1 left .. 1 right
  hat?: boolean;
  bob?: number; // 0..1 squash
  armUp?: number; // 0..1
  opacity?: number;
};

// Rounded "bean" character: soft pill body, round head, dot eyes. Original design.
export const Bean: React.FC<BeanProps> = ({ x, y, s = 1, color = C.text, mood = "calm", look = 0, hat, bob = 0, armUp = 0, opacity = 1 }) => {
  const sq = 1 - bob * 0.06;
  const ex = look * 7;
  const mouth =
    mood === "happy" ? "M -14 6 Q 0 20 14 6" : mood === "sad" ? "M -12 14 Q 0 4 12 14" : mood === "surprised" ? "" : "M -10 10 L 10 10";
  return (
    <g transform={`translate(${x} ${y}) scale(${s} ${s * sq})`} opacity={opacity}>
      <ellipse cx={0} cy={4} rx={70} ry={12} fill="#000" opacity={0.28} />
      {/* legs */}
      <rect x={-34} y={-70} width={22} height={70} rx={11} fill={color} opacity={0.9} />
      <rect x={12} y={-70} width={22} height={70} rx={11} fill={color} opacity={0.9} />
      {/* body */}
      <rect x={-58} y={-250} width={116} height={200} rx={58} fill={color} />
      {/* arms */}
      <g transform={`rotate(${-20 - armUp * 120} -50 -200)`}>
        <rect x={-62} y={-210} width={22} height={110} rx={11} fill={color} />
      </g>
      <g transform={`rotate(${20} 50 -200)`}>
        <rect x={40} y={-210} width={22} height={110} rx={11} fill={color} />
      </g>
      {/* head */}
      <circle cx={0} cy={-312} r={62} fill={color} />
      <circle cx={-20 + ex} cy={-318} r={7} fill={C.bg} />
      <circle cx={20 + ex} cy={-318} r={7} fill={C.bg} />
      {mood === "surprised" ? (
        <circle cx={ex} cy={-284} r={9} fill={C.bg} />
      ) : (
        <path d={mouth} transform={`translate(${ex} -296)`} stroke={C.bg} strokeWidth={5} fill="none" strokeLinecap="round" />
      )}
      {hat && (
        <g>
          <rect x={-78} y={-372} width={156} height={16} rx={8} fill={C.accent} />
          <rect x={-48} y={-430} width={96} height={66} rx={14} fill={C.accent} />
        </g>
      )}
    </g>
  );
};

// Little round chick. lift: -1 (left foot up) .. 1 (right foot up)
export const Chick: React.FC<{ x: number; y: number; s?: number; lift?: number; hop?: number; look?: number; opacity?: number }> = ({
  x,
  y,
  s = 1,
  lift = 0,
  hop = 0,
  look = 0,
  opacity = 1,
}) => (
  <g transform={`translate(${x} ${y - hop * 26}) scale(${s})`} opacity={opacity}>
    <ellipse cx={0} cy={hop * 26 + 2} rx={40} ry={8} fill="#000" opacity={0.25} />
    <line x1={-14} y1={-10} x2={-16} y2={lift < 0 ? -10 + lift * 18 : 0} stroke={C.accent} strokeWidth={6} strokeLinecap="round" />
    <line x1={14} y1={-10} x2={16} y2={lift > 0 ? -10 - lift * 18 : 0} stroke={C.accent} strokeWidth={6} strokeLinecap="round" />
    <ellipse cx={0} cy={-48} rx={44} ry={42} fill={C.chick} />
    <ellipse cx={-22} cy={-44} rx={18} ry={24} fill={C.chickShade} />
    <circle cx={0} cy={-98} r={30} fill={C.chick} />
    <circle cx={-9 + look * 5} cy={-104} r={5} fill={C.bg} />
    <circle cx={11 + look * 5} cy={-104} r={5} fill={C.bg} />
    <path d={`M ${-6 + look * 6} -94 L ${14 + look * 8} -88 L ${-6 + look * 6} -82 Z`} fill={C.accent} />
  </g>
);

// The plate (الصاجة). heat 0..1 turns it glowing ember with heat waves.
export const Tray: React.FC<{ x: number; y: number; w?: number; heat?: number; t?: number }> = ({ x, y, w = 420, heat = 0, t = 0 }) => {
  const plate = heat > 0 ? mix("#3A4440", "#FF5A1F", heat) : "#3A4440";
  return (
    <g transform={`translate(${x} ${y})`}>
      {heat > 0 && (
        <ellipse cx={0} cy={0} rx={w * 0.75} ry={70} fill={C.accent} opacity={heat * 0.35} filter="url(#blur30)" />
      )}
      <rect x={-w / 2 - 20} y={2} width={w + 40} height={60} rx={14} fill="#26302C" />
      <rect x={-w / 2} y={-14} width={w} height={26} rx={13} fill={plate} />
      {heat > 0.05 &&
        [-0.3, 0, 0.3].map((k, i) => {
          const ph = (t * 1.2 + i * 0.33) % 1;
          return (
            <path
              key={i}
              d={`M ${k * w} -30 q 16 -30 0 -60 q -16 -30 0 -60`}
              transform={`translate(0 ${-ph * 60})`}
              stroke={C.glow}
              strokeWidth={6}
              fill="none"
              strokeLinecap="round"
              opacity={heat * (1 - ph) * 0.9}
            />
          );
        })}
    </g>
  );
};

export const Note: React.FC<{ x: number; y: number; s?: number; opacity?: number }> = ({ x, y, s = 1, opacity = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity} fill={C.text}>
    <ellipse cx={0} cy={0} rx={16} ry={12} transform="rotate(-20)" />
    <rect x={12} y={-60} width={6} height={60} rx={3} />
    <path d="M 18 -60 q 22 8 20 30 q -6 -14 -20 -14 Z" />
  </g>
);

export const SvgDefs: React.FC = () => (
  <defs>
    <filter id="blur30" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation={30} />
    </filter>
    <filter id="blur12" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation={12} />
    </filter>
  </defs>
);

export function mix(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, "0")).join("");
}
