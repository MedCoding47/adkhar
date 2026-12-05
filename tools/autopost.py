"""Autopilot for @light.in.dunya: posts reels from the "ready to go" folder at the
posting times, and makes a new reel itself when the folder is empty.

Run every 15 minutes by Windows Task Scheduler (tools/autopost.vbs):
  python -I -X utf8 tools/autopost.py tick        # what the scheduler runs
  python -I -X utf8 tools/autopost.py status      # queue, next slot, last posts
  python -I -X utf8 tools/autopost.py check       # token + account check, posts nothing
  python -I -X utf8 tools/autopost.py post FILE   # post one file now

Folder rules ("ready to go/"):
  - every .mp4 there gets posted, oldest first, one per time slot
  - caption: a .txt with the same name (v01.mp4 + v01.txt); if missing, one is written
  - after posting, the video and its caption move to "ready to go/posted/"
  - if Instagram refuses a file, it moves to "ready to go/failed/" with the reason
  - fixed time: add <name>.at containing e.g. "2026-11-29 23:00"; that video posts at
    exactly that time (not in a normal slot)

The token is read from .env and never printed.
"""
import tempfile
import datetime, json, os, re, pathlib, shutil, subprocess, sys, time, traceback
import urllib.error, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
READY = ROOT / "ready to go"
POSTED, FAILED = READY / "posted", READY / "failed"
STATE_P = ROOT / "content" / "autopost_state.json"
LOG_P = ROOT / "Exports" / "logs" / "autopost.log"
LOCK_P = ROOT / "content" / ".autopost.lock"
CFG = json.loads((ROOT / "content" / "config.json").read_text("utf-8"))
API = "https://graph.facebook.com/v23.0"

GRACE_MIN = 180      # a slot missed by more than this (computer off/asleep) is skipped
MIN_GAP_MIN = 150    # never post within this long of the last post (two reels 9 min apart: one got 2 views)
MAX_SEC = 45         # 30/11: Instagram's API uploader refused every reel over ~45-50 s (45 s ok, 52 s refused)
MAKE_AHEAD_MIN = 120  # start making a reel this long before a slot when the folder is empty


def log(msg):
    LOG_P.parent.mkdir(parents=True, exist_ok=True)
    line = f"{datetime.datetime.now():%Y-%m-%d %H:%M} {msg}"
    print(line, flush=True)
    with LOG_P.open("a", encoding="utf-8") as f:
        f.write(line + "\n")


def env():
    e = {}
    for l in (ROOT / ".env").read_text("utf-8").splitlines():
        if "=" in l and not l.lstrip().startswith("#"):
            k, v = l.split("=", 1)
            e[k.strip()] = v.strip()
    if not e.get("IG_ACCESS_TOKEN") or not e.get("IG_USER_ID"):
        raise SystemExit(".env needs IG_ACCESS_TOKEN and IG_USER_ID")
    return e["IG_ACCESS_TOKEN"], e["IG_USER_ID"]


def call(method, path, token, params=None, url=None, data=None, headers=None, timeout=60):
    params = dict(params or {})
    h = dict(headers or {})
    if url is None:
        url = f"{API}/{path}"
        params["access_token"] = token
    if method == "GET":
        url += "?" + urllib.parse.urlencode(params)
        body = None
    elif data is not None:
        body = data
    else:
        body = urllib.parse.urlencode(params).encode()
        h.setdefault("Content-Type", "application/x-www-form-urlencoded")
    req = urllib.request.Request(url, data=body, method=method, headers=h)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        raw = e.read() or b"{}"
        try:
            err = json.loads(raw).get("error", {})
        except ValueError:
            err = {"message": raw[:200].decode("utf-8", "replace")}
        if not err.get("message"):
            err["message"] = raw[:300].decode("utf-8", "replace")
        raise RuntimeError(f"HTTP {e.code} [{url.split('?')[0][-60:]}]: {err.get('message')} (code {err.get('code')}/{err.get('error_subcode')})") from None
    except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
        # slow or broken internet (not the file's fault): the caller retries / keeps it queued
        raise RuntimeError(f"NETWORK [{url.split('?')[0][-60:]}]: {getattr(e, 'reason', e)}") from None


