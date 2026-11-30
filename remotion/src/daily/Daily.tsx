// Daily voiceless reels — 5 formats driven by props. Text and sources come only
// from content/bank (verified). Nothing here invents wording.
import { loadFont as loadAmiri } from "@remotion/google-fonts/Amiri";
import { loadFont as loadAmiriQuran } from "@remotion/google-fonts/AmiriQuran";
import React from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { C, EASE, F } from "../reel/theme";

const amiri = loadAmiri("normal", { weights: ["400", "700"], subsets: ["arabic"] });
const amiriQ = loadAmiriQuran("normal", { weights: ["400"], subsets: ["arabic"] });

export type DailyFormat = "virtue" | "dua" | "verse" | "challenge" | "complete";
export type DailyProps = {
  format: DailyFormat;
  text: string;
  source: string; // "صحيح مسلم" or "البقرة · 152"
  handle: string;
  context?: string; // Hisn al-Muslim chapter, e.g. "دعاء الريح"
};

export const FORMAT_LABEL: Record<DailyFormat, { tag: string; headline: string; cta: string }> = {
  virtue: { tag: "فضل ذِكر", headline: "كلماتٌ أجرها عظيم", cta: "احفظه وقُلها اليوم" },
  dua: { tag: "دعاء من السنّة", headline: "ادعُ بها اليوم", cta: "شاركه مع من تحب" },
  verse: { tag: "آية اليوم", headline: "تأمّل هذه الآية", cta: "احفظه وارجع له" },
  challenge: { tag: "تحدّي اليوم", headline: "قُلها اليوم ولو مرة", cta: "اكتب «تمّ» في التعليقات" },
  complete: { tag: "أكمِل الذِّكر", headline: "هل تحفظ تكملته؟", cta: "اكتب تكملته في التعليقات قبل أن تشاهد" },
};

// Timing model shared with tools/daily.py (keep in sync).
export const WPS = 2.0; // words per second while revealing
export const timing = (p: DailyProps) => {
  const n = p.text.split(/\s+/).filter(Boolean).length;
  const intro = 1.4;
  const reveal = Math.max(2.5, n / WPS);
  const quiz = p.format === "complete" ? 3.6 : 0;
  const hold = 2.8;
  const outro = 2.6;
  return { n, intro, reveal, quiz, hold, outro, total: intro + reveal + quiz + hold + outro };
};

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const sourceLine = (s: string) => (s === "متفق عليه" ? "متفق عليه" : s === "صحيح البخاري" ? "رواه البخاري" : s === "صحيح مسلم" ? "رواه مسلم" : s);
const ease = { ...cl, easing: EASE };

// Original motif: a slowly turning eight-point star drawn with two squares.
const Star: React.FC<{ t: number; r: number; o: number }> = ({ t, r, o }) => (
  <g transform={`translate(540 960) rotate(${t * 3})`} opacity={o}>
    {[0, 45].map((a) => (
      <rect key={a} x={-r} y={-r} width={r * 2} height={r * 2} transform={`rotate(${a})`} fill="none" stroke={C.accent} strokeOpacity={0.16} strokeWidth={3} rx={12} />
    ))}
    <circle r={r * 0.62} fill="none" stroke={C.text} strokeOpacity={0.06} strokeWidth={2} />
  </g>
);

const Background: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: `radial-gradient(110% 65% at 50% 48%, ${C.surface} 0%, ${C.bg} 58%, ${C.bgDeep} 100%)` }}>
    <svg width="100%" height="100%" viewBox="0 0 1080 1920">
      <Star t={t} r={420} o={1} />
      {Array.from({ length: 22 }).map((_, i) => {
        const x = random(`dx${i}`) * 1080;
        const sp = 6 + random(`ds${i}`) * 10;
        const y = (random(`dy${i}`) * 1920 - t * sp + 1920 * 6) % 1920;
        return <circle key={i} cx={x} cy={y} r={1.5 + random(`dr${i}`) * 2.2} fill={C.glow} opacity={0.06 + random(`do${i}`) * 0.12} />;
      })}
    </svg>
  </AbsoluteFill>
);

