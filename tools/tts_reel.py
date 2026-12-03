"""Build a "voice reel" with our own AI narrator (Gemini TTS, voice Iapetus, chosen by the user on 02/12)
+ our scenes + on-screen text + our own soft music. Same spec as tools/text_reel.py
(content/text_reels/<id>.json) plus "voice": true; optional per line "say" (what is spoken, with
tashkeel) when it differs from the on-screen "text".

  python -I -X utf8 tools/tts_reel.py content/text_reels/<id>.json
  python -I -X utf8 tools/render_reel.py <id>

Rules: the Quran is never voiced by AI. Each line is checked by Whisper against the script; a hadith/dua
line ("kind": "dua") must reach 0.93 letter similarity or the reel is not built. Total <= 45 s.
Writes remotion/public/voice/<id>/audio.wav + props.json (composition "Dua", loop on).
"""
import base64, difflib, hashlib, json, pathlib, re, subprocess, sys, time, urllib.error, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
S = json.loads(pathlib.Path(sys.argv[1]).read_text("utf-8"))
CFG = json.loads((ROOT / "content" / "config.json").read_text("utf-8"))
ENV = dict(l.split("=", 1) for l in (ROOT / ".env").read_text("utf-8").splitlines() if "=" in l and not l.lstrip().startswith("#"))
KEY = ENV.get("GEMINI_API_KEY", "").strip()
MODEL, VOICE = S.get("tts_model", "gemini-3.8-flash-tts"), S.get("tts_voice", "Iapetus")
SR = 48000
out = ROOT / "remotion" / "public" / "voice" / S["id"]
out.mkdir(parents=True, exist_ok=True)
CACHE = ROOT / "Exports" / "voice_tests" / "cache"
CACHE.mkdir(parents=True, exist_ok=True)
PASS = {"dua": 0.93, "cap": 0.8}
LEAD, GAP, TAIL = 0.45, 0.35, 1.0


def letters(t):
    t = re.sub("[ً-ْٰـ]", "", t)  # no harakat / tatweel
    t = t.replace("صلى الله عليه وسلم", "").replace("ﷺ", "")
    t = re.sub("[أإآ]", "ا", t).replace("ة", "ه").replace("ى", "ي")
    return re.sub(r"[^ء-ي]", "", t)


# free tier: 10 voices per day per model, so when the first model's day is used up, the same voice
# (Iapetus) is taken from the next model
MODELS = [MODEL] + [m for m in ("gemini-3.1-flash-tts-preview", "gemini-2.5-flash-preview-tts") if m != MODEL]
day_used = set()


def tts(text, take):
    for m in MODELS:  # already made with any model: reuse it
        wav = CACHE / f"{hashlib.md5(f'{m}|{VOICE}|{take}|{text}'.encode()).hexdigest()[:12]}.wav"
        if wav.exists():
            return wav
    body = json.dumps({"contents": [{"parts": [{"text": text}]}], "generationConfig": {
        "responseModalities": ["AUDIO"], "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": VOICE}}}}}).encode()
    r = None
    for m in [x for x in MODELS if x not in day_used]:
        req = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent", data=body,
                                     headers={"x-goog-api-key": KEY, "Content-Type": "application/json"})
        for wait in (0, 30, 45, 60, 75, 90):  # a few requests per minute
            time.sleep(wait)
            try:
                r = json.load(urllib.request.urlopen(req, timeout=180))
                break
            except urllib.error.HTTPError as e:
                if e.code != 429:
                    raise
                if "PerDay" in e.read().decode("utf-8", "replace"):
                    print(f"    {m}: today's free voices are used up, trying the next model", flush=True)
                    day_used.add(m)
                    break
                print(f"    rate limit, waiting {wait + 30}s", flush=True)
        if r:
            wav = CACHE / f"{hashlib.md5(f'{m}|{VOICE}|{take}|{text}'.encode()).hexdigest()[:12]}.wav"
            break
    if r is None:
        sys.exit("Gemini TTS quota: try again later")
    if True:
        pcm = base64.b64decode(r["candidates"][0]["content"]["parts"][0]["inlineData"]["data"])
        # trim silence at both ends, 48 kHz
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", "24000", "-ac", "1", "-i", "-",
                        "-af", "highpass=f=70,silenceremove=start_periods=1:start_threshold=-38dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-38dB:start_silence=0.03,areverse,afade=t=in:d=0.03,areverse,afade=t=in:d=0.12,areverse",
                        "-ar", str(SR), str(wav)], input=pcm, check=True)
    return wav


_model = None


def heard(wav):
    global _model
    if _model is None:
        import whisper
        _model = whisper.load_model("small")
    r = _model.transcribe(str(wav), language="ar", word_timestamps=True, fp16=False)
    return [dict(w=w["word"].strip(), s=w["start"], e=w["end"]) for sg in r["segments"] for w in sg.get("words", [])]


CLEAN = ("highpass=f=70,silenceremove=start_periods=1:start_threshold=-38dB:start_silence=0.03,areverse,"
         "silenceremove=start_periods=1:start_threshold=-38dB:start_silence=0.03,areverse,afade=t=in:d=0.03,areverse,afade=t=in:d=0.12,areverse")


