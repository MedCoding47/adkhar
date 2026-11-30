import React from "react";
import { AbsoluteFill, Audio, interpolate, random, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Word } from "./Captions";
import { SvgDefs } from "./Cartoon";
import { CloseScene, HomeScene, HookScene, MarketScene, MeaningScene, OthersScene, RevealScene } from "./Scenes";
import { SCENES_02A } from "./scenes02a";
import { SCENES_02B } from "./scenes02b";
import { C, EASE, F } from "./theme";

export type SceneDef = { id: string; start: number; end: number; headline: string; accent?: string; chapter: number };
export type ReelData = {
  audio: string;
  durationSec: number;
  source: string;
  chapters: string[];
  darkTurn: [number, number] | null;
  scenes: SceneDef[];
  words: Word[];
};

const SCENES: Record<string, React.FC<{ dur: number }>> = {
  hook: HookScene,
  others: OthersScene,
  market: MarketScene,
  home: HomeScene,
  reveal: RevealScene,
  meaning: MeaningScene,
  close: CloseScene,
  ...SCENES_02A,
  ...SCENES_02B,
};

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Background: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: `radial-gradient(120% 70% at 50% 45%, ${C.surface} 0%, ${C.bg} 55%, ${C.bgDeep} 100%)` }}>
    <svg width="100%" height="100%" viewBox="0 0 1080 1920">
      {Array.from({ length: 26 }).map((_, i) => {
        const x = random(`x${i}`) * 1080;
        const sp = 8 + random(`s${i}`) * 14;
        const y = (random(`y${i}`) * 1920 - t * sp + 1920 * 4) % 1920;
        return <circle key={i} cx={x + Math.sin(t * 0.4 + i) * 12} cy={y} r={1.5 + random(`r${i}`) * 2.5} fill={C.text} opacity={0.08 + random(`o${i}`) * 0.12} />;
      })}
    </svg>
  </AbsoluteFill>
);

const ChapterTicks: React.FC<{ chapters: string[]; current: number; source: string }> = ({ chapters, current, source }) => (
  <div style={{ position: "absolute", top: 150, left: 72, right: 72, direction: "rtl", fontFamily: F.ar }}>
    <div style={{ display: "flex", gap: 10 }}>
      {chapters.map((_, i) => (
        <div
          key={i}
          style={{
            flex: 1,
            height: 6,
            borderRadius: 3,
            background: i < current ? C.text : i === current ? C.accent : "rgba(242,235,221,0.15)",
          }}
        />
      ))}
    </div>
    <div style={{ display: "flex", justifyContent: "space-between", marginTop: 18, fontSize: 26, fontWeight: 500, letterSpacing: 0.5 }}>
      <span style={{ color: C.accent }}>
        {String(current + 1).padStart(2, "0")} · {chapters[current]}
      </span>
      <span style={{ color: "rgba(242,235,221,0.5)" }}>{source}</span>
    </div>
  </div>
);

const Headline: React.FC<{ scene: SceneDef; t: number }> = ({ scene, t }) => {
  const local = t - scene.start;
  const p = interpolate(local, [0, 0.42], [0, 1], { ...cl, easing: EASE });
  const pa = interpolate(local, [0.25, 0.7], [0, 1], { ...cl, easing: EASE });
  const out = interpolate(t, [scene.end - 0.26, scene.end], [1, 0], cl);
  return (
    <div style={{ position: "absolute", top: 290, left: 72, right: 72, textAlign: "center", direction: "rtl", opacity: out }}>
      <div style={{ fontFamily: F.ar, fontWeight: 700, fontSize: 86, lineHeight: 1.15, color: C.text, opacity: p, transform: `translateY(${(1 - p) * 14}px)` }}>
        {scene.headline}
      </div>
      {scene.accent && (
        <div style={{ fontFamily: F.accent, fontWeight: 700, fontSize: 76, lineHeight: 1.2, color: C.accent, marginTop: 8, opacity: pa, transform: `translateY(${(1 - pa) * 14}px)` }}>
          {scene.accent}
        </div>
      )}
    </div>
  );
};

export const Reel: React.FC<{ data: ReelData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const scene = data.scenes.find((s) => t >= s.start && t < s.end) ?? data.scenes[data.scenes.length - 1];
  const dark = data.darkTurn ? interpolate(t, [data.darkTurn[0], data.darkTurn[0] + 0.8, data.darkTurn[1] - 0.6, data.darkTurn[1]], [0, 0.62, 0.62, 0], cl) : 0;
  const fadeIn = interpolate(t, [0, 0.25], [0, 1], cl);

  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Background t={t} />
      {data.scenes.map((s) => {
        const Comp = SCENES[s.id];
        const from = Math.round(s.start * fps);
        const dur = Math.round((s.end - s.start) * fps);
        return (
          <Sequence key={s.id + s.start} from={from} durationInFrames={dur} layout="none">
            <SceneFrame dur={s.end - s.start}>
              <Comp dur={s.end - s.start} />
            </SceneFrame>
          </Sequence>
        );
      })}
      <AbsoluteFill style={{ background: "#000", opacity: dark }} />
      <Headline scene={scene} t={t} />
      <ChapterTicks chapters={data.chapters} current={scene.chapter} source={data.source} />
      <Captions words={data.words} />
      <AbsoluteFill style={{ background: C.bgDeep, opacity: 1 - fadeIn }} />
      <Audio src={staticFile(data.audio)} />
    </AbsoluteFill>
  );
};

// Fades each scene in/out and gives a slow 4% camera push.
const SceneFrame: React.FC<{ dur: number; children: React.ReactNode }> = ({ dur, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const o = interpolate(t, [0, 0.42, dur - 0.26, dur], [0, 1, 1, 0], cl);
  const push = 1 + 0.04 * (t / dur);
  return (
    <AbsoluteFill style={{ opacity: o, transform: `scale(${push})`, transformOrigin: "50% 60%" }}>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920">
        <SvgDefs />
        {children}
      </svg>
    </AbsoluteFill>
  );
};
