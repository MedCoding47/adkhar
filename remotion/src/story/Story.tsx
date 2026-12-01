// Story reels: everyday scene → inner lamp dims → turn → verified hadith reveal → light returns.
import { loadFont as loadAmiri } from "@remotion/google-fonts/Amiri";
import { loadFont as loadAmiriQuran } from "@remotion/google-fonts/AmiriQuran";
import React from "react";
import { AbsoluteFill, Audio, interpolate, random, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Word } from "../reel/Captions";
import { Bean, mix, SvgDefs } from "../reel/Cartoon";
import { C, EASE, F } from "../reel/theme";
import { Hook, HookTitle } from "../dua/Cover";

const amiri = loadAmiri("normal", { weights: ["400", "700"], subsets: ["arabic"] });
const amiriQ = loadAmiriQuran("normal", { weights: ["400"], subsets: ["arabic"] });

type Seg = { kind: "beat" | "intro" | "hadith" | "resolve" | "cta"; scene: string; lamp: number; say: string; start: number; end: number; sceneEnd: number; words: Word[]; text?: string; source?: string; verse?: boolean };
export type StoryProps = { id: string; title: string; audio: string; durationSec: number; source: string; context: string; hadith: string; cta: string; handle: string; segments: Seg[]; credit?: string; hook?: Hook; hookEnd?: number };

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = { ...cl, easing: EASE };
const FLOOR = 1290;
const srcLine = (s: string) => (s === "متفق عليه" ? "متفق عليه" : s === "صحيح البخاري" ? "رواه البخاري" : s === "صحيح مسلم" ? "رواه مسلم" : s);

// The character, with a lamp glowing on the chest.
const Hero: React.FC<{ x: number; y: number; s?: number; lamp: number; mood?: "calm" | "happy" | "sad" | "surprised"; look?: number; armUp?: number; bob?: number; rot?: number; t: number }> = ({ x, y, s = 0.8, lamp, mood = "calm", look = 0, armUp = 0, bob = 0, rot = 0, t }) => {
  const pulse = 1 + Math.sin(t * 2.6) * 0.06;
  return (
    <g transform={`rotate(${rot} ${x} ${y - 150 * s})`}>
      <Bean x={x} y={y} s={s} mood={mood} look={look} armUp={armUp} bob={bob} color={mix("#9AA19C", C.text, 0.4 + lamp * 0.6)} />
      <circle cx={x} cy={y - 160 * s} r={90 * s * lamp * pulse} fill={C.glow} opacity={0.45 * lamp} filter="url(#blur30)" />
      <circle cx={x} cy={y - 160 * s} r={16 * s} fill={mix("#4A4F4C", C.glow, lamp)} />
    </g>
  );
};

const Floor: React.FC = () => <rect x={0} y={FLOOR} width={1080} height={4} fill={C.text} opacity={0.1} />;

// ---------- scenes (t = seconds since scene start) ----------
type SP = { t: number; lamp: number; dur: number };

const Phone: React.FC<SP> = ({ t, lamp }) => (
  <g>
    <Floor />
    <rect x={250} y={1110} width={330} height={60} rx={26} fill={C.surface} />
    <rect x={270} y={1170} width={20} height={120} fill={C.surface} />
    <rect x={540} y={1170} width={20} height={120} fill={C.surface} />
    <Hero x={415} y={1180} s={0.7} lamp={lamp} mood="calm" look={1} armUp={0.35} t={t} />
    <ellipse cx={470} cy={930} rx={60} ry={40} fill="#7FB4FF" opacity={0.18} filter="url(#blur12)" />
    {/* big phone with scrolling feed */}
    <g transform="translate(620 620)">
      <rect x={0} y={0} width={300} height={560} rx={42} fill="#111816" stroke={C.text} strokeOpacity={0.25} strokeWidth={6} />
      <clipPath id="ph"><rect x={14} y={30} width={272} height={500} rx={26} /></clipPath>
      <g clipPath="url(#ph)">
        {Array.from({ length: 12 }).map((_, i) => {
          const y = 40 + i * 190 - ((t * 260) % 190) - Math.floor(t * 260 / 190) * 0;
          const yy = ((y - 40 + 2280 - ((t * 260) % 2280)) % 2280) - 150;
          return <rect key={i} x={26} y={yy} width={248} height={170} rx={18} fill={["#2E4A63", "#5A3B5E", "#3D5A47", "#6A4E36"][i % 4]} />;
        })}
      </g>
    </g>
  </g>
);

