// Cover image for a reel (1080x1920 still): one of our scenes + the man, and a big
// readable title. Instagram's profile grid crops covers to 3:4 (y 240..1680), so all
// text stays inside that band. Same layout on every cover, so the grid reads as a series.
import { loadFont as loadAmiri } from "@remotion/google-fonts/Amiri";
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { F } from "../reel/theme";
import { GULF, OutfitCtx, Pose } from "./Man";
import { PropLayer } from "./Props";
import { SCENES } from "./Scenes";

const amiri = loadAmiri("normal", { weights: ["700"], subsets: ["arabic"] });
const GOLD = "#F2C48A", CREAM = "#FFF3DC";

export type CoverProps = {
  scene: string; pose: Pose; prop?: string; propY?: number; at?: number; zoom?: number;
  outfit?: "gulf"; pill?: string; title: string[]; hl?: string[]; size?: number; sub?: string; handle: string;
};

const Title: React.FC<{ line: string; hl: string[] }> = ({ line, hl }) => (
  <div>
    {line.split(/(\s+)/).map((w, i) => (hl.some((h) => w.includes(h))
      ? <span key={i} style={{ color: GOLD, textShadow: "0 0 40px rgba(242,196,138,0.55), 0 6px 30px rgba(0,0,0,0.9)" }}>{w}</span>
      : <span key={i}>{w}</span>))}
  </div>
);

export const Cover: React.FC<CoverProps> = (p) => {
  const Comp = SCENES[p.scene] ?? SCENES.light;
  const t = p.at ?? 2.2;
  return (
    <AbsoluteFill style={{ background: "#0B0907" }}>
      <AbsoluteFill style={{ transform: `scale(${p.zoom ?? 1.15})`, transformOrigin: "50% 0%" }}>{/* man lower and bigger: title has the sky */}
        <svg width="100%" height="100%" viewBox="0 0 1080 1920">
          <OutfitCtx.Provider value={p.outfit === "gulf" ? GULF : null}><Comp t={t} d={6} u="cv" pose={p.pose} /></OutfitCtx.Provider>
          {p.prop && <PropLayer name={p.prop} t={1.6} dur={99} u="cvp" fps={30} y={p.propY ?? 1010} s={0.9} />}
        </svg>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(120% 70% at 50% 55%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.55) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.7) 20%, rgba(0,0,0,0.35) 38%, rgba(0,0,0,0) 50%, rgba(0,0,0,0) 72%, rgba(0,0,0,0.55) 90%, rgba(0,0,0,0.75) 100%)" }} />

      <div style={{ position: "absolute", top: 290, left: 60, right: 60, direction: "rtl", textAlign: "center" }}>
        {p.pill && (
          <div style={{ display: "inline-block", fontFamily: F.ar, fontWeight: 600, fontSize: 36, color: GOLD, border: `2px solid ${GOLD}`, borderRadius: 40, padding: "8px 34px 12px", background: "rgba(11,9,7,0.45)" }}>
            {p.pill}
          </div>
        )}
        <div style={{ fontFamily: amiri.fontFamily, fontWeight: 700, fontSize: p.size ?? 164, lineHeight: 1.22, color: CREAM, marginTop: 34, textShadow: "0 6px 30px rgba(0,0,0,0.9)" }}>
          {p.title.map((l, i) => <Title key={i} line={l} hl={p.hl ?? []} />)}
        </div>
        <div style={{ width: 220, height: 3, margin: "26px auto 0", background: `linear-gradient(90deg, rgba(242,196,138,0), ${GOLD}, rgba(242,196,138,0))` }} />
        {p.sub && (
          <div style={{ fontFamily: F.ar, fontWeight: 600, fontSize: 46, lineHeight: 1.45, color: CREAM, marginTop: 24, textShadow: "0 3px 18px rgba(0,0,0,0.95)" }}>{p.sub}</div>
        )}
      </div>

      <div style={{ position: "absolute", top: 1590, width: "100%", textAlign: "center", fontFamily: F.ar, fontWeight: 600, fontSize: 32, color: "rgba(255,243,220,0.8)", letterSpacing: 1, textShadow: "0 2px 12px rgba(0,0,0,0.9)" }}>
        {p.handle}
      </div>
    </AbsoluteFill>
  );
};

// Opening of every reel: the cover's title over the first scene, fully visible at frame 0
// (Instagram's first frame and the hook are the same), then it lifts away at `end` seconds.
export type Hook = { pill?: string; title: string[]; hl?: string[]; size?: number; top?: number; scale?: number };
// `back` (loop reels): the title comes back at that time and is fully on screen in the last frame,
// so the reel's end flows straight into its first frame and plays again (replays count as watch time).
export const HookTitle: React.FC<{ t: number; end: number; hook?: Hook; top?: number; back?: number }> = ({ t, end, hook, top = 300, back }) => {
  if (!hook) return null;
  const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const gone = interpolate(t, [end, end + 0.4], [1, 0], cl);
  const ret = back !== undefined ? interpolate(t, [back, back + 0.45], [0, 1], cl) : 0;
  const out = Math.max(gone, ret);
  if (out <= 0) return null;
  const punch = ret > 0 ? 1 : interpolate(t, [0, 0.35], [1.1, 1], cl);
  const breathe = ret > 0 ? 1 : (1 + 0.025 * Math.min(1, t / end)) * punch;
  return (
    <div style={{ position: "absolute", top: hook.top ?? top, left: 90, right: 150, direction: "rtl", textAlign: "center", opacity: out, transform: `translateY(${(1 - out) * -40}px) scale(${breathe})` }}>
      {hook.pill && (
        <div style={{ display: "inline-block", fontFamily: F.ar, fontWeight: 600, fontSize: 34, color: GOLD, border: `2px solid ${GOLD}`, borderRadius: 40, padding: "8px 32px 12px", background: "rgba(11,9,7,0.5)" }}>{hook.pill}</div>
      )}
      <div style={{ fontFamily: amiri.fontFamily, fontWeight: 700, fontSize: Math.round((hook.size ?? 164) * (hook.scale ?? 0.82)), lineHeight: 1.2, color: CREAM, marginTop: 26, textShadow: "0 6px 30px rgba(0,0,0,0.95)" }}>
        {hook.title.map((l, i) => <Title key={i} line={l} hl={hook.hl ?? []} />)}
      </div>
      <div style={{ width: 200, height: 3, margin: "20px auto 0", background: `linear-gradient(90deg, rgba(242,196,138,0), ${GOLD}, rgba(242,196,138,0))` }} />
    </div>
  );
};
