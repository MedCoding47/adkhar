"""Render reel covers (1080x1920 JPG) from content/covers.json with the Remotion "Cover" still.

Usage: python -I -X utf8 tools/make_covers.py            # all covers
       python -I -X utf8 tools/make_covers.py v05_qunut  # one
Output: covers/<stem>.jpg. autopost uses it as the reel's cover (cover_url) once the file
is pushed to GitHub, because Instagram fetches the cover from a public URL.
"""
import json, pathlib, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
CFG = json.loads((ROOT / "content" / "config.json").read_text("utf-8"))
covers = json.loads((ROOT / "content" / "covers.json").read_text("utf-8"))
want = sys.argv[1:] or [k for k in covers if not k.startswith("_")]
(ROOT / "covers").mkdir(exist_ok=True)
for stem in want:
    props = dict(covers[stem], handle=CFG["handle"])
    pf = pathlib.Path(tempfile.gettempdir()) / f"cover_{stem}.json"
    pf.write_text(json.dumps(props, ensure_ascii=False), "utf-8")
    out = ROOT / "covers" / f"{stem}.jpg"
    subprocess.run(f'npx remotion still Cover "{out}" --props="{pf}" --image-format=jpeg --jpeg-quality=92',
                   cwd=ROOT / "remotion", shell=True, check=True)
    print(f"cover {stem} -> {out}")