# ---------------------------------------------------------------- state

def load_state():
    if STATE_P.exists():
        return json.loads(STATE_P.read_text("utf-8"))
    return {"slots_done": {}, "posts": [], "made_stories": [], "insights_day": ""}


def save_state(s):
    STATE_P.write_text(json.dumps(s, ensure_ascii=False, indent=1), "utf-8")


# ---------------------------------------------------------------- posting

def remux(video: pathlib.Path) -> pathlib.Path:
    """Lossless repack (-c copy: same video/audio bits). Instagram's uploader refuses
    some Remotion files as-is ("ProcessingFailedError") but accepts them repacked."""
    out = pathlib.Path(tempfile.gettempdir()) / f"ig_{video.stem}.mp4"
    # Instagram's Reels spec: "no edit lists, moov atom at the front". Remotion/ffmpeg files carry
    # edit lists (elst); -use_editlist 0 drops them (still -c copy: same video/audio bits).
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(video), "-map", "0", "-c", "copy",
                    "-use_editlist", "0", "-movflags", "+faststart", str(out)], check=True)
    return out


def cover_ms(video: pathlib.Path) -> int:
    """Cover frame in ms. Instagram's default is the first frame, which is black in our
    renders (fade-in), so the grid showed black squares. <stem>.thumb (ms) overrides."""
    side = video.with_suffix(".thumb")
    if side.exists():
        return int(float(side.read_text("utf-8").strip()))
    return 2500


def cover_url(video: pathlib.Path):
    """Designed cover (covers/<stem>.jpg, made by tools/make_covers.py). Instagram fetches it
    from a public URL, so it is used only once it is pushed to GitHub and the link answers."""
    if not (ROOT / "covers" / f"{video.stem}.jpg").exists() or not CFG.get("cover_base"):
        return None
    url = CFG["cover_base"] + urllib.parse.quote(f"{video.stem}.jpg")
    try:
        with urllib.request.urlopen(urllib.request.Request(url, method="HEAD"), timeout=20) as r:
            return url if r.status == 200 and r.headers.get("Content-Type", "").startswith("image/") else None
    except urllib.error.HTTPError:
        return None  # not pushed yet: fall back to a frame
    except Exception as e:
        # no internet: don't post without the designed cover, keep the reel queued and retry
        raise RuntimeError(f"NETWORK [cover check]: {e}") from None


def audio_name(video: pathlib.Path):
    """Our name on the reel's sound (shown under the username; reused audio links back to us)."""
    c = json.loads((ROOT / "content" / "covers.json").read_text("utf-8")).get(video.stem)
    return f"{' '.join(c['title'])} · {CFG.get('audio_brand', CFG['handle'])}" if c else None