export const Daily: React.FC<DailyProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const T = timing(p);
  const L = FORMAT_LABEL[p.format];
  const words = p.text.split(/\s+/).filter(Boolean);
  const isVerse = p.format === "verse";
  const font = isVerse ? amiriQ.fontFamily : amiri.fontFamily;
  const size = T.n <= 8 ? 92 : T.n <= 16 ? 80 : T.n <= 28 ? 68 : T.n <= 42 ? 58 : 50;

  // "complete" shows the first part, pauses on a countdown, then reveals the rest.
  const split = p.format === "complete" ? Math.max(2, Math.round(words.length * 0.45)) : words.length;
  const r0 = T.intro;
  const firstDur = (T.reveal * split) / words.length;
  const wordAt = (i: number) =>
    i < split ? r0 + (i / Math.max(1, split)) * firstDur : r0 + firstDur + T.quiz + ((i - split) / Math.max(1, words.length - split)) * (T.reveal - firstDur);
  const revealEnd = T.intro + T.reveal + T.quiz;
  const sourceIn = interpolate(t, [revealEnd - 0.2, revealEnd + 0.4], [0, 1], ease);
  const ctaIn = interpolate(t, [T.total - T.outro, T.total - T.outro + 0.5], [0, 1], ease);
  const headIn = interpolate(t, [0.1, 0.6], [0, 1], ease);
  const fadeOut = interpolate(t, [T.total - 0.35, T.total], [1, 0], cl);
  const quizP = p.format === "complete" ? interpolate(t, [r0 + firstDur, r0 + firstDur + T.quiz], [0, 1], cl) : -1;

  return (
    <AbsoluteFill style={{ background: C.bg, direction: "rtl" }}>
      <Background t={t} />
      <AbsoluteFill style={{ opacity: fadeOut }}>
        {/* tag + headline */}
        <div style={{ position: "absolute", top: 230, width: "100%", textAlign: "center", opacity: headIn, transform: `translateY(${(1 - headIn) * 14}px)` }}>
          <span style={{ fontFamily: F.ar, fontWeight: 600, fontSize: 32, color: C.accent, border: `2px solid ${C.accent}`, borderRadius: 40, padding: "8px 28px" }}>{L.tag}</span>
          <div style={{ fontFamily: F.ar, fontWeight: 700, fontSize: 64, color: C.text, marginTop: 34 }}>{L.headline}</div>
          {p.context && p.format !== "verse" && (
            <div style={{ fontFamily: F.ar, fontWeight: 500, fontSize: 30, color: "rgba(242,235,221,0.55)", marginTop: 14 }}>من «حصن المسلم» · {p.context}</div>
          )}
        </div>

        {/* sacred text, word by word */}
        <div style={{ position: "absolute", top: 520, bottom: 680, left: 80, right: 80, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ fontFamily: font, fontSize: size, lineHeight: 1.9, color: C.text, textAlign: "center", textShadow: "0 4px 30px rgba(0,0,0,0.5)" }}>
            {isVerse && <span style={{ color: C.accent, opacity: interpolate(t, [r0 - 0.3, r0], [0, 1], cl) }}>﴿ </span>}
            {words.map((w, i) => {
              const at = wordAt(i);
              const q = interpolate(t, [at, at + 0.3], [0, 1], ease);
              const hidden = p.format === "complete" && i >= split;
              return (
                <span key={i} style={{ opacity: hidden ? q : 0.18 + 0.82 * q, color: hidden && q > 0 ? C.accent : C.text, display: "inline-block", transform: `translateY(${(1 - q) * 8}px)`, marginInline: "0.12em" }}>
                  {hidden && q === 0 ? "…" : w}
                </span>
              );
            })}
            {isVerse && <span style={{ color: C.accent, opacity: sourceIn }}> ﴾</span>}
          </div>
        </div>

        {/* countdown for "complete" */}
        {quizP >= 0 && quizP < 1 && (
          <svg style={{ position: "absolute", top: 1250, left: 470 }} width={140} height={140} viewBox="0 0 140 140">
            <circle cx={70} cy={70} r={58} fill="none" stroke={C.surface} strokeWidth={10} />
            <circle cx={70} cy={70} r={58} fill="none" stroke={C.accent} strokeWidth={10} strokeDasharray={364} strokeDashoffset={364 * quizP} transform="rotate(-90 70 70)" strokeLinecap="round" />
            <text x={70} y={88} textAnchor="middle" fontFamily={F.ar} fontWeight={700} fontSize={52} fill={C.text}>
              {"٣٢١"[Math.min(2, Math.floor(quizP * 3))]}
            </text>
          </svg>
        )}

        {/* source */}
        <div style={{ position: "absolute", top: 1262, width: "100%", textAlign: "center", opacity: sourceIn, fontFamily: F.ar, fontWeight: 600, fontSize: 36, color: C.accent }}>
          {isVerse ? `سورة ${p.source}` : sourceLine(p.source)}
        </div>

        {/* challenge checkbox */}
        {p.format === "challenge" && (
          <svg style={{ position: "absolute", top: 1328, left: 500 }} width={80} height={80} viewBox="0 0 80 80" opacity={ctaIn}>
            <rect x={6} y={6} width={68} height={68} rx={16} fill="none" stroke={C.positive} strokeWidth={6} />
            <path d="M 22 42 L 36 56 L 60 26" fill="none" stroke={C.positive} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={60} strokeDashoffset={60 * (1 - interpolate(t, [T.total - T.outro + 0.3, T.total - T.outro + 0.9], [0, 1], ease))} />
          </svg>
        )}

        {/* CTA + handle */}
        <div style={{ position: "absolute", top: 1420, width: "100%", textAlign: "center", opacity: ctaIn, transform: `translateY(${(1 - ctaIn) * 12}px)` }}>
          <div style={{ fontFamily: F.ar, fontWeight: 600, fontSize: 38, color: C.text }}>{L.cta}</div>
          <div style={{ fontFamily: F.ar, fontWeight: 500, fontSize: 28, color: "rgba(242,235,221,0.55)", marginTop: 14, direction: "ltr" }}>{p.handle}</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
