"""Render a finished reel with its cover title as the opening (the hook = the cover's words).

Usage: python -I -X utf8 tools/render_reel.py v05_qunut [out.mp4] [--frames=0-90 ...remotion flags]
  - voice reels: props from remotion/public/voice/<stem>/props.json (made by voice_reel.py)
  - salawat count-along: any stem with "salawat" (audio from tools/salawat_audio.py)
  - story reels (v01_taj): props from remotion/public/stories/<stem>/props.json
  - the opening title comes from content/covers.json[<stem>] (same entry as the cover image)
Default output: Exports/stories/<stem>.mp4 (h264, crf 16, audio 256k).
"""
import json, pathlib, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
stem = sys.argv[1]
flags = " ".join(a for a in sys.argv[2:] if a.startswith("--"))
rest = [a for a in sys.argv[2:] if not a.startswith("--")]
out = pathlib.Path(rest[0]).resolve() if rest else ROOT / "Exports" / "stories" / f"{stem}.mp4"
CFG = json.loads((ROOT / "content" / "config.json").read_text("utf-8"))
covers = json.loads((ROOT / "content" / "covers.json").read_text("utf-8"))

voice = ROOT / "remotion" / "public" / "voice" / stem / "props.json"
story = ROOT / "remotion" / "public" / "stories" / stem / "props.json"
if voice.exists():
    comp, props = "Dua", json.loads(voice.read_text("utf-8"))
elif story.exists():
    comp, props = "Story", json.loads(story.read_text("utf-8"))
elif "salawat" in stem:
    comp = "Salawat"
    prm = ROOT / "remotion" / "public" / "salawat" / stem / "params.json"
    timing = json.loads(prm.read_text("utf-8")) if prm.exists() else {"count": 100, "per": 1.2, "intro": 4.5, "hold": 3, "outro": 4.5}
    props = dict(timing, audio=f"salawat/{stem}/audio.wav", handle=CFG["handle"])
else:
    sys.exit(f"no props for {stem}: run voice_reel.py first")

c = covers.get(stem)
if c and props.get("style") == "story":
    pass  # story look: the first speech card is the opening text, no big title
elif c:
    props["hook"] = {k: c[k] for k in ("title", "hl", "size") if k in c}  # no pill in the video: less text in the first 3 s
    props["hook"].update({k: c[f"hook{k.title()}"] for k in ("top", "scale") if f"hook{k.title()}" in c})  # per-reel opening position
else:
    print(f"warning: {stem} has no entry in content/covers.json, so no cover title at the start")

pf = pathlib.Path(tempfile.gettempdir()) / f"render_{stem}.json"
pf.write_text(json.dumps(props, ensure_ascii=False), "utf-8")
out.parent.mkdir(parents=True, exist_ok=True)
subprocess.run(f'npx remotion render {comp} "{out}" --props="{pf}" --codec=h264 --crf=16 --audio-bitrate=256k {flags}',
               cwd=ROOT / "remotion", shell=True, check=True)
print(f"{stem} -> {out}")
