"""Write the recording guide: one script per story, lines in the exact order the
reel needs them. The hadith is pulled from the verified bank (with harakat).

Usage: python -I -X utf8 tools/make_scripts.py
Output: content/stories/scripts/<id>.txt  +  content/stories/scripts/دليل_التسجيل.md
"""
import json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import story  # noqa: E402

OUT = ROOT / "content" / "stories" / "scripts"
OUT.mkdir(parents=True, exist_ok=True)
VOICE_DIR = ROOT / "raw footage" / "voice"
VOICE_DIR.mkdir(parents=True, exist_ok=True)


def lines_for(st):
    item = story.bank_item(st["item"])
    ls = [b["say"] for b in st["beats"]]
    ls += [st["intro"], item["text"], st["resolve"]["say"], st["cta"].replace("ﷺ", "صلى الله عليه وسلم")]
    return ls


stories = json.loads((ROOT / "content" / "stories" / "stories.json").read_text("utf-8"))["stories"]
guide = [
    "# دليل تسجيل القصص",
    "",
    "## قبل أن تبدأ",
    "- سجّل بتطبيق المسجّل في هاتفك، في غرفة هادئة (يُفضّل غرفة فيها ستائر أو سجاد).",
    "- أبعد الهاتف عن فمك قرابة شبر، ولا تنفخ في الميكروفون مباشرة.",
    "- اقرأ **ببطء وهدوء**، كأنك تحكي لصديق. اترك **ثانية كاملة** صمتًا بين كل سطر والذي بعده.",
    "- قبل الحديث خذ نفسًا، واقرأه أبطأ قليلًا من باقي القصة.",
    "- إن أخطأت في سطر: توقّف ثانيتين، ثم **أعد السطر من أوله** وأكمل. البرنامج يأخذ آخر محاولة تلقائيًا.",
    "",
    "## بعد التسجيل",
    f"- ملف واحد لكل قصة، باسم القصة بالضبط (مثل `s01_salawat.m4a`)، في مجلد: `raw footage/voice/`",
    "- أي صيغة تعمل: m4a أو mp3 أو wav أو ogg (رسائل واتساب الصوتية أيضًا).",
    "- البرنامج ينظّف الصوت، ويضبط الترجمة والحركة على صوتك تلقائيًا.",
    "",
]
for st in stories:
    ls = lines_for(st)
    (OUT / f"{st['id']}.txt").write_text("\n\n".join(ls) + "\n", "utf-8")
    guide += [f"---", "", f"## {st['title']}", f"اسم الملف: `{st['id']}`", ""]
    for i, l in enumerate(ls, 1):
        guide.append(f"{i}. {l}")
    guide.append("")
(OUT / "دليل_التسجيل.md").write_text("\n".join(guide), "utf-8")
print(f"{len(stories)} scripts -> {OUT}")
