"""Build the verified adhkar bank.

Every dhikr from Hisn al-Muslim is kept ONLY if its wording is found in the
text of Sahih al-Bukhari or Sahih Muslim (hadith-json dataset). Items that are
Quran verses are routed to a separate list (verified later against the Quran
text). Anything unmatched is dropped and listed in rejected.json for review.

Source shown on screen: the book name only ("صحيح البخاري" / "صحيح مسلم" /
"متفق عليه"). Hadith numbers are deliberately NOT shown: the dataset's numbering
does not follow the standard (Fath al-Bari / Fuad Abd al-Baqi) numbering.

Usage: python -I -X utf8 tools/build_bank.py
"""
import collections, difflib, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "content" / "sources"
OUT = ROOT / "content" / "bank"
OUT.mkdir(parents=True, exist_ok=True)

DIAC = re.compile(r"[ً-ٰٟۖ-ۭـ]")
NONAR = re.compile(r"[^ء-ي\s]")


def norm(s: str) -> list[str]:
    s = DIAC.sub("", s)
    s = re.sub("[أإآٱ]", "ا", s).replace("ة", "ه").replace("ى", "ي").replace("ؤ", "و").replace("ئ", "ي")
    s = NONAR.sub(" ", s)
    return [w for w in s.split() if w]


def load_book(name):
    d = json.loads((SRC / "hadith" / f"{name}.json").read_text("utf-8"))
    return [norm(h["arabic"]) for h in d["hadiths"]]


books = {"صحيح البخاري": load_book("bukhari"), "صحيح مسلم": load_book("muslim")}
index = {b: collections.defaultdict(set) for b in books}
df = collections.Counter()
for b, hs in books.items():
    for i, ws in enumerate(hs):
        for w in set(ws):
            index[b][w].add(i)
            df[w] += 1


def coverage(dw, hw):
    sm = difflib.SequenceMatcher(None, dw, hw, autojunk=False)
    return sum(m.size for m in sm.get_matching_blocks() if m.size >= 2) / len(dw)


def best_match(dw):
    out = {}
    rare = sorted(set(dw), key=lambda w: df.get(w, 0))[:6]
    for b in books:
        cand = collections.Counter()
        for w in rare:
            for i in index[b].get(w, ()):
                cand[i] += 1
        best = 0.0
        for i, _ in cand.most_common(40):
            best = max(best, coverage(dw, books[b][i]))
        out[b] = best
    return out


def clean_display(t: str) -> str:
    t = re.sub(r"\s+", " ", t).strip()
    return t


chapters = json.loads((SRC / "hisnmuslim" / "_index.json").read_text("utf-8-sig"))
chapters = chapters[list(chapters)[0]]
seen, bank, quran, rejected = set(), [], [], []
for ch in chapters:
    f = SRC / "hisnmuslim" / f"{ch['ID']}.json"
    if not f.exists() or ch["ID"] in seen:
        continue
    seen.add(ch["ID"])
    data = json.loads(f.read_text("utf-8-sig"))
    for it in data[list(data)[0]]:
        raw = it["ARABIC_TEXT"]
        quoted = re.findall(r"\(\((.*?)\)\)", raw, re.S)
        has_q = "﴿" in raw
        text = " ".join(quoted) if quoted else raw
        text_noq = re.sub(r"﴿.*?﴾", " ", text, flags=re.S)
        dw = norm(text_noq)
        rec = dict(hisn_id=it["ID"], chapter=ch["TITLE"], repeat=it.get("REPEAT") or 1, text=clean_display(text))
        if has_q and len(dw) < 6:
            quran.append(rec)
            continue
        if len(dw) < 6:  # short phrases match incidental wording; a strict bank only trusts long matches
            rejected.append({**rec, "why": "too short to verify by text match (<6 words)"})
            continue
        cov = best_match(dw)
        ok = {b: c for b, c in cov.items() if c >= 0.9}
        rec["coverage"] = {b: round(c, 2) for b, c in cov.items()}
        if not ok:
            rejected.append({**rec, "why": "not found in Bukhari/Muslim"})
            continue
        rec["source"] = "متفق عليه" if len(ok) == 2 else next(iter(ok))
        rec["words"] = len(dw)
        bank.append(rec)

(OUT / "adhkar.json").write_text(json.dumps(bank, ensure_ascii=False, indent=1), "utf-8")
(OUT / "quran_items.json").write_text(json.dumps(quran, ensure_ascii=False, indent=1), "utf-8")
(OUT / "rejected.json").write_text(json.dumps(rejected, ensure_ascii=False, indent=1), "utf-8")
src = collections.Counter(r["source"] for r in bank)
print(f"verified={len(bank)} {dict(src)} | quran={len(quran)} | rejected={len(rejected)}")
