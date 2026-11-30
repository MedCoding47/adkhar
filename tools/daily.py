"""Make today's reels: pick verified items, render, write captions.

Usage:  python -I -X utf8 tools/daily.py            # today's set
        python -I -X utf8 tools/daily.py --dry-run  # pick + captions only, no render
        python -I -X utf8 tools/daily.py --date 2026-12-01

Output: Exports/ready/<date>/<n>_<format>.mp4 + .txt (caption) + _today.md
State:  content/state.json (used ids per format; pools recycle when exhausted)
Rules:  text and source come only from content/bank (verified). Editorial notes
        from Hisn al-Muslim in (...) / [...] are removed; nothing is added.
"""
import argparse, datetime, json, pathlib, re, shutil, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))  # -I drops the script dir; needed for "import story"
BANK = ROOT / "content" / "bank"
CFG = json.loads((ROOT / "content" / "config.json").read_text("utf-8"))
STATE_P = ROOT / "content" / "state.json"
REMOTION = ROOT / "remotion"

DIAC = re.compile(r"[ً-ٰٟۖ-ۭـ]")


def bare(s):
    s = DIAC.sub("", s)
    return re.sub("[أإآٱ]", "ا", s).replace("ة", "ه").replace("ى", "ي")


def clean(t: str) -> str:
    t = t.replace("((", "").replace("))", "")
    t = re.sub(r"\[[^\]]*\]", " ", t)           # [notes]
    t = re.sub(r"\((?:[^()]*)\)", " ", t)        # (notes like "three times")
    t = t.replace("ـ", "")
    t = re.sub(r"\s+([،,.:؛!])", r"\1", t)
    t = re.sub(r"\s+", " ", t).strip(" .،")
    return t


NARRATIVE_START = ("كان", "ركب", "عن", "اتي", "جاء", "دخل", "خرج", "لما")
VIRTUE_MARKS = ("من قال", "من صلي علي", "كلمتان خفيفتان", "احب الي", "حطت خطاياه", "غفرت ذنوبه", "كنز من كنوز", "دخل الجنه", "صلي الله عليه بها عشرا")
# chapters outside "daily habits & adhkar" (funerals, war, hajj rites, ...)
CHAPTER_EXCLUDE = ("الميت", "الجناز", "لميت", "العدو", "السلطان", "المشعر", "الحج", "الإحرام", "الكافر", "الصائم", "خاف قوما", "الصبي", "المولود",
                   "التعزية", "يئس", "إتيان الزوجة", "لمن سببته", "عرض عليك ماله", "إفشاء السلام", "مدح المسلم")
# a dhikr/dua shown to repeat must open like one (otherwise it is narration or an instruction)
DHIKR_START = ("اللهم", "لا", "سبحانك", "سبحان", "اعوذ", "الحمد", "يا", "ربنا", "رب", "التحيات", "اعيذكما", "بسم", "بارك", "سمع", "استغفر", "حسبي", "رضيت", "اصبحنا", "امسينا", "الله")


def pools():
    adhkar = json.loads((BANK / "adhkar.json").read_text("utf-8"))
    verses = json.loads((BANK / "verses.json").read_text("utf-8"))
    P = {k: [] for k in ("virtue", "dua", "challenge", "complete", "verse")}
    for r in adhkar:
        text = clean(r["text"])
        b = bare(text)
        n = len(text.split())
        first = b.split()[0] if b.split() else ""
        item = dict(id=f"h{r['hisn_id']}", text=text, source=r["source"], n=n, context=r["chapter"])
        if n > 46 or n < 5 or any(x in r["chapter"] for x in CHAPTER_EXCLUDE):
            continue
        if any(m in b for m in VIRTUE_MARKS):
            P["virtue"].append(item)
            continue
        if first not in DHIKR_START or "صلي الله عليه وسلم" in b:
            continue  # narration or instruction, not a dhikr to repeat
        if b.startswith("اللهم") or " اللهم " in b or "ربنا" in b:
            P["dua"].append(item)
        if 5 <= n <= 22:
            P["challenge"].append(item)
        if 8 <= n <= 30:
            P["complete"].append(item)
    for v in verses:
        P["verse"].append(dict(id=v["id"], text=v["text"], source=v["ref"], n=len(v["text"].split())))
    import random
    for k in P:
        random.Random(42 + len(k)).shuffle(P[k])  # stable variety
    return P