const Clock: React.FC<SP> = ({ t, lamp }) => (
  <g>
    <Floor />
    <g transform="translate(540 820)">
      <circle r={210} fill={C.surface} stroke={C.text} strokeOpacity={0.3} strokeWidth={10} />
      {Array.from({ length: 12 }).map((_, i) => (
        <rect key={i} x={-4} y={-190} width={8} height={26} rx={4} fill={C.text} opacity={0.5} transform={`rotate(${i * 30})`} />
      ))}
      <rect x={-6} y={-150} width={12} height={150} rx={6} fill={C.text} transform={`rotate(${t * 720})`} />
      <rect x={-8} y={-100} width={16} height={100} rx={8} fill={C.accent} transform={`rotate(${t * 60})`} />
      <circle r={14} fill={C.text} />
    </g>
    <Hero x={540} y={FLOOR} s={0.55} lamp={lamp} mood="sad" t={t} />
  </g>
);

const Desk: React.FC<SP> = ({ t, lamp }) => {
  const papers = Math.min(9, Math.floor(t * 2.5));
  return (
    <g>
      <Floor />
      <rect x={300} y={1080} width={560} height={30} rx={12} fill={C.surface} />
      <rect x={330} y={1110} width={22} height={180} fill={C.surface} />
      <rect x={808} y={1110} width={22} height={180} fill={C.surface} />
      <rect x={560} y={960} width={190} height={120} rx={12} fill="#2A3431" stroke={C.text} strokeOpacity={0.2} strokeWidth={4} />
      <rect x={520} y={1072} width={270} height={10} rx={5} fill="#2A3431" />
      {Array.from({ length: papers }).map((_, i) => (
        <rect key={i} x={360 + (i % 2) * 6} y={1066 - i * 14} width={150} height={12} rx={3} fill={C.text} opacity={0.75} />
      ))}
      <Hero x={300} y={FLOOR} s={0.66} lamp={lamp} mood="sad" look={1} armUp={0.3 + Math.abs(Math.sin(t * 9)) * 0.15} t={t} />
      <path d={`M 330 ${830 + ((t * 40) % 40)} q 10 -20 0 -34 q -10 14 0 34`} fill="#7FB4FF" opacity={0.8} />
    </g>
  );
};

const City: React.FC<{ t: number; speed: number; warm?: boolean }> = ({ t, speed, warm }) => (
  <g>
    {Array.from({ length: 10 }).map((_, i) => {
      const w = 120 + (i % 3) * 40;
      const h = 220 + ((i * 97) % 260);
      const x = ((i * 170 - t * speed) % 1700 + 1700) % 1700 - 300;
      return <rect key={i} x={x} y={FLOOR - h} width={w} height={h} rx={10} fill={warm ? mix(C.surface, C.glow, 0.15) : C.surface} opacity={0.9} />;
    })}
  </g>
);

const Walk: React.FC<SP> = ({ t, lamp }) => (
  <g>
    <City t={t} speed={180} />
    <Floor />
    <Hero x={540} y={FLOOR} s={0.66} lamp={lamp} mood="calm" look={-1} bob={Math.abs(Math.sin(t * 8))} t={t} />
    <g transform="translate(640 760)" opacity={0.9}>
      <ellipse rx={150} ry={90} fill={C.surface} />
      {["✉", "⏰", "₪"].map((s, i) => (
        <text key={i} x={-70 + i * 70} y={20} textAnchor="middle" fontSize={56} fill={C.text} opacity={0.8}>{s}</text>
      ))}
    </g>
  </g>
);

