"""Build a reel's audio + Remotion data from a cut spec.

Usage: python -I tools/make_cut.py "raw footage/podcast01/cut.json"

Reads the whisper JSON (word timestamps), keeps the listed segments, tightens
pauses longer than gap_split, concatenates the audio with ffmpeg, remaps every
word onto the new timeline and writes <out_dir>/audio.wav + reel.json.
"""
import json, pathlib, subprocess, sys

spec_path = pathlib.Path(sys.argv[1]).resolve()
base = spec_path.parent
spec = json.loads(spec_path.read_text("utf8"))
segs = json.loads((base / spec["whisper"]).read_text("utf8"))["segments"]
out_dir = (base / spec["out_dir"]).resolve()
out_dir.mkdir(parents=True, exist_ok=True)
PRE, POST, GAP = spec["pre_pad"], spec["post_pad"], spec["gap_split"]

# 1. collect lines in order with their scene
items = []
for si, sc in enumerate(spec["scenes"]):
    for ln, text in sc["lines"].items():
        seg = segs[int(ln) - 1]
        ws = seg["words"]
        items.append(dict(scene=si, s=ws[0]["start"], e=ws[-1]["end"], words=ws, text=text))
items.sort(key=lambda x: x["s"])

# 2. group into audio pieces (contiguous lines with small gaps)
pieces = []
for it in items:
    if pieces and it["s"] - pieces[-1]["e"] <= GAP and it["scene"] == pieces[-1]["scene"]:
        pieces[-1]["e"] = it["e"]
        pieces[-1]["items"].append(it)
    else:
        pieces.append(dict(s=it["s"], e=it["e"], items=[it], scene=it["scene"]))

# 3. timeline + words
words, t = [], 0.0
scene_bounds = {}
last_scene = None
for p in pieces:
    a, b = max(0, p["s"] - PRE), p["e"] + POST
    p["a"], p["b"], p["t0"] = a, b, t
    shift = t - a
    for it in p["items"]:
        toks = [x for x in it["text"].split(" ") if x]
        ws = it["words"]
        if toks and len(toks) == len(ws):
            spans = [(w["start"], w["end"]) for w in ws]
        elif toks:  # distribute by character length over the line span
            total = sum(len(x) for x in toks)
            span, acc, spans = it["e"] - it["s"], 0, []
            for x in toks:
                s0 = it["s"] + span * acc / total
                acc += len(x)
                spans.append((s0, it["s"] + span * acc / total))
        else:
            spans = []
        for tok, (s0, e0) in zip(toks, spans):
            extra = {}
            if tok.startswith("*"):
                extra["key"] = True
            if it["scene"] != last_scene:
                extra["brk"] = True  # captions never run across scenes
                last_scene = it["scene"]
            words.append(dict(w=tok.lstrip("*"), s=round(s0 + shift, 3), e=round(e0 + shift, 3), **extra))
    lo, hi = scene_bounds.get(p["scene"], (t, t))
    scene_bounds[p["scene"]] = (min(lo, t), t + (b - a))
    t += b - a

# 4. audio: trim pieces (25ms fades), concat, voice polish chain, two-pass loudness normalise
src = base / spec["source_audio"]
shift = spec.get("audio_shift_sec", 0.0)  # source_audio time = whisper time + shift
chain = spec.get("audio_chain", "")
ln = spec.get("loudnorm", "I=-14:TP=-1.0:LRA=9")
filt, labels = [], []
for i, p in enumerate(pieces):
    d = p["b"] - p["a"]
    a0, b0 = max(0, p["a"] + shift), p["b"] + shift
    filt.append(f"[0:a]atrim={a0:.3f}:{b0:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.025,afade=t=out:st={d - 0.025:.3f}:d=0.025[p{i}]")
    labels.append(f"[p{i}]")
base_graph = ";".join(filt) + ";" + "".join(labels) + f"concat=n={len(pieces)}:v=0:a=1" + (f",{chain}" if chain else "")
# pass 1: measure
m = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(src), "-filter_complex", base_graph + f",loudnorm={ln}:print_format=json[out]",
                    "-map", "[out]", "-f", "null", "-"], capture_output=True, text=True, encoding="utf8", errors="ignore").stderr
meas = json.loads(m[m.rindex("{"):m.rindex("}") + 1])
lin = (f"loudnorm={ln}:measured_I={meas['input_i']}:measured_TP={meas['input_tp']}:measured_LRA={meas['input_lra']}"
       f":measured_thresh={meas['input_thresh']}:offset={meas['target_offset']}:linear=true")
# pass 2: apply
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-filter_complex", base_graph + f",{lin},aresample=48000[out]",
                "-map", "[out]", "-c:a", "pcm_s24le", "-ac", "2", str(out_dir / "audio.wav")], check=True)

# 5. scenes: each runs until the next starts; last ends with audio + 1.2s tail
dur = round(t + 1.2, 3)
scenes = []
order = sorted(scene_bounds)
for k, si in enumerate(order):
    sc = spec["scenes"][si]
    start = 0.0 if k == 0 else scene_bounds[si][0]
    end = scene_bounds[order[k + 1]][0] if k + 1 < len(order) else dur
    scenes.append(dict(id=sc["id"], start=round(start, 3), end=round(end, 3), headline=sc["headline"], accent=sc.get("accent"), chapter=sc["chapter"]))

ids = [s["id"] for s in scenes]
# darkTurn: {"from_scene": id, "from": fraction of that scene, "to_scene": id, "to": seconds into it}
dt = spec.get("dark_turn", {"from_scene": "home", "from": 0.55, "to_scene": "reveal", "to": 1.4})
dark = None
if dt:
    a_sc, b_sc = scenes[ids.index(dt["from_scene"])], scenes[ids.index(dt["to_scene"])]
    dark = [round(a_sc["start"] + (a_sc["end"] - a_sc["start"]) * dt["from"], 3), round(b_sc["start"] + dt["to"], 3)]

audio_rel = out_dir.name + "/audio.wav"
data = dict(audio=audio_rel, durationSec=dur, source=spec["source_label"], chapters=spec["chapters"],
            darkTurn=dark, scenes=scenes, words=words)
(out_dir / "reel.json").write_text(json.dumps(data, ensure_ascii=False, indent=1), "utf8")
print(f"pieces={len(pieces)} duration={dur}s words={len(words)} darkTurn={dark}" + (f" (at {dark[0] / dur:.0%})" if dark else ""))
for s in scenes:
    print(f"  {s['id']:8s} {s['start']:6.2f} -> {s['end']:6.2f}  ({s['end'] - s['start']:.1f}s)")