def post_reel(video: pathlib.Path, caption: str):
    token, uid = env()
    thumb = cover_ms(video)
    cover = cover_url(video)
    sound = audio_name(video)
    log(f"  cover: {cover.rsplit('/', 1)[-1] + ' (designed)' if cover else f'frame at {thumb / 1000:g}s'}")
    video = remux(video)
    size = video.stat().st_size
    data = video.read_bytes()
    for attempt in range(1, 6):  # Instagram's uploader sometimes refuses at random: fresh container, retry
        params = {"media_type": "REELS", "upload_type": "resumable", "caption": caption, "share_to_feed": "true"}
        params.update({"cover_url": cover} if cover else {"thumb_offset": str(thumb)})
        if sound:
            params["audio_name"] = sound
        c = call("POST", f"{uid}/media", token, params)
        cid, uri = c["id"], c.get("uri") or f"https://rupload.facebook.com/ig-api-upload/v23.0/{c['id']}"
        log(f"  container {cid}, uploading {size / 1e6:.1f} MB (try {attempt})")
        try:
            up = call("POST", None, token, url=uri, data=data, timeout=600, headers={
                "Authorization": f"OAuth {token}", "offset": "0", "file_size": str(size),
                "Content-Type": "application/octet-stream",
            })
            if up.get("success", True):
                break
            err = f"upload refused: {up}"
        except RuntimeError as e:
            err = str(e)
            if "rupload" not in err and "NETWORK" not in err:
                raise
        log(f"  upload refused, retrying: {err[-80:]}")
        time.sleep(20 * attempt)
    else:
        raise RuntimeError(f"upload failed 5 times: {err}")
    for _ in range(60):  # up to ~10 min of processing
        st = call("GET", cid, token, {"fields": "status_code,status"})
        code = st.get("status_code")
        if code == "FINISHED":
            break
        if code in ("ERROR", "EXPIRED"):
            raise RuntimeError(f"Instagram could not process the video: {st.get('status')}")
        time.sleep(10)
    else:
        raise RuntimeError("Instagram still processing after 10 min")
    pub = call("POST", f"{uid}/media_publish", token, {"creation_id": cid})
    mid = pub["id"]
    link = call("GET", mid, token, {"fields": "permalink"}).get("permalink", "")
    return mid, link


def caption_for(video: pathlib.Path) -> str:
    side = video.with_suffix(".txt")
    if side.exists():
        return side.read_text("utf-8").strip()
    tags = " ".join(CFG["hashtags_base"][:3])
    return f"ذكر صغير يغيّر يومك 🌿\n\nاحفظ المنشور وشاركه مع من تحب.\n\n{tags}"


def duration(video: pathlib.Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(video)],
                       capture_output=True, text=True)
    return float(r.stdout.strip() or 0)


def post_file(video: pathlib.Path, state, slot=None):
    cap = caption_for(video)
    log(f"posting {video.name} (slot {slot or 'now'})")
    try:
        sec = duration(video)
        if sec > MAX_SEC:
            raise RuntimeError(f"too long: {sec:.1f}s. Instagram's API refuses reels over ~{MAX_SEC}s; cut it shorter")
        mid, link = post_reel(video, cap)
    except Exception as e:
        msg = str(e)
        log(f"  FAILED: {msg}")
        # token/permission problems are not the file's fault: keep it in the queue
        if any(k in msg for k in ("OAuth", "access token", "permission", "code 190", "code 10/", "code 200")):
            raise
        if "NETWORK" in msg:  # internet problem: keep it queued, the next tick tries again
            log("  internet problem: kept in the queue, will retry")
            return False
        FAILED.mkdir(parents=True, exist_ok=True)
        for p in (video, video.with_suffix(".txt"), video.with_suffix(".at"), video.with_suffix(".thumb")):
            if p.exists():
                shutil.move(str(p), FAILED / p.name)
        (FAILED / f"{video.stem}.error.txt").write_text(msg, "utf-8")
        return False
    POSTED.mkdir(parents=True, exist_ok=True)
    stamp = datetime.datetime.now().strftime("%Y-%m-%d_%H%M")
    for p in (video, video.with_suffix(".txt"), video.with_suffix(".at"), video.with_suffix(".thumb")):
        if p.exists():
            shutil.move(str(p), POSTED / f"{stamp}_{p.name}")
    state["posts"].append({"file": video.name, "media_id": mid, "link": link, "slot": slot,
                           "at": datetime.datetime.now().isoformat(timespec="minutes"),
                           "story": video.stem if video.stem.startswith(("s", "v")) else None})
    save_state(state)
    log(f"  published {link}")
    return True


# ---------------------------------------------------------------- queue + slots

def queue():
    READY.mkdir(parents=True, exist_ok=True)
    return sorted((p for p in READY.glob("*.mp4") if not p.with_suffix(".at").exists()), key=lambda p: p.stat().st_mtime)