def clean(wav):
    """Edges of each sentence: drop breaths/noise and fade 30 ms in / 120 ms out, so no clip clicks (user, 02/12)."""
    c = wav.with_suffix(".clean.wav")
    if not c.exists():
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-af", CLEAN, str(c)], check=True)
    return c


def length(wav):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(wav)], capture_output=True, text=True)
    return float(r.stdout.strip())


clips, report = [], []
for i, l in enumerate(S["lines"]):
    say = l.get("say", l["text"])
    best = None
    for take in range(4):
        wav = tts(say, take)  # plain text = the voice the user picked (sample 3, 02/12)
        ws = heard(wav)
        sc = difflib.SequenceMatcher(None, letters(say), letters(" ".join(w["w"] for w in ws))).ratio()
        if best is None or sc > best[0]:
            best = (sc, wav, ws)
        if sc >= PASS.get(l.get("kind", "cap"), 0.8):
            break
    sc, wav, ws = best
    report.append(dict(line=i, kind=l.get("kind", "cap"), score=round(sc, 3), heard=" ".join(w["w"] for w in ws)))
    print(f"  line {i}: {sc:.2f}  {' '.join(w['w'] for w in ws)}", flush=True)
    if l.get("kind") == "dua" and sc < PASS["dua"]:
        (out / "quality.json").write_text(json.dumps(report, ensure_ascii=False, indent=1), "utf-8")
        sys.exit(f"line {i} (hadith) pronounced below {PASS['dua']}: not built")
    wav = clean(wav)
    clips.append((wav, ws, length(wav)))

# timeline: LEAD, clip, GAP, clip, ... ; the scene of a line lasts until the next line starts
segs, t = [], LEAD
for i, (l, (wav, ws, d)) in enumerate(zip(S["lines"], clips)):
    toks = l["text"].split()
    if ws:  # spread the on-screen words over the spoken words' times
        words = [dict(s=round(t + ws[min(len(ws) - 1, k * len(ws) // len(toks))]["s"], 3), e=0, w=w) for k, w in enumerate(toks)]
    else:
        words = [dict(s=round(t + k * d / len(toks), 3), e=0, w=w) for k, w in enumerate(toks)]
    hold = l.get("hold", 0.5 if l.get("kind") == "dua" else 0.2)
    seg = dict(kind=l.get("kind", "cap"), start=round(t, 3), end=round(t + d, 3), text=l["text"],
               scene=l.get("scene", "light"), pose=l.get("pose", "stand"), words=words, sceneEnd=round(t + d + hold + GAP, 3))
    if i == 0 and seg["kind"] == "cap":
        l = {k: v for k, v in l.items() if k != "en"}  # less text in the first 3 s
    for k in ("prop", "propAt", "tr", "hl", "en", "chap", "tag"):
        if k in l:
            seg[k] = l[k]
    segs.append(seg)
    t += d + hold + GAP
speech = t - GAP
dur = round(speech + TAIL, 3)
segs[-1]["sceneEnd"] = dur
if dur > 45:
    sys.exit(f"{S['id']}: {dur:.1f}s is over 45 s. Shorten the script.")

# audio: voice + our soft music low underneath + a soft hit at frame 0
bed = ROOT / "assets" / "music" / S.get("music", "bed_2.wav")
hit = "anullsrc=r=48000:cl=stereo:d=0.1"  # no hit: the user heard it at every loop restart (02/12)
inputs = ["-i", str(bed), "-f", "lavfi", "-i", hit] + sum([["-i", str(c[0])] for c in clips], [])
fc = (f"[0:a]aloop=loop=-1:size=2e9,atrim=0:{dur},volume={S.get('music_vol', 0.22)},afade=t=in:d=0.05,afade=t=out:st={dur - 0.8}:d=0.8,"
      f"aformat=sample_rates={SR}:channel_layouts=stereo[m];[1:a]aformat=sample_rates={SR}:channel_layouts=stereo[h];")
for k, sg in enumerate(segs):
    ms = int(sg["start"] * 1000)
    fc += f"[{k + 2}:a]adelay={ms}|{ms},aformat=sample_rates={SR}:channel_layouts=stereo[v{k}];"
fc += "".join(f"[v{k}]" for k in range(len(segs))) + f"amix=inputs={len(segs)}:normalize=0[vo];"
fc += f"[m][h][vo]amix=inputs=3:normalize=0,atrim=0:{dur},loudnorm=I=-15:TP=-1.5:LRA=9[a]"
subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", fc, "-map", "[a]", "-ar", str(SR), str(out / "audio.wav")], check=True)

props = dict(id=S["id"], title=S["title"], audio=f"voice/{S['id']}/audio.wav", durationSec=dur, source=S["source"],
             handle=CFG["handle"], segments=segs, speechEnd=round(speech, 3), cta=False, loop=True,
             **{k: S[k] for k in ("style", "band") if k in S})
(out / "props.json").write_text(json.dumps(props, ensure_ascii=False, indent=1), "utf-8")
(out / "quality.json").write_text(json.dumps(report, ensure_ascii=False, indent=1), "utf-8")
print(f"{S['id']}: {dur:.1f}s, {len(segs)} lines, voice {VOICE} -> {out / 'props.json'}")
