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
a, b = S["trim"]
dur = round(b - a, 2)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(a), "-to", str(b), "-i", str(d / "raw.wav"),
                "-af", f"afade=t=in:d=0.12,afade=t=out:st={max(0, dur - 0.5)}:d=0.5", str(d / "audio.wav")], check=True)
words = json.loads((d / "words.json").read_text("utf-8"))
L = S["lines"]
segs = []
for i, l in enumerate(L):
    s, e = l["s"] - a, l["e"] - a
    nxt = (L[i + 1]["s"] - a) if i + 1 < len(L) else dur
    ws = [{"w": w["w"], "s": round(w["s"] - a, 2), "e": round(w["e"] - a, 2)} for w in words if l["s"] - 0.05 <= w["s"] < l["e"]]
    segs.append({"kind": "dua" if "﴿" in l["text"] else "cap", "start": round(max(0, s), 2), "end": round(e, 2),
                 "sceneEnd": round(max(e, nxt - 0.05) if i + 1 < len(L) else dur, 2), "text": l["text"], "scene": l["scene"],
                 "pose": l["pose"], "words": ws, **{k: l[k] for k in ("hl", "en", "tr") if k in l}})
props = {"id": S["id"], "title": S["title"], "audio": f"sheikh/{S['id']}/audio.wav", "durationSec": dur, "source": "",
         "handle": CFG["handle"], "segments": segs, "style": "night", "outfit": "gulf", "speaker": S["speaker"]}
out = ROOT / "remotion" / "public" / "voice" / S["id"]
out.mkdir(parents=True, exist_ok=True)
(out / "props.json").write_text(json.dumps(props, ensure_ascii=False, indent=1), "utf-8")
print(f"{S['id']}: {dur}s, {len(segs)} lines -> {out / 'props.json'}")
