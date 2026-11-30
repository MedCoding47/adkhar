// Count-along reel: 100 salawat on the Prophet ﷺ. Our scenes + character, a string of
// beads that advances one bead per count, a ring counter, +10 for each salawat
// (hadith: "من صلى علي واحدة صلى الله عليه بها عشرا", Muslim), end card.
import { loadFont as loadAmiri } from "@remotion/google-fonts/Amiri";
import React from "react";
import { AbsoluteFill, Audio, interpolate, random, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, EASE, F } from "../reel/theme";
import { EndCard } from "./Dua";
import { Pose } from "./Man";
import { Sparkles } from "./Props";
import { SCENES } from "./Scenes";

const amiri = loadAmiri("normal", { weights: ["700"], subsets: ["arabic"] });
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const GOLD = "#F2C48A", CREAM = "#FFF3DC";

export type SalawatProps = { audio: string; count: number; per: number; intro: number; hold: number; outro: number; handle: string };
export const salawatLen = (p: SalawatProps) => p.intro + (p.count - 1) * p.per + p.hold + p.outro;

const AR = "٠١٢٣٤٥٦٧٨٩";
const ar = (n: number) => String(n).replace(/\d/g, (d) => AR[+d]);

const BLOCKS: { scene: string; pose: Pose }[] = [
  { scene: "night_sky", pose: "dua" },
  { scene: "mosque_out", pose: "dua" },
  { scene: "mosque_in", pose: "sit" },
  { scene: "dawn", pose: "lookup" },
];

const SceneBlock: React.FC<{ i: number; dur: number }> = ({ i, dur }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const b = BLOCKS[i];
  const Comp = SCENES[b.scene];
  const q = interpolate(t, [0, 0.8], [0, 1], { ...cl, easing: EASE });
  const k = t / dur;
  return (
    <AbsoluteFill style={{ clipPath: i ? `circle(${q * 120}% at 50% 40%)` : undefined, opacity: i ? 1 : q, transform: `scale(${1.04 + 0.05 * k})`, transformOrigin: "50% 62%" }}>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920">
        <Comp t={t} d={dur} u={`b${i}`} pose={b.pose} />
      </svg>
    </AbsoluteFill>
  );
};

