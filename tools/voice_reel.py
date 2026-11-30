"""Build a "voice reel": audio taken from an existing reel (used with permission),
our own animation on top. The spoken dua/hadith is shown from a VERIFIED text,
timed to the speaker's words with Whisper.

Usage: python -I -X utf8 tools/voice_reel.py content/voice_reels/<id>.json
Spec:  {"id", "title", "video", "transcript", "cut": [t0, t1] or "cuts": [[a, b], ...], "source", "music": "bed_2.wav",
        "lines": [{"t": [t0, t1], "text": "<verified text>", "scene": "dawn", "pose": "dua"} ...],
        "captions": [{"t": [t0, t1], "text": "<spoken, non-dua words>", "scene": "..."}]}
Writes remotion/public/voice/<id>/audio.wav + props.json (composition "Dua").
"""
import json, pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
spec_p = pathlib.Path(sys.argv[1])
S = json.loads(spec_p.read_text("utf-8"))
out = ROOT / "remotion" / "public" / "voice" / S["id"]
out.mkdir(parents=True, exist_ok=True)
# one cut, or several pieces joined (drops a speaker's additions between verified parts)
CUTS = S.get("cuts") or [S["cut"]]
OFF, acc = [], 0.0
for a, b in CUTS:
    OFF.append(acc)
    acc += b - a
speech = acc
t0 = 0.0


def remap(t):
    """original video time -> time in the joined audio"""
    for (a, b), o in zip(CUTS, OFF):
        if t < b or (a, b) == tuple(CUTS[-1]):
            return o + max(0.0, min(t, b) - a)
    return speech


tail = S.get("tail", 0)  # extra seconds after the voice, for the end card (music only)
dur = speech + tail

# audio: cut, clean, soft music bed ducked under the voice, loudness -15 LUFS
video = ROOT / S["video"]
bed = ROOT / "assets" / "music" / S.get("music", "bed_2.wav")
n = len(CUTS)
pieces = "".join(f"[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS,afade=t=in:d=0.04,afade=t=out:st={b - a - 0.08:.3f}:d=0.08[p{i}];"
                 for i, (a, b) in enumerate(CUTS))
fc = (pieces + "".join(f"[p{i}]" for i in range(n)) + f"concat=n={n}:v=0:a=1,"
      f"highpass=f=70,afade=t=out:st={speech - 1.2}:d=1.2,apad=whole_dur={dur},"
      f"aformat=sample_rates=48000:channel_layouts=stereo,asplit=2[v][sc];"
      f"[1:a]aloop=loop=-1:size=2e9,atrim=0:{dur},volume=0.08,afade=t=in:d=1.5,afade=t=out:st={dur - 2}:d=2,"
      f"aformat=sample_rates=48000:channel_layouts=stereo[m];"
      f"[m][sc]sidechaincompress=threshold=0.03:ratio=6:attack=30:release=400[md];"
      f"[v][md]amix=inputs=2:normalize=0,loudnorm=I=-15:TP=-1.5:LRA=9[a]")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(video), "-i", str(bed), "-filter_complex", fc,
                "-map", "[a]", "-ar", "48000", str(out / "audio.wav")], check=True)

# word timings from the transcript, shifted to the cut
tr = json.loads((ROOT / S["transcript"]).read_text("utf-8"))
words = [dict(s=round(remap(w["start"]), 3), e=round(remap(w["end"]), 3), w=w["word"].strip())
         for seg in tr["segments"] for w in seg.get("words", [])
         if any(a <= w["start"] < b for a, b in CUTS)]


def within(a, b):
    return [w for w in words if a - 0.15 <= w["s"] < b]


def seg(kind, d):
    a, b = remap(d["t"][0]), remap(d["t"][1])
    r = dict(kind=kind, start=round(a, 3), end=round(b, 3), text=d["text"], scene=d["scene"],
             pose=d.get("pose", "stand"), words=within(a, b))
    for k in ("prop", "propAt", "tr", "hl"):  # optional animation touches
        if k in d:
            r[k] = d[k]
    return r


segs = [seg("cap", c) for c in S.get("captions", [])] + [seg("dua", l) for l in S["lines"]]
segs.sort(key=lambda s: s["start"])
for i, s in enumerate(segs):  # each scene holds until the next one starts
    s["sceneEnd"] = segs[i + 1]["start"] if i + 1 < len(segs) else round(dur, 3)

props = dict(id=S["id"], title=S["title"], audio=f"voice/{S['id']}/audio.wav", durationSec=round(dur, 3),
             source=S["source"], handle=json.loads((ROOT / "content" / "config.json").read_text("utf-8"))["handle"],
             segments=segs, speechEnd=round(speech, 3), cta=bool(tail))
(out / "props.json").write_text(json.dumps(props, ensure_ascii=False, indent=1), "utf-8")
print(f"{S['id']}: {dur:.1f}s, {len(segs)} segments -> {out / 'props.json'}")
