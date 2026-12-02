// Voice reel: borrowed voice (with permission) + our cinematic scenes + verified text.
import { loadFont as loadAmiri } from "@remotion/google-fonts/Amiri";
import React from "react";
import { AbsoluteFill, Audio, interpolate, random, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, EASE, F } from "../reel/theme";
import { Pose } from "./Man";
import { Hook, HookTitle } from "./Cover";
import { PropLayer } from "./Props";
import { SCENES } from "./Scenes";

const amiri = loadAmiri("normal", { weights: ["400", "700"], subsets: ["arabic"] });
type W = { w: string; s: number; e: number };
type Seg = { kind: "cap" | "dua"; start: number; end: number; sceneEnd: number; text: string; scene: string; pose: Pose; words: W[];
  prop?: string; propAt?: number; tr?: "fade" | "iris" | "wipe" | "rise"; hl?: string[]; en?: string };
export type DuaProps = { id: string; title: string; audio: string; durationSec: number; source: string; handle: string; segments: Seg[]; speechEnd?: number; cta?: boolean; hook?: Hook; hookEnd?: number; loop?: boolean };

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = { ...cl, easing: EASE };
const XF = 0.45; // crossfade seconds
// Instagram covers the top ~220 px, the bottom ~420 px (name, caption, audio) and the right
// ~140 px (like/comment/share). The scene is lifted so the text sits above the bottom band.
export const LIFT = 250;