def load_state():
    if STATE_P.exists():
        return json.loads(STATE_P.read_text("utf-8"))
    return {"day": 0, "used": {}, "history": []}


def pick(P, state, fmt, taken_ids):
    # an item is "used" once it appeared in ANY format, so the same text never comes back in another format
    used = {i for ids in state["used"].values() for i in ids}
    cands = [x for x in P[fmt] if x["id"] not in used and x["id"] not in taken_ids]
    if not cands:  # pool exhausted: recycle this format only
        state["used"][fmt] = []
        used = {i for ids in state["used"].values() for i in ids}
        cands = [x for x in P[fmt] if x["id"] not in used and x["id"] not in taken_ids] or [x for x in P[fmt] if x["id"] not in taken_ids]
    item = cands[0]
    state["used"].setdefault(fmt, []).append(item["id"])
    return item


HOOK = {
    "virtue": "عمل صغير، وأجره عظيم 👇",
    "dua": "دعاء من السنّة، احفظه وادعُ به اليوم 🤲",
    "verse": "آية تقرأها اليوم وتتأمل معناها",
    "challenge": "تحدّي اليوم: قُلها ولو مرة واحدة ✅",
    "complete": "أكمِل الذكر قبل أن يظهر في الفيديو 👀",
}
ASK = {
    "virtue": "احفظ المنشور لتقولها كل يوم.",
    "dua": "شاركه مع شخص تحبه.",
    "verse": "احفظ المنشور وارجع له.",
    "challenge": "اكتب «تمّ» في التعليقات بعد ما تقولها.",
    "complete": "اكتب تكملته في التعليقات.",
}


def caption(fmt, item):
    lbl = {"متفق عليه": "متفق عليه", "صحيح البخاري": "رواه البخاري", "صحيح مسلم": "رواه مسلم"}
    src = f"سورة {item['source']}" if fmt == "verse" else lbl.get(item["source"], item["source"])
    if item.get("context") and fmt != "verse":
        src += "\n(من «حصن المسلم»: " + item["context"] + ")"
    body = f"﴿{item['text']}﴾" if fmt == "verse" else item["text"]
    tags = (CFG["hashtags_base"] + CFG["hashtags_by_format"][fmt])[:5]
    return f"{HOOK[fmt]}\n\n{body}\n\n{src}\n\n{ASK[fmt]}\n\n{' '.join(tags)}\n"


def story_caption(st, item):
    lbl = {"متفق عليه": "متفق عليه", "صحيح البخاري": "رواه البخاري", "صحيح مسلم": "رواه مسلم"}
    tags = (CFG["hashtags_base"] + ["#قصة_قصيرة", "#سنة_نبوية"])[:5]
    return (f"{st['title']} 👇\n\n{item['text']}\n\n{lbl.get(item['source'], item['source'])}\n"
            f"(من «حصن المسلم»: {item['context']})\n\n{st['cta']}.\n\n{' '.join(tags)}\n")


def render_story(props_path, out_path):
    npx = shutil.which("npx.cmd") or shutil.which("npx")
    cmd = [npx, "remotion", "render", "Story", str(out_path), f"--props={props_path}", "--codec=h264", "--crf=16", "--audio-bitrate=256k", "--log=error"]
    subprocess.run(cmd, cwd=REMOTION, check=True)