export const Salawat: React.FC<SalawatProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const t100 = p.intro + (p.count - 1) * p.per;
  const endAt = t100 + p.hold;
  const total = salawatLen(p);
  // k = how many salawat have started (0 during the intro)
  const k = t < p.intro ? 0 : Math.min(p.count, Math.floor((t - p.intro) / p.per) + 1);
  const tk = p.intro + (k - 1) * p.per; // start of the current count
  const since = k ? t - tk : 99;
  const step = interpolate(since, [0, 0.38], [0, 1], { ...cl, easing: EASE });
  const pos = k ? k - 1 + step : -0.6 + interpolate(t, [p.intro - 0.8, p.intro], [0, 0.6], cl); // bead under the light
  const pulse = 1 + 0.05 * Math.exp(-since * 6);
  const ui = interpolate(t, [0.3, 1], [0, 1], cl) * interpolate(t, [endAt - 0.2, endAt + 0.3], [1, 0], cl);
  const done = t >= t100 + 0.3;
  const milestone = k === 33 || k === 66 || k === 100;

  const blockLen = 25 * p.per;
  const starts = BLOCKS.map((_, i) => (i === 0 ? 0 : p.intro + i * blockLen - 0.4));

  return (
    <AbsoluteFill style={{ background: "#0B0907" }}>
      {BLOCKS.map((_, i) => {
        const st = starts[i];
        const en = i + 1 < BLOCKS.length ? starts[i + 1] + 1 : total;
        return (
          <Sequence key={i} from={Math.round(st * fps)} durationInFrames={Math.round((en - st) * fps)} layout="none">
            <SceneBlock i={i} dur={en - st} />
          </Sequence>
        );
      })}
      <AbsoluteFill style={{ background: "radial-gradient(120% 75% at 50% 48%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.55) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.15) 24%, rgba(0,0,0,0) 40%, rgba(0,0,0,0) 64%, rgba(0,0,0,0.8) 80%, rgba(0,0,0,0.88) 100%)" }} />

      {/* beads + floating +10 */}
      <AbsoluteFill style={{ opacity: ui }}>
        <svg width="100%" height="100%" viewBox="0 0 1080 1920">
          <defs>
            <radialGradient id="bd-lit" cx="0.35" cy="0.35" r="0.7"><stop offset="0" stopColor="#fff" /><stop offset="0.5" stopColor={CREAM} /><stop offset="1" stopColor={GOLD} /></radialGradient>
            <radialGradient id="bd-dim" cx="0.35" cy="0.35" r="0.7"><stop offset="0" stopColor="#B9A88C" /><stop offset="1" stopColor="#5A4A38" /></radialGradient>
            <radialGradient id="bd-glow"><stop offset="0" stopColor={GOLD} stopOpacity={0.75} /><stop offset="1" stopColor={GOLD} stopOpacity={0} /></radialGradient>
          </defs>
          <path d={Array.from({ length: 23 }).map((_, j) => { const x = -60 + j * 55; const y = 600 + 0.00042 * (x - 540) ** 2; return `${j ? "L" : "M"} ${x} ${y}`; }).join(" ")} stroke="#8C6A44" strokeWidth={3} fill="none" opacity={0.7} />
          <circle cx={540} cy={600} r={120 * pulse} fill="url(#bd-glow)" />
          {Array.from({ length: 21 }).map((_, j) => {
            const i = Math.floor(pos) - 10 + j; // bead index (0-based)
            if (i < 0 || i >= p.count) return null;
            const x = 540 - (i - pos) * 72; // counted beads move to the right (RTL)
            const y = 600 + 0.00042 * (x - 540) ** 2;
            const lit = i < k;
            const big = (i + 1) % 33 === 0 || i === p.count - 1;
            const near = Math.max(0, 1 - Math.abs(x - 540) / 90);
            const r = (big ? 27 : 21) + near * 9;
            return <circle key={i} cx={x} cy={y} r={r} fill={`url(#${lit ? "bd-lit" : "bd-dim"})`} stroke={lit ? GOLD : "#3A2E22"} strokeWidth={2} />;
          })}
          {k > 0 && !done && (
            <text x={540} y={interpolate(since, [0, 1.1], [540, 420], cl)} textAnchor="middle" fontFamily={F.ar} fontWeight={700} fontSize={44} fill={GOLD} opacity={interpolate(since, [0, 0.15, 0.8, 1.1], [0, 1, 1, 0], cl)}>+{ar(10)}</text>
          )}
          {milestone && since < 1.6 && (
            <g transform="translate(540 600)">
              <circle r={interpolate(since, [0, 1.2], [40, 330], cl)} fill="none" stroke={GOLD} strokeWidth={6} opacity={interpolate(since, [0, 1.2], [0.9, 0], cl)} />
              <Sparkles t={since * 2 + 1} seed={`ms${k}`} n={16} r={260} />
            </g>
          )}
        </svg>
      </AbsoluteFill>

      {/* header */}
      <div style={{ position: "absolute", top: 160, left: 72, right: 72, direction: "rtl", textAlign: "center", opacity: ui }}>
        <div style={{ height: 6, borderRadius: 3, background: "rgba(242,235,221,0.18)", overflow: "hidden", direction: "rtl" }}>
          <div style={{ width: `${(k / p.count) * 100}%`, height: "100%", background: GOLD, marginInlineStart: 0 }} />
        </div>
        <div style={{ fontFamily: F.ar, fontWeight: 700, fontSize: 52, color: C.text, marginTop: 34, textShadow: "0 3px 18px rgba(0,0,0,0.7)" }}>عُدّ معنا: {ar(100)} صلاة على النبي ﷺ</div>
        <div style={{ fontFamily: F.ar, fontWeight: 600, fontSize: 29, color: GOLD, marginTop: 14, textShadow: "0 2px 12px rgba(0,0,0,0.8)" }}>«مَن صلّى عليَّ واحدةً صلّى اللهُ عليه بها عشرًا» · رواه مسلم</div>
      </div>

      {/* the salawat line + ring counter */}
      <div style={{ position: "absolute", top: 1400, left: 60, right: 60, direction: "rtl", textAlign: "center", opacity: ui }}>
        <div style={{ fontFamily: amiri.fontFamily, fontWeight: 700, fontSize: 92, lineHeight: 1.6, color: k ? CREAM : C.text, transform: `scale(${pulse})`, textShadow: `0 0 ${30 * (pulse - 1) * 20}px rgba(242,196,138,0.6), 0 4px 24px rgba(0,0,0,0.85)` }}>
          اللهمَّ صلِّ على <span style={{ color: GOLD }}>محمد</span>
        </div>
        <div style={{ display: "flex", justifyContent: "center", marginTop: 26 }}>
          <svg width={190} height={190} viewBox="-95 -95 190 190">
            <circle r={78} fill="rgba(11,9,7,0.75)" stroke="rgba(242,235,221,0.18)" strokeWidth={8} />
            <circle r={78} fill="none" stroke={GOLD} strokeWidth={8} strokeLinecap="round" strokeDasharray={`${(2 * Math.PI * 78 * k) / p.count} 999`} transform="rotate(-90)" />
            <text y={k ? 14 : 10} textAnchor="middle" fontFamily={F.ar} fontWeight={700} fontSize={k >= 100 ? 54 : 64} fill={C.text}>{k ? ar(k) : ""}</text>
            <text y={44} textAnchor="middle" fontFamily={F.ar} fontWeight={500} fontSize={20} fill="rgba(242,235,221,0.6)">{k ? `من ${ar(p.count)}` : ""}</text>
          </svg>
        </div>
      </div>

      {/* intro line */}
      <div style={{ position: "absolute", top: 760, width: "100%", textAlign: "center", direction: "rtl", fontFamily: F.ar, fontWeight: 700, fontSize: 46, color: C.text, textShadow: "0 3px 18px rgba(0,0,0,0.8)", opacity: interpolate(t, [0.6, 1.2, p.intro - 0.6, p.intro], [0, 1, 1, 0], cl) }}>
        دقيقتان فقط… وألف صلاةٍ من الله عليك 🤍
      </div>

      {/* 100 reached */}
      {done && (
        <div style={{ position: "absolute", top: 680, width: "100%", textAlign: "center", direction: "rtl", opacity: interpolate(t, [t100 + 0.3, t100 + 0.9, endAt - 0.2, endAt + 0.2], [0, 1, 1, 0], cl) }}>
          <div style={{ fontFamily: F.ar, fontWeight: 700, fontSize: 54, color: CREAM, textShadow: "0 0 30px rgba(242,196,138,0.6), 0 3px 18px rgba(0,0,0,0.8)" }}>
            {ar(100)} صلاة = {ar(1000)} صلاة من الله عليك
          </div>
          <div style={{ fontFamily: F.ar, fontWeight: 600, fontSize: 34, color: GOLD, marginTop: 10, textShadow: "0 2px 14px rgba(0,0,0,0.9)" }}>بإذن الله ✨</div>
        </div>
      )}

      <EndCard t={t - endAt} handle={p.handle} line="اكتب في التعليقات: اللهم صلِّ وسلّم على نبينا محمد ﷺ" />
      <AbsoluteFill style={{ background: "#000", opacity: interpolate(t, [0, total - 0.8, total], [0, 0, 1], cl) }} />
      <Audio src={staticFile(p.audio)} />
    </AbsoluteFill>
  );
};
