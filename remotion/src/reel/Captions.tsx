import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, EASE, F } from "./theme";

export type Word = { w: string; s: number; e: number; key?: boolean; brk?: boolean };

const MAX_WORDS = 4;
const GAP_BREAK = 0.35;

// Split spoken words into short chunks (≤4 words, break on pauses).
export const chunkWords = (words: Word[]) => {
  const chunks: Word[][] = [];
  let cur: Word[] = [];
  words.forEach((w, i) => {
    const prev = words[i - 1];
    if (cur.length && (w.brk || cur.length >= MAX_WORDS || (prev && w.s - prev.e > GAP_BREAK))) {
      chunks.push(cur);
      cur = [];
    }
    cur.push(w);
  });
  if (cur.length) chunks.push(cur);
  return chunks;
};

export const Captions: React.FC<{ words: Word[]; y?: number; pad?: [number, number] }> = ({ words, y = 0.72, pad = [72, 72] }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const t = frame / fps;
  const chunks = React.useMemo(() => chunkWords(words), [words]);

  const idx = chunks.findIndex((c, i) => {
    const end = chunks[i + 1] ? chunks[i + 1][0].s : c[c.length - 1].e + 0.6;
    return t >= c[0].s && t < end;
  });
  if (idx < 0) return null;
  const chunk = chunks[idx];
  const next = chunks[idx + 1];
  const clearAt = next ? next[0].s : chunk[chunk.length - 1].e + 0.6;
  const out = interpolate(t, [clearAt - 0.12, clearAt], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <div
      style={{
        position: "absolute",
        top: height * y,
        left: pad[0],
        right: pad[1],
        direction: "rtl",
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: "0 18px",
        fontFamily: F.ar,
        fontWeight: 600,
        fontSize: 62,
        lineHeight: 1.45,
        opacity: out,
        textShadow: "0 4px 24px rgba(0,0,0,0.55)",
      }}
    >
      {chunk.map((w, i) => {
        const p = interpolate(t, [w.s, w.s + 0.16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
        const sweep = interpolate(t, [w.s + 0.05, w.s + 0.31], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
        return (
          <span
            key={i}
            style={{
              position: "relative",
              color: w.key ? C.accent : C.text,
              opacity: 0.35 + 0.65 * p,
              transform: `translateY(${(1 - p) * 10}px)`,
              display: "inline-block",
            }}
          >
            {w.w}
            {w.key && (
              <span
                style={{
                  position: "absolute",
                  right: 0,
                  bottom: 6,
                  height: 8,
                  borderRadius: 4,
                  width: `${sweep * 100}%`,
                  background: C.accent,
                }}
              />
            )}
          </span>
        );
      })}
    </div>
  );
};
