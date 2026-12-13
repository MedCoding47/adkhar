"""Sheikh-voice reel: a moment from a lecture/podcast + our "night" look (Gulf outfit, new places).

Usage: python -I -X utf8 tools/sheikh_reel.py content/sheikh_reels/s01_ayyam.json
Needs remotion/public/sheikh/<id>/raw.wav (the cut moment) and words.json (Whisper word timings).
Writes remotion/public/sheikh/<id>/audio.wav (trimmed, faded) and remotion/public/voice/<id>/props.json,
then render with: python -I -X utf8 tools/render_reel.py <id>
"""
import json, pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
S = json.loads(pathlib.Path(sys.argv[1]).read_text("utf-8"))
CFG = json.loads((ROOT / "content" / "config.json").read_text("utf-8"))
d = ROOT / "remotion" / "public" / "sheikh" / S["id"]
# "parts": list of [start, end] ranges of raw.wav joined in order (to cut a middle bit out); else "trim"
P = S.get("parts") or [S["trim"]]
offs, o = [], 0.0
for pa, pb in P:
    offs.append(o); o += pb - pa
dur = round(o, 2)
def m(t):
    """raw.wav time -> reel time (None if t falls in a cut-out gap)"""
    for (pa, pb), off in zip(P, offs):
        if pa - 0.06 <= t <= pb + 0.06:
            return off + min(max(t, pa), pb) - pa
    return None
def me(t, s):
    """end time: if it falls in a gap, end where the part holding the start ends"""
    r = m(t)
    if r is not None:
        return r
    for (pa, pb), off in zip(P, offs):
        if pa - 0.06 <= s <= pb + 0.06:
            return off + pb - pa
    return None
F = 0.06
chains = [f"[0:a]atrim={pa}:{pb},asetpts=PTS-STARTPTS,afade=t=in:d={0.12 if i == 0 else F},"
          f"afade=t=out:st={pb - pa - F}:d={F}[p{i}]" for i, (pa, pb) in enumerate(P)]
fc = ";".join(chains) + ";" + "".join(f"[p{i}]" for i in range(len(P))) + \
     f"concat=n={len(P)}:v=0:a=1,afade=t=out:st={max(0, dur - 0.5)}:d=0.5[out]"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(d / "raw.wav"), "-filter_complex", fc, "-map", "[out]",
                str(d / "audio.wav")], check=True)
words = json.loads((d / "words.json").read_text("utf-8"))
L = [l for l in S["lines"] if any(pa - 0.06 <= l["s"] < pb - 0.3 for pa, pb in P)]  # starts inside a kept part
segs = []
for i, l in enumerate(L):
    s, e = m(l["s"]), me(l["e"], l["s"])
    nxt = m(L[i + 1]["s"]) if i + 1 < len(L) else dur
    ws = [{"w": w["w"], "s": round(m(w["s"]), 2), "e": round(me(w["e"], w["s"]), 2)} for w in words
          if l["s"] - 0.05 <= w["s"] < l["e"] and m(w["s"]) is not None]
    segs.append({"kind": "dua" if "﴿" in l["text"] else "cap", "start": round(max(0, s), 2), "end": round(e, 2),
                 "sceneEnd": round(max(e, nxt - 0.05) if i + 1 < len(L) else dur, 2), "text": l["text"], "scene": l["scene"],
                 "pose": l["pose"], "words": ws, **{k: l[k] for k in ("hl", "en", "tr") if k in l}})
props = {"id": S["id"], "title": S["title"], "audio": f"sheikh/{S['id']}/audio.wav", "durationSec": dur, "source": "",
         "handle": CFG["handle"], "segments": segs, "style": "night", "outfit": "gulf", "speaker": S["speaker"]}
out = ROOT / "remotion" / "public" / "voice" / S["id"]
out.mkdir(parents=True, exist_ok=True)
(out / "props.json").write_text(json.dumps(props, ensure_ascii=False, indent=1), "utf-8")
print(f"{S['id']}: {dur}s, {len(segs)} lines -> {out / 'props.json'}")
