"""Audio for the "Salawat" count-along reel: our music bed + a soft bell on every count.
Timing must match the Salawat composition props (intro, per, count, hold, outro).

Usage: python -I -X utf8 tools/salawat_audio.py [id] [bed] [count per intro hold outro]
       -> remotion/public/salawat/<id>/audio.wav   (default id v06_salawat, bed bed_3.wav)
"""
import pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
rid = sys.argv[1] if len(sys.argv) > 1 else "v06_salawat"
bed = ROOT / "assets" / "music" / (sys.argv[2] if len(sys.argv) > 2 else "bed_3.wav")
count, per, intro, hold, outro = (int(sys.argv[3]), *map(float, sys.argv[4:8])) if len(sys.argv) > 7 else (100, 1.2, 4.5, 3, 4.5)
dur = round(intro + (count - 1) * per + hold + outro, 3)
out = ROOT / "remotion" / "public" / "salawat" / rid
out.mkdir(parents=True, exist_ok=True)
bell = "aevalsrc='(0.22*sin(2*PI*988*t)+0.10*sin(2*PI*1976*t)+0.06*sin(2*PI*1482*t))*exp(-7*t)':s=48000:d=" + str(per)
fc = (f"[0:a]aloop=loop={count - 1}:size={int(per * 48000)},adelay={int(intro * 1000)}|{int(intro * 1000)},apad=whole_dur={dur},"
      f"aformat=sample_rates=48000:channel_layouts=stereo[k];"
      f"[1:a]aloop=loop=-1:size=2e9,atrim=0:{dur},volume=0.55,afade=t=in:d=2,afade=t=out:st={dur - 3}:d=3,"
      f"aformat=sample_rates=48000:channel_layouts=stereo[m];"
      f"[m][k]amix=inputs=2:normalize=0,atrim=0:{dur},loudnorm=I=-16:TP=-1.5:LRA=9[a]")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", bell, "-i", str(bed), "-filter_complex", fc,
                "-map", "[a]", "-ar", "48000", str(out / "audio.wav")], check=True)
import json
(out / "params.json").write_text(json.dumps({"count": count, "per": per, "intro": intro, "hold": hold, "outro": outro}), "utf-8")
print(f"{rid}: {dur}s -> {out / 'audio.wav'}")