def kind_of(p):
    """quran clips are named q01_..., everything else is a hadith/dua reel"""
    return "quran" if re.match(r"q\d", p.stem) else "hadith"


def slot_kind(key):
    return CFG.get("slot_kinds", {}).get(key)


def timed():
    """Videos with a fixed time: [(datetime, path)]"""
    out = []
    for at in READY.glob("*.at"):
        v = at.with_suffix(".mp4")
        if v.exists():
            out.append((datetime.datetime.strptime(at.read_text("utf-8").strip(), "%Y-%m-%d %H:%M"), v))
    return sorted(out)


def slots_today(now):
    out = []
    for t in CFG["post_times"]:
        h, m = map(int, t.split(":"))
        out.append(now.replace(hour=h, minute=m, second=0, microsecond=0))
    return out


def due_slot(now, state):
    done = state["slots_done"].get(now.date().isoformat(), [])
    for s in slots_today(now):
        key = s.strftime("%H:%M")
        if key in done:
            continue
        if s <= now <= s + datetime.timedelta(minutes=GRACE_MIN):
            return key
    return None


def next_slot(now, state):
    done = state["slots_done"].get(now.date().isoformat(), [])
    for s in slots_today(now):
        if s.strftime("%H:%M") not in done and now <= s + datetime.timedelta(minutes=GRACE_MIN):
            return s
    h, m = map(int, CFG["post_times"][0].split(":"))
    return (now + datetime.timedelta(days=1)).replace(hour=h, minute=m, second=0, microsecond=0)


def mark_slot(state, now, key):
    state["slots_done"].setdefault(now.date().isoformat(), []).append(key)
    # keep two weeks of slot history
    for d in sorted(state["slots_done"])[:-14]:
        del state["slots_done"][d]
    save_state(state)


# ---------------------------------------------------------------- insights + "make one like the best"

def refresh_insights(state):
    token, _ = env()
    for p in state["posts"]:
        if not p.get("media_id"):
            continue
        try:
            r = call("GET", f"{p['media_id']}/insights", token, {"metric": "views,reach,saved,shares"})
            p["stats"] = {m["name"]: m["values"][0]["value"] for m in r.get("data", [])}
        except Exception as e:
            p.setdefault("stats_error", str(e)[:120])
    state["insights_day"] = datetime.date.today().isoformat()
    save_state(state)


def pick_story(state):
    """Next story to make: unused ones first, ordered by how close their scenes are to
    the best-performing reel so far (by views). Returns story dicts."""
    stories = json.loads((ROOT / "content" / "stories" / "stories.json").read_text("utf-8"))["stories"]
    used = set(state["made_stories"]) | {p.get("story") for p in state["posts"]}
    fresh = [s for s in stories if s["id"] not in used]
    ranked = sorted((p for p in state["posts"] if p.get("stats", {}).get("views")), key=lambda p: -p["stats"]["views"])
    best = next((s for p in ranked for s in stories if s["id"] == p.get("story")), None)
    if best:
        look = {b["scene"] for b in best["beats"]}
        fresh.sort(key=lambda s: -len(look & {b["scene"] for b in s["beats"]}))
        log(f"  best reel so far: {best['id']} ({ranked[0]['stats']['views']} views); picking a similar story")
    return fresh


def make_reel(state):
    import daily, story
    for st in pick_story(state):
        log(f"making {st['id']} (folder was empty)")
        try:
            props_p = story.build(st["id"])
        except SystemExit as e:  # QualityError: voice failed the pronunciation check
            log(f"  skipped {st['id']}: {e}")
            state["made_stories"].append(st["id"])
            save_state(state)
            continue
        props = json.loads(props_p.read_text("utf-8"))
        item = dict(text=props["hadith"], source=props["source"], context=props["context"])
        out = READY / f"{st['id']}.mp4"
        daily.render_story(props_p, out)
        out.with_suffix(".txt").write_text(daily.story_caption(st, item), "utf-8")
        state["made_stories"].append(st["id"])
        save_state(state)
        log(f"  ready: {out.name} ({props['durationSec']}s)")
        return out
    log("  WARNING: no unused stories left. Add stories to content/stories/stories.json or drop videos in 'ready to go'.")
    return None