const Morning: React.FC<SP> = ({ t, lamp, dur }) => {
  const rise = interpolate(t, [0, dur], [0, 1], cl);
  return (
    <g>
      <rect x={0} y={420} width={1080} height={FLOOR - 420} fill={mix(C.bg, "#F28C5B", 0.18 + rise * 0.12)} opacity={0.6} />
      <circle cx={760} cy={1150 - rise * 260} r={110} fill={C.glow} opacity={0.85} />
      <circle cx={760} cy={1150 - rise * 260} r={220} fill={C.glow} opacity={0.2} filter="url(#blur30)" />
      <City t={t} speed={60} warm />
      <Floor />
      <Hero x={460} y={FLOOR} s={0.66} lamp={lamp} mood="happy" look={-1} bob={Math.abs(Math.sin(t * 5)) * 0.6} t={t} />
      {[0, 1, 2].map((i) => (
        <path key={i} d="M 0 0 q 14 -12 28 0 q 14 -12 28 0" stroke={C.text} strokeWidth={5} fill="none" transform={`translate(${200 + i * 90 + t * 40} ${640 + i * 30 + Math.sin(t * 3 + i) * 10})`} />
      ))}
    </g>
  );
};

const Worry: React.FC<SP> = ({ t, lamp }) => {
  const boxes = Math.min(4, 1 + Math.floor(t * 1.4));
  return (
    <g>
      <Floor />
      {[[380, 640, 150], [620, 600, 180], [500, 520, 130]].map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x + Math.sin(t * 0.8 + i) * 16} ${y})`}>
          <ellipse rx={r} ry={r * 0.5} fill="#2A302D" />
          <ellipse cx={-r * 0.4} cy={-r * 0.2} rx={r * 0.6} ry={r * 0.4} fill="#2A302D" />
        </g>
      ))}
      {Math.floor(t * 3) % 5 === 0 && <path d="M 560 660 l -30 80 h 30 l -24 90" stroke={C.glow} strokeWidth={6} fill="none" opacity={0.7} />}
      {Array.from({ length: boxes }).map((_, i) => (
        <rect key={i} x={480 + (i % 2) * 14} y={880 - i * 70} width={120} height={66} rx={8} fill={["#5A4636", "#4A3D33", "#614B3A", "#54412F"][i]} transform={`rotate(${(i % 2 ? 4 : -4) + Math.sin(t * 2 + i) * 2} 540 ${900 - i * 70})`} />
      ))}
      <Hero x={540} y={FLOOR} s={0.66} lamp={lamp} mood="sad" armUp={0.9} bob={0.3} t={t} />
    </g>
  );
};

const Bed: React.FC<SP> = ({ t, lamp }) => (
  <g>
    <rect x={120} y={600} width={240} height={280} rx={20} fill="#151C2B" />
    <circle cx={260} cy={690} r={36} fill={C.text} opacity={0.85} />
    <circle cx={276} cy={680} r={32} fill="#151C2B" />
    <rect x={180} y={1120} width={720} height={70} rx={20} fill={C.surface} />
    <rect x={180} y={1060} width={160} height={70} rx={24} fill="#2C3733" />
    <rect x={180} y={1190} width={30} height={100} fill={C.surface} />
    <rect x={870} y={1190} width={30} height={100} fill={C.surface} />
    <Floor />
    <Hero x={560} y={1120} s={0.62} lamp={lamp} mood="sad" rot={-90 + Math.sin(t * 1.3) * 6} t={t} />
    <g transform="translate(830 960)">
      <rect x={-80} y={-46} width={160} height={92} rx={14} fill="#0B100E" stroke={C.text} strokeOpacity={0.2} strokeWidth={3} />
      <text x={0} y={18} textAnchor="middle" fontFamily={F.ar} fontWeight={700} fontSize={48} fill={C.alert}>{`0${2 + Math.floor(t / 2) % 2}:${String(47 + Math.floor(t * 2) % 12).padStart(2, "0")}`}</text>
    </g>
  </g>
);

const Window: React.FC<SP> = ({ t, lamp, dur }) => {
  const dawn = interpolate(t, [0, dur], [0, 1], cl);
  return (
    <g>
      <Floor />
      <rect x={290} y={560} width={500} height={600} rx={30} fill={mix("#141B2A", "#F28C5B", dawn * 0.5)} stroke={C.surface} strokeWidth={24} />
      <rect x={534} y={560} width={12} height={600} fill={C.surface} />
      <rect x={290} y={854} width={500} height={12} fill={C.surface} />
      <circle cx={660} cy={1080 - dawn * 160} r={60} fill={mix(C.text, C.glow, dawn)} opacity={0.8} />
      <Hero x={540} y={FLOOR} s={0.7} lamp={lamp} mood="calm" t={t} />
    </g>
  );
};

const Dark: React.FC<SP> = ({ t, lamp }) => (
  <g>
    {Array.from({ length: 30 }).map((_, i) => (
      <circle key={i} cx={random(`k${i}`) * 1080} cy={500 + random(`l${i}`) * 800} r={2 + random(`m${i}`) * 3} fill={C.text} opacity={0.05 + 0.08 * Math.abs(Math.sin(t + i))} />
    ))}
    <ellipse cx={540} cy={FLOOR} rx={200} ry={26} fill="#000" opacity={0.5} />
    <Hero x={540} y={FLOOR} s={0.5} lamp={lamp} mood="sad" t={t} />
  </g>
);

const Dhikr: React.FC<SP> = ({ t, lamp, dur }) => {
  const n = Math.min(100, Math.floor(interpolate(t, [0.3, dur - 0.3], [1, 100], cl)));
  return (
    <g>
      <Floor />
      {Array.from({ length: 33 }).map((_, i) => {
        const a = (i / 33) * Math.PI * 2 - Math.PI / 2;
        const on = i < (n % 34);
        return <circle key={i} cx={540 + Math.cos(a) * 260} cy={820 + Math.sin(a) * 260} r={on ? 16 : 11} fill={on ? C.glow : C.surface} />;
      })}
      <text x={540} y={850} textAnchor="middle" fontFamily={F.ar} fontWeight={700} fontSize={110} fill={C.text}>{String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d])}</text>
      <Hero x={540} y={FLOOR} s={0.6} lamp={lamp} mood="happy" t={t} />
    </g>
  );
};

const Restore: React.FC<SP> = ({ t, lamp }) => (
  <g>
    {Array.from({ length: 14 }).map((_, i) => (
      <rect key={i} x={536} y={300} width={8} height={1000} fill={C.glow} opacity={0.06} transform={`rotate(${i * 26 + t * 6} 540 ${FLOOR - 200})`} />
    ))}
    <circle cx={540} cy={FLOOR - 200} r={330} fill={C.glow} opacity={0.12} filter="url(#blur30)" />
    <Floor />
    {Array.from({ length: 8 }).map((_, i) => {
      const g = interpolate(t, [0.2 + i * 0.12, 0.8 + i * 0.12], [0, 1], ease);
      const x = 160 + i * 110;
      return (
        <g key={i} transform={`translate(${x} ${FLOOR})`}>
          <rect x={-3} y={-60 * g} width={6} height={60 * g} fill={C.positive} />
          <circle cy={-60 * g} r={12 * g} fill={[C.accent, C.chick, "#FF9BC2", C.positive][i % 4]} />
        </g>
      );
    })}
    <Hero x={540} y={FLOOR} s={0.72} lamp={lamp} mood="happy" armUp={interpolate(t, [0.2, 0.8], [0, 1], ease)} t={t} />
  </g>
);

const SCENES: Record<string, React.FC<SP>> = { phone: Phone, clock: Clock, desk: Desk, walk: Walk, morning: Morning, worry: Worry, bed: Bed, window: Window, dark: Dark, dhikr: Dhikr, restore: Restore };

// ---------- reveal ----------
const Reveal: React.FC<{ p: StoryProps; t: number; intro: Seg; had: Seg }> = ({ p, t, intro, had }) => {
  const beam = interpolate(t, [intro.start, intro.start + 1.2], [0, 1], ease);
  const isVerse = !!had.verse;
  const toks = (had.text ?? p.hadith).split(/\s+/).filter(Boolean);
  const src = had.source ?? p.source;
  const ws = had.words;
  const n = toks.length;
  const size = n <= 10 ? 76 : n <= 20 ? 64 : n <= 32 ? 54 : 46;
  const srcIn = interpolate(t, [had.end - 0.2, had.end + 0.5], [0, 1], ease);
  return (
    <AbsoluteFill>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920" style={{ position: "absolute" }}>
        <SvgDefs />
        <path d="M 470 0 L 610 0 L 820 1920 L 260 1920 Z" fill={C.glow} opacity={0.1 * beam} filter="url(#blur30)" />
        <rect x={530} y={0} width={20} height={1920} fill={C.glow} opacity={0.12 * beam} filter="url(#blur12)" />
      </svg>
      <div style={{ position: "absolute", top: 560, bottom: 700, left: 90, right: 150, display: "flex", alignItems: "center", justifyContent: "center", direction: "rtl" }}>
        <div style={{ fontFamily: isVerse ? amiriQ.fontFamily : amiri.fontFamily, fontSize: size, lineHeight: 1.85, color: C.text, textAlign: "center", textShadow: "0 4px 30px rgba(0,0,0,0.6)" }}>
          {isVerse && <span style={{ color: C.accent }}>﴿ </span>}
          {toks.map((w, i) => {
            const at = ws.length ? ws[Math.min(ws.length - 1, Math.floor((i * ws.length) / n))].s : had.start + (i / n) * (had.end - had.start);
            const q = interpolate(t, [at - 0.05, at + 0.3], [0, 1], ease);
            return (
              <span key={i} style={{ opacity: 0.12 + 0.88 * q, display: "inline-block", marginInline: "0.12em", transform: `translateY(${(1 - q) * 8}px)` }}>{w}</span>
            );
          })}
          {isVerse && <span style={{ color: C.accent }}> ﴾</span>}
        </div>
      </div>
      <div style={{ position: "absolute", top: 1235, width: "100%", textAlign: "center", opacity: srcIn, direction: "rtl" }}>
        <div style={{ fontFamily: F.ar, fontWeight: 700, fontSize: 38, color: C.accent }}>{isVerse ? `سورة ${src}` : srcLine(src)}</div>
        {!isVerse && <div style={{ fontFamily: F.ar, fontWeight: 500, fontSize: 26, color: "rgba(242,235,221,0.5)", marginTop: 8 }}>من «حصن المسلم» · {p.context}</div>}
      </div>
    </AbsoluteFill>
  );
};

const SceneFrame: React.FC<{ dur: number; first?: boolean; children: React.ReactNode }> = ({ dur, first, children }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const o = interpolate(t, [0, 0.35, dur - 0.25, dur], [first ? 1 : 0, 1, 1, 0], cl);
  return (
    <AbsoluteFill style={{ opacity: o, transform: `scale(${1.12 + 0.04 * (t / dur)})`, transformOrigin: "50% 64%" }}>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920">
        <SvgDefs />
        {children}
      </svg>
    </AbsoluteFill>
  );
};

const TINT: Record<string, string> = { phone: "#2E4A63", clock: "#6A4E36", desk: "#3A4A5E", walk: "#46524A", morning: "#F28C5B", worry: "#3B3550", bed: "#1E2A4A", window: "#4A3F5E", dark: "#000000", dhikr: "#3D5A47", restore: "#9A6A44" };
const SceneClock: React.FC<{ name: string; lamp0: number; lamp1: number; dur: number }> = ({ name, lamp0, lamp1, dur }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const lamp = interpolate(t, [0, Math.min(1.2, dur)], [lamp0, lamp1], ease);
  const Comp = SCENES[name] ?? Dark;
  return (
    <g>
      <ellipse cx={540} cy={980} rx={620} ry={560} fill={TINT[name] ?? C.surface} opacity={0.32} filter="url(#blur30)" />
      <Comp t={t} lamp={lamp} dur={dur} />
    </g>
  );
};

export const Story: React.FC<StoryProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const segs = p.segments;
  const pairs = segs.flatMap((s, i) => (s.kind === "hadith" ? [{ intro: segs[i - 1]?.kind === "intro" ? segs[i - 1] : s, had: s }] : []));
  const inHadith = segs.some((s) => s.kind === "hadith" && t >= s.start - 0.1 && t < s.sceneEnd);
  const cur = segs.find((s, i) => t >= (i === 0 ? 0 : s.start) && t < s.sceneEnd) ?? segs[segs.length - 1];
  const lampNow = cur.lamp;
  const dim = cur.scene === "reveal" ? 0.2 : (1 - lampNow) * 0.28;
  const capWords: Word[] = segs
    .filter((s) => s.kind !== "hadith")
    .flatMap((s) => s.words.map((w, i) => ({ ...w, brk: i === 0 })));
  const ctaIn = interpolate(t, [segs[segs.length - 1].start, segs[segs.length - 1].start + 0.5], [0, 1], ease);
  const hookEnd = p.hook ? p.hookEnd ?? 1.8 : 0;
  const titleIn = interpolate(t, p.hook ? [hookEnd + 0.45, hookEnd + 0.95] : [0.1, 0.6], [0, 1], ease);

  // group consecutive segments that share a scene into one continuous clip
  const blocks: { scene: string; start: number; end: number; lamps: number[] }[] = [];
  segs.forEach((s, i) => {
    const st = i === 0 ? 0 : s.start;
    const last = blocks[blocks.length - 1];
    if (last && last.scene === s.scene) {
      last.end = s.sceneEnd;
      last.lamps.push(s.lamp);
    } else blocks.push({ scene: s.scene, start: st, end: s.sceneEnd, lamps: [s.lamp] });
  });
  let prevLamp = segs[0].lamp;

  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <AbsoluteFill style={{ background: `radial-gradient(110% 65% at 50% 50%, ${C.surface} 0%, ${C.bg} 60%, ${C.bgDeep} 100%)` }} />
      {blocks.map((b, i) => {
        const from = Math.round(b.start * fps);
        const dur = Math.max(1, Math.round((b.end - b.start) * fps));
        const l0 = prevLamp;
        const l1 = b.lamps[b.lamps.length - 1];
        prevLamp = l1;
        if (b.scene === "reveal") return null;
        return (
          <Sequence key={i} from={from} durationInFrames={dur} layout="none">
            <SceneFrame dur={b.end - b.start} first={i === 0}>
              <SceneClock name={b.scene} lamp0={l0} lamp1={l1} dur={b.end - b.start} />
            </SceneFrame>
          </Sequence>
        );
      })}
      <AbsoluteFill style={{ background: "#000", opacity: dim }} />
      {pairs.map(({ intro, had }, k) =>
        t >= intro.start - 0.3 && t < had.sceneEnd ? (
          <AbsoluteFill key={k} style={{ opacity: interpolate(t, [intro.start - 0.3, intro.start + 0.3, had.sceneEnd - 0.3, had.sceneEnd], [0, 1, 1, 0], cl) }}>
            <Reveal p={p} t={t} intro={intro} had={had} />
          </AbsoluteFill>
        ) : null,
      )}
      {/* title + progress */}
      <div style={{ position: "absolute", top: 230, left: 90, right: 150, direction: "rtl", opacity: titleIn }}>
        <div style={{ display: "flex", gap: 8 }}>
          {segs.map((s, i) => (
            <div key={i} style={{ flex: 1, height: 5, borderRadius: 3, background: t >= s.start ? (s.kind === "hadith" ? C.accent : C.text) : "rgba(242,235,221,0.15)" }} />
          ))}
        </div>
        <div style={{ fontFamily: F.ar, fontWeight: 700, fontSize: 52, color: C.text, textAlign: "center", marginTop: 40 }}>{p.title}</div>
        {p.credit && <div style={{ fontFamily: F.ar, fontWeight: 500, fontSize: 26, color: "rgba(242,235,221,0.55)", textAlign: "center", marginTop: 10 }}>{p.credit}</div>}
      </div>
      <HookTitle t={t} end={hookEnd} hook={p.hook} />
      {!inHadith && <Captions words={capWords} y={0.71} pad={[90, 150]} />}
      <div style={{ position: "absolute", top: 1480, width: "100%", textAlign: "center", opacity: ctaIn, fontFamily: F.ar, fontWeight: 500, fontSize: 28, color: "rgba(242,235,221,0.55)" }}>{p.handle}</div>
      <AbsoluteFill style={{ background: C.bgDeep, opacity: interpolate(t, [0, p.durationSec - 0.6, p.durationSec], [0, 0, 1], cl) }} />
      <Audio src={staticFile(p.audio)} />
    </AbsoluteFill>
  );
};
