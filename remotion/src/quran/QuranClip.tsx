// Quran clip: a real reciter (never an AI voice) over a calm stock clip, one ayah on screen at a time.
// Text is the Uthmani script from quran.com; footage is free-licence (Pexels).
import { loadFont as loadQuran } from "@remotion/google-fonts/AmiriQuran";
import { loadFont as loadAmiri } from "@remotion/google-fonts/Amiri";
import React from "react";
import { AbsoluteFill, Audio, interpolate, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

const quran = loadQuran("normal", { weights: ["400"], subsets: ["arabic"] });
const amiri = loadAmiri("normal", { weights: ["400", "700"], subsets: ["arabic"] });
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type QuranClipProps = {
  video: string; rate: number; audio: string; durationSec: number; surah: string; reciter: string; handle: string;
  lines: { s: number; e: number; text: string; basmala?: boolean }[]; center?: boolean;
};

export const QuranClip: React.FC<QuranClipProps> = (p) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const zoom = interpolate(t, [0, p.durationSec], [1.0, 1.08]);
  const fadeIn = interpolate(t, [0, 0.6], [0, 1], cl);
  const fadeOut = interpolate(t, [p.durationSec - 0.8, p.durationSec], [1, 0], cl);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})`, opacity: fadeIn * fadeOut }}>
        <OffthreadVideo src={staticFile(p.video)} playbackRate={p.rate} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </AbsoluteFill>
      {p.center ? <AbsoluteFill style={{ background: "rgba(0,0,0,0.42)" }} /> : <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.05) 25%, rgba(0,0,0,0.15) 45%, rgba(0,0,0,0.7) 70%, rgba(0,0,0,0.8) 100%)" }} />}
      {/* top: surah name */}
      {!p.center && <div style={{ position: "absolute", top: 250, width: "100%", textAlign: "center", fontFamily: amiri.fontFamily, fontWeight: 700, fontSize: 46, color: "#F2D9A6", textShadow: "0 3px 14px rgba(0,0,0,0.8)", opacity: fadeOut }}>
        ﴿ {p.surah} ﴾
      </div>}
      {/* ayah */}
      {p.lines.map((l, i) => {
        const o = p.center ? interpolate(t, [l.s - 0.05, l.s + 0.15, l.e - 0.05, l.e + 0.1], [0, 1, 1, 0], cl) : interpolate(t, [l.s - 0.2, l.s + 0.2, l.e + 0.05, l.e + 0.4], [0, 1, 1, 0], cl);
        if (o <= 0) return null;
        const y = interpolate(t, [l.s - 0.3, l.s + 0.5], [18, 0], cl);
        if (p.center) {
          const n = l.text.length, size = n <= 22 ? 124 : n <= 34 ? 108 : 92;
          return (
            <div key={i} style={{ position: "absolute", top: 760, left: 60, right: 60, height: 400, display: "flex", alignItems: "center", justifyContent: "center", opacity: o }}>
              <div style={{ direction: "rtl", fontFamily: quran.fontFamily, fontSize: size, lineHeight: 1.9, color: "#FFFFFF", textAlign: "center", textShadow: "0 0 26px rgba(255,255,255,0.35), 0 4px 22px rgba(0,0,0,0.85)", transform: `scale(${interpolate(t, [l.s - 0.05, l.s + 0.3], [0.96, 1], cl)})` }}>{l.text}</div>
            </div>
          );
        }
        return (
          <div key={i} style={{ position: "absolute", top: 1060, left: 80, right: 150, height: 330, display: "flex", alignItems: "center", justifyContent: "center", opacity: o, transform: `translateY(${y}px)` }}>
            <div style={{ direction: "rtl", fontFamily: quran.fontFamily, fontSize: l.basmala ? 70 : l.text.length > 90 ? 58 : l.text.length > 50 ? 66 : 84, lineHeight: 2.1, textWrap: "balance", color: "#FFFFFF", textAlign: "center", textShadow: "0 4px 24px rgba(0,0,0,0.9)" }}>
              {l.text}
            </div>
          </div>
        );
      })}
      <div style={{ position: "absolute", top: p.center ? 1300 : 1440, width: "100%", textAlign: "center", fontFamily: amiri.fontFamily, fontSize: 30, color: "rgba(255,255,255,0.75)", textShadow: "0 2px 10px rgba(0,0,0,0.9)", opacity: fadeOut }}>
        {p.reciter} · {p.handle}
      </div>
      <Audio src={staticFile(p.audio)} />
    </AbsoluteFill>
  );
};