const Scene: React.FC<{ seg: Seg; dur: number; idx: number; hold?: number }> = ({ seg, dur, idx, hold = 0 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const Comp = SCENES[seg.scene] ?? SCENES.light;
  const tr = idx === 0 ? "fade" : seg.tr ?? "fade";
  const o = interpolate(t, [0, tr === "fade" ? XF : 0.01, dur, dur + XF], [idx === 0 ? 1 : 0, 1, 1, 0], cl);
  // shaped reveals: iris (circle grows from the centre) / wipe (sweeps in from the right) / rise (from below)
  const q = interpolate(t, [0, XF * 1.7], [0, 1], { ...cl, easing: EASE });
  const clip = tr === "iris" ? `circle(${q * 120}% at 50% 48%)` : tr === "wipe" ? `inset(0 0 0 ${(1 - q) * 100}%)` : tr === "rise" ? `inset(${(1 - q) * 100}% 0 0 0)` : undefined;
  // slow camera: push in + drift, direction alternates per scene
  const k = t / Math.max(dur, 0.1);
  // opening move (frame 0 is already in motion), centred on the man's head so it never pushes him into the title
  const snap = idx === 0 ? interpolate(t, [0, 0.7], [1.1, 1], { ...cl, easing: EASE }) : 1;
  const sc = 1.04 + 0.07 * k;
  const dx = (idx % 2 ? -1 : 1) * 18 * k;
  return (
    <AbsoluteFill style={{ opacity: o, clipPath: clip, transform: `translate(${dx}px, ${-LIFT}px) scale(${sc})`, transformOrigin: "50% 62%" }}>
      <AbsoluteFill style={{ transform: `scale(${snap})`, transformOrigin: "50% 41%" }}>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920">
        <Comp t={t} d={dur} u={`s${idx}`} pose={seg.pose} />
        {seg.prop && <PropLayer name={seg.prop} t={t - Math.max(seg.propAt ?? 0.15, hold)} dur={dur - Math.max(seg.propAt ?? 0.15, hold)} u={`p${idx}`} fps={fps} y={800} />}
      </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Grain: React.FC = () => {
  const f = useCurrentFrame();
  const seed = Math.floor(random(`g${Math.floor(f / 2)}`) * 1000);
  return (
    <AbsoluteFill style={{ mixBlendMode: "overlay", opacity: 0.22, pointerEvents: "none" }}>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920">
        <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={seed} stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter>
        <rect width="1080" height="1920" filter="url(#grain)" />
      </svg>
    </AbsoluteFill>
  );
};

const Line: React.FC<{ seg: Seg; t: number }> = ({ seg, t }) => {
  const toks = seg.text.split(/\s+/).filter(Boolean);
  const n = toks.length, ws = seg.words;
  const dua = seg.kind === "dua";
  const o = interpolate(t, [seg.start - 0.25, seg.start + 0.15, seg.sceneEnd - 0.2, seg.sceneEnd + 0.1], [0, 1, 1, 0], cl);
  const size = dua ? (n <= 2 ? 112 : n <= 4 ? 78 : n <= 7 ? 68 : 58) : n <= 4 ? 60 : 50;
  return (
    <div style={{ position: "absolute", top: 1150, left: 90, right: 150, height: 320, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", direction: "rtl", opacity: o }}>
      <div style={{ fontFamily: dua ? amiri.fontFamily : F.ar, fontWeight: dua ? 700 : 600, fontSize: size, lineHeight: dua ? 1.9 : 1.5, color: C.text, textAlign: "center", textShadow: "0 4px 24px rgba(0,0,0,0.85)" }}>
        {toks.map((w, i) => {
          const at = ws.length ? ws[Math.min(ws.length - 1, Math.floor((i * ws.length) / n))].s : seg.start + (i / n) * (seg.end - seg.start);
          const q = interpolate(t, [at - 0.08, at + 0.28], [0, 1], ease);
          const hot = (seg.hl ?? []).some((h) => w.includes(h));
          const pk = hot ? interpolate(t, [at, at + 0.18, at + 0.45], [1, 1.12, 1], cl) : 1;
          return (
            <span key={i} style={{ opacity: 0.18 + 0.82 * q, display: "inline-block", marginInline: "0.13em", transform: `translateY(${(1 - q) * 10}px) scale(${pk})`, color: hot && q > 0.5 ? "#F2C48A" : q > 0.5 && dua ? "#FFF3DC" : undefined, textShadow: hot && q > 0.5 ? "0 0 28px rgba(242,196,138,0.55), 0 4px 24px rgba(0,0,0,0.85)" : undefined }}>{w}</span>
          );
        })}
      </div>
      {seg.en && (
        <div style={{ direction: "ltr", fontFamily: F.ar, fontWeight: 500, fontSize: 32, lineHeight: 1.35, color: "rgba(242,235,221,0.8)", textAlign: "center", marginTop: 10, maxWidth: 820, textShadow: "0 3px 16px rgba(0,0,0,0.9)", opacity: interpolate(t, [seg.start + 0.35, seg.start + 0.85], [0, 1], cl) }}>{seg.en}</div>
      )}
    </div>
  );
};

// end card: our handle + follow / like / save / share icons popping in one after another
const ICONS: [string, string][] = [
  ["M 12 12 m -4 0 a 4 4 0 1 0 8 0 a 4 4 0 1 0 -8 0 M 4 21 c 0 -4 4 -6 8 -6 s 8 2 8 6 M 19 4 v 6 M 16 7 h 6", "تابع"],
  ["M 12 20 C 2 13 3 5 8 5 c 2 0 3 1 4 3 c 1 -2 2 -3 4 -3 c 5 0 6 8 -4 15 Z", "أعجبني"],
  ["M 6 3 h 12 v 18 l -6 -5 l -6 5 Z", "احفظ"],
  ["M 21 3 L 3 10 l 7 3 l 3 7 Z M 10 13 L 21 3", "شارك"],
];
export const EndCard: React.FC<{ t: number; handle: string; line?: string }> = ({ t, handle, line = "ذكرٌ صغير… أجرٌ عظيم" }) => {
  const { fps } = useVideoConfig();
  if (t < 0) return null;
  const bg = interpolate(t, [0, 0.5], [0, 0.96], cl);
  const h = interpolate(t, [0.1, 0.6], [0, 1], ease);
  return (
    <AbsoluteFill style={{ background: `rgba(11,9,7,${bg})`, alignItems: "center", justifyContent: "center", direction: "rtl" }}>
      <div style={{ opacity: h, transform: `translateY(${(1 - h) * 30}px)`, fontFamily: F.ar, fontWeight: 700, fontSize: 64, color: C.text, textShadow: "0 0 40px rgba(242,196,138,0.35)" }}>{handle}</div>
      <div style={{ opacity: h, fontFamily: F.ar, fontWeight: 500, fontSize: 34, color: "#F2C48A", marginTop: 18, textAlign: "center", maxWidth: 900 }}>{line}</div>
      <div style={{ display: "flex", gap: 70, marginTop: 90 }}>
        {ICONS.map(([d, label], i) => {
          const s = spring({ frame: Math.max(0, (t - 0.5 - i * 0.22) * fps), fps, config: { damping: 9, stiffness: 160, mass: 0.6 } });
          const on = t > 1.1 + i * 0.22;
          return (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${s})` }}>
              <svg width={96} height={96} viewBox="0 0 24 24">
                <path d={d} fill={on && (i === 1 || i === 2) ? "#F2C48A" : "none"} stroke={on ? "#F2C48A" : C.text} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" />
              </svg>
              <div style={{ fontFamily: F.ar, fontWeight: 600, fontSize: 28, color: C.text, marginTop: 10 }}>{label}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const Dua: React.FC<DuaProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const segs = p.segments;
  const last = segs[segs.length - 1];
  // loop reels: no end card and no fade to black; the opening title comes back for the last frames
  const back = p.loop ? p.durationSec - 0.9 : undefined;
  const loopOut = back !== undefined ? interpolate(t, [back - 0.2, back + 0.2], [1, 0], cl) : 1;
  const endOut = (p.cta && p.speechEnd ? interpolate(t, [p.speechEnd, p.speechEnd + 0.4], [1, 0], cl) : 1) * loopOut;
  const hookEnd = p.hook ? p.hookEnd ?? 1.8 : 0;
  const titleIn = interpolate(t, p.hook ? [hookEnd + 0.45, hookEnd + 0.95] : [0.2, 0.8], [0, 1], ease) * endOut;
  const endIn = interpolate(t, [last.start + 0.5, last.start + 1.2], [0, 1], ease);
  const duaSegs = segs.filter((s) => s.kind === "dua");
  const doneN = duaSegs.filter((s) => t >= s.start).length;

  return (
    <AbsoluteFill style={{ background: "#0B0907" }}>
      {segs.map((s, i) => {
        const st = i === 0 ? 0 : s.start - XF / 2;
        const dur = s.sceneEnd - st;
        return (
          <Sequence key={i} from={Math.round(st * fps)} durationInFrames={Math.max(1, Math.round((dur + XF) * fps))} layout="none">
            <Scene seg={s} dur={dur} idx={i} hold={p.hook ? Math.max(0, (p.hookEnd ?? 1.8) + 0.3 - st) : 0} />
          </Sequence>
        );
      })}
      {/* grade: vignette + bottom/top shade for text */}
      <AbsoluteFill style={{ background: "radial-gradient(120% 75% at 50% 48%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.55) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0) 24%, rgba(0,0,0,0) 57%, rgba(0,0,0,0.78) 73%, rgba(0,0,0,0.88) 100%)" }} />
      <Grain />
      {/* header */}
      <div style={{ position: "absolute", top: 230, left: 90, right: 150, direction: "rtl", opacity: titleIn, textAlign: "center" }}>
        <div style={{ display: "flex", gap: 6 }}>
          {duaSegs.map((_, i) => <div key={i} style={{ flex: 1, height: 5, borderRadius: 3, background: i < doneN ? "#F2C48A" : "rgba(242,235,221,0.18)" }} />)}
        </div>
        {!p.hook && <div style={{ fontFamily: F.ar, fontWeight: 700, fontSize: 54, color: C.text, marginTop: 38, textShadow: "0 3px 18px rgba(0,0,0,0.7)" }}>{p.title}</div>}
        <div style={{ fontFamily: F.ar, fontWeight: 600, fontSize: 30, color: "#F2C48A", marginTop: p.hook ? 22 : 12, textShadow: "0 2px 12px rgba(0,0,0,0.8)" }}>{p.source}</div>
      </div>
      <HookTitle t={t} end={hookEnd} hook={p.hook} back={back} />
      <div style={{ opacity: loopOut }}>{segs.map((s, i) => (t >= s.start - 0.3 && t < s.sceneEnd + 0.2 ? <Line key={i} seg={s} t={t} /> : null))}</div>
      {p.cta && !p.loop && p.speechEnd && <EndCard t={t - p.speechEnd} handle={p.handle} />}
      <div style={{ position: "absolute", top: 1770, width: "100%", textAlign: "center", opacity: p.cta ? 0 : endIn * loopOut, fontFamily: F.ar, fontWeight: 500, fontSize: 30, color: "rgba(242,235,221,0.7)" }}>{p.handle}</div>
      {!p.loop && <AbsoluteFill style={{ background: "#000", opacity: interpolate(t, [0, p.durationSec - 0.8, p.durationSec], [0, 0, 1], cl) }} />}
      <Audio src={staticFile(p.audio)} />
    </AbsoluteFill>
  );
};
