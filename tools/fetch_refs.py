"""Re-download the reference reels the voice reels are built from (they are not in git).
Reads every content/voice_reels/*.json, and fetches its "video" if the file is missing.
The Instagram id is the last part of the file name, e.g. ref12_voice_Dfkp8oWqYUm.mp4.

Usage: python -I -X utf8 tools/fetch_refs.py
"""
import json, pathlib, subprocess

ROOT = pathlib.Path(__file__).resolve().parent.parent
for spec in sorted((ROOT / "content" / "voice_reels").glob("*.json")):
    v = ROOT / json.loads(spec.read_text("utf-8"))["video"]
    if v.exists():
        print(f"ok       {v.name}")
        continue
    rid = v.stem.split("_")[-1]
    print(f"download {v.name}")
    v.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["yt-dlp", "-q", "--no-warnings", "-o", str(v.with_suffix(".%(ext)s")),
                    f"https://www.instagram.com/reel/{rid}/"], check=False)