def render(props_path, out_path):
    npx = shutil.which("npx.cmd") or shutil.which("npx")
    cmd = [npx, "remotion", "render", "Daily", str(out_path), f"--props={props_path}", "--codec=h264", "--crf=16", "--log=error"]
    subprocess.run(cmd, cwd=REMOTION, check=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--date", default=datetime.date.today().isoformat())
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()

    out_dir = ROOT / "Exports" / "ready" / a.date
    if (out_dir / "_today.md").exists():
        print(f"already made: {out_dir}")
        return
    out_dir.mkdir(parents=True, exist_ok=True)

    P = pools()
    state = load_state()
    rot = CFG["rotation"]
    d = state["day"]
    taken, made = set(), []
    # 1) voiced story reels first (next unused stories)
    stories = json.loads((ROOT / "content" / "stories" / "stories.json").read_text("utf-8"))["stories"]
    used_st = set(state["used"].get("story", []))
    todo = [s for s in stories if s["id"] not in used_st][: CFG["reels_per_day"]]
    for k, st in enumerate(todo, 1):
        import story as story_mod
        stem = f"{k}_story"
        props_p = story_mod.build(st["id"])
        props = json.loads(props_p.read_text("utf-8"))
        item = dict(id=st["item"], text=props["hadith"], source=props["source"], context=props["context"], n=len(props["hadith"].split()))
        (out_dir / f"{stem}.txt").write_text(story_caption(st, item), "utf-8")
        if not a.dry_run:
            render_story(props_p, out_dir / f"{stem}.mp4")
            state["used"].setdefault("story", []).append(st["id"])
        made.append((stem, "story", item))
        taken.add(st["item"])
        print(f"  {stem}: {st['id']} ({props['durationSec']}s)")
    # 2) if stories ran out, fill the rest with the text formats
    n_fill = CFG["reels_per_day"] - len(todo)
    fmts = [rot[(d * CFG["reels_per_day"] + k) % len(rot)] for k in range(n_fill)]
    for k, fmt in enumerate(fmts, len(todo) + 1):
        item = pick(P, state, fmt, taken)
        taken.add(item["id"])
        stem = f"{k}_{fmt}"
        props = dict(format=fmt, text=item["text"], source=item["source"], handle=CFG["handle"], context=item.get("context", ""))
        (out_dir / f"{stem}.props.json").write_text(json.dumps(props, ensure_ascii=False, indent=1), "utf-8")
        (out_dir / f"{stem}.txt").write_text(caption(fmt, item), "utf-8")
        if not a.dry_run:
            render(out_dir / f"{stem}.props.json", out_dir / f"{stem}.mp4")
        made.append((stem, fmt, item))
        print(f"  {stem}: {item['id']} ({item['n']} words, {item['source']})")

    times = CFG["post_times"]
    lines = [f"# منشورات {a.date}", "", "انشر كل فيديو في وقته، وانسخ الوصف من ملف .txt بنفس الاسم.", ""]
    left = len([s for s in stories if s["id"] not in set(state["used"].get("story", []))])
    if n_fill:
        lines += ["> ⚠️ انتهت القصص الصوتية؛ بعض ريلز اليوم بالصيغ النصية الصامتة. أضف قصصًا جديدة في content/stories/stories.json.", ""]
    elif left < CFG["reels_per_day"] * 2:
        lines += [f"> ⚠️ بقي {left} قصص فقط. أضف قصصًا جديدة قريبًا.", ""]
    for (stem, fmt, item), tm in zip(made, times):
        lines.append(f"- **{tm}** · `{stem}.mp4` · وصف: `{stem}.txt` · المصدر: {item['source']}")
    (out_dir / "_today.md").write_text("\n".join(lines) + "\n", "utf-8")

    if not a.dry_run:
        state["day"] = d + 1
        state["history"].append({"date": a.date, "items": [m[2]["id"] for m in made]})
        STATE_P.write_text(json.dumps(state, ensure_ascii=False, indent=1), "utf-8")
    print(f"done -> {out_dir}  pools: " + ", ".join(f"{k}={len(v)}" for k, v in P.items()))


if __name__ == "__main__":
    sys.exit(main())