# ---------------------------------------------------------------- commands

def tick():
    if LOCK_P.exists() and time.time() - LOCK_P.stat().st_mtime < 3 * 3600:
        return  # another tick is still uploading or rendering
    LOCK_P.write_text(str(os.getpid()))
    if os.name == "nt":  # keep the PC awake while this tick uploads (it may have been woken by a wake timer)
        import ctypes
        ctypes.windll.kernel32.SetThreadExecutionState(0x80000001)  # ES_CONTINUOUS | ES_SYSTEM_REQUIRED
    try:
        now = datetime.datetime.now()
        state = load_state()
        if state.get("insights_day") != now.date().isoformat() and state["posts"]:
            refresh_insights(state)
        for when, v in timed():
            if when <= now <= when + datetime.timedelta(minutes=GRACE_MIN):
                post_file(v, state, f"fixed {when:%H:%M}")
                return
        slot = due_slot(now, state)
        q = queue()
        last = max((datetime.datetime.fromisoformat(p["at"]) for p in state["posts"]), default=None)
        if slot and last and now - last < datetime.timedelta(minutes=MIN_GAP_MIN):
            # wait (the slot stays open for GRACE_MIN), so a late post never lands right next to another
            log(f"slot {slot}: waiting, the last post was only {int((now - last).total_seconds() // 60)} min ago")
            return
        if slot and slot_kind(slot):
            q = [p for p in q if kind_of(p) == slot_kind(slot)]
        if slot:
            if not q and CFG.get("auto_make"):
                made = make_reel(state)
                q = [made] if made else []
            if q:
                ok = post_file(q[0], state, slot)
                if ok:
                    mark_slot(state, now, slot)
            else:
                mark_slot(state, now, slot)
                log(f"slot {slot}: nothing to post")
            return
        # folder empty and a slot is coming: make one now so it is ready on time
        nxt = next_slot(now, state)
        if not q and CFG.get("auto_make") and nxt - now <= datetime.timedelta(minutes=MAKE_AHEAD_MIN):
            make_reel(state)
    except Exception:
        log("ERROR " + traceback.format_exc().strip().splitlines()[-1])
        raise
    finally:
        LOCK_P.unlink(missing_ok=True)


def status():
    now = datetime.datetime.now()
    state = load_state()
    q = queue()
    print(f"queue ({len(q)}): " + (", ".join(p.name for p in q) or ("empty -> will make one itself" if CFG.get("auto_make") else "empty -> nothing will post (auto_make is off)")))
    print(f"times: {', '.join(CFG['post_times'])}   next slot: {next_slot(now, state):%Y-%m-%d %H:%M}")
    for when, v in timed():
        print(f"fixed: {v.name} at {when:%Y-%m-%d %H:%M}")
    for p in state["posts"][-6:]:
        print(f"  {p['at']}  {p['file']}  {p.get('stats', '')}  {p['link']}")


def check():
    token, uid = env()
    me = call("GET", uid, token, {"fields": "username,media_count,followers_count"})
    lim = call("GET", f"{uid}/content_publishing_limit", token, {"fields": "config,quota_usage"})["data"][0]
    print(f"@{me['username']}: {me['media_count']} posts, {me['followers_count']} followers; "
          f"used {lim['quota_usage']}/{lim['config']['quota_total']} posts in 24h")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "status"
    if cmd == "tick":
        tick()
    elif cmd == "status":
        status()
    elif cmd == "check":
        check()
    elif cmd == "post" and len(sys.argv) > 2:
        post_file(pathlib.Path(sys.argv[2]).resolve(), load_state())
    else:
        print(__doc__)
