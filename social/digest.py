#!/usr/bin/env python3
"""Daily launch digest: review yesterday's launches at 01:30 Perth, queue them in Buffer to publish at 10am Perth.

  python3 social/digest.py --render [--date YYYY-MM-DD]            review the previous day's launches, build the images and captions
  python3 social/digest.py --status [--date YYYY-MM-DD]            print/set done=true|false: nothing left to post for that launch day
  python3 social/digest.py --repost [--date YYYY-MM-DD]            delete the queued Buffer posts for that day, then post again (now unless POST_AT_PERTH)
  python3 social/digest.py --post   [--date YYYY-MM-DD] [--dry-run] send to Buffer for Instagram, Facebook, LinkedIn and the two stories;
                                                                   with POST_AT_PERTH=10:00 Buffer publishes at that Perth time, otherwise immediately

--date is the launch day being reviewed (default: yesterday, Perth time). Rules (set 2 Dec 2026):
  1. review every launch on the site for that day (blog post plus every participant's launch)
  2. compile them into one post, with one combined image that uses each product's icon tile (never a thumbnail)
  3. post at 10am the following day, saying clearly that the products launched yesterday

State: social/out/digest-YYYY-MM-DD.json (what was reviewed), social/posted.json under "digest-YYYY-MM-DD" (what was posted).
Env for --post: BUFFER_API_KEY, BUFFER_INSTAGRAM_CHANNEL, BUFFER_FACEBOOK_CHANNEL, BUFFER_LINKEDIN_CHANNEL, IMAGE_BASE (public https
folder of social/out), see post.py. Set CHROME_PATH to use a local Chrome for --render.
"""
import base64, datetime as dt, json, os, pathlib, sys, urllib.request
from zoneinfo import ZoneInfo

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import render, post
from launchpost import parse, SITE, blog_url
from community import _get, API, OWNER, OWNER_NAME, OUT

import html
E = html.escape
PERTH = ZoneInfo("Australia/Perth")
DAY1 = dt.date(2026, 11, 28)
POSTS = HERE.parent / "blog" / "posts"
COMMUNITY = f"{SITE}/community/"


def icon_tile(u, day, name):
    """The product's icon tile (data/launch-icons.json, key username/day) as an inline data URI.

    Rule 7 Dec 2026: social images show the icon tile, never a thumbnail or screenshot. A launch with no tile gets an
    initials tile (same as the home page) and a warning, so the gap is visible; draw launch-icons/<name>.svg to fix it."""
    m = HERE.parent / "data" / "launch-icons.json"
    f = json.loads(m.read_text()).get(f"{u}/{day}") if m.exists() else None
    if f and (HERE.parent / f.lstrip("/")).exists():
        return data_uri(path=HERE.parent / f.lstrip("/"))
    print(f"WARNING: no icon tile for {u}/{day} ({name}); using an initials tile. Add launch-icons/ SVG and data/launch-icons.json entry.", file=sys.stderr)
    ini = "".join(w[0] for w in str(name).split()[:2]).upper() or "?"
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><rect width="160" height="160" fill="#FFD21F"/><text x="80" y="102" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" '
           f'font-weight="800" font-size="64" fill="#0F1B3D">{E(ini)}</text></svg>')
    return "data:image/svg+xml;base64," + base64.b64encode(svg.encode()).decode()

def launch_date(argv):
    if "--date" in argv:
        return dt.date.fromisoformat(argv[argv.index("--date") + 1])
    return dt.datetime.now(PERTH).date() - dt.timedelta(days=1)


def data_uri(url=None, path=None):
    """Image as an inline data URI, or None if it cannot be fetched (the row then shows text only)."""
    try:
        if path:
            data, mime = path.read_bytes(), {".webp": "image/webp", ".svg": "image/svg+xml"}.get(path.suffix, "image/png")
        else:
            req = urllib.request.Request(url, headers={"Origin": SITE, "User-Agent": "30products30days-social/1.0"})
            with urllib.request.urlopen(req, timeout=30) as r:
                data, mime = r.read(), r.headers.get_content_type()
        return f"data:{mime};base64,{base64.b64encode(data).decode()}"
    except Exception as e:
        print(f"thumbnail unavailable ({url or path}): {e}", file=sys.stderr)
        return None


def review(day):
    """Every product launched on challenge day `day`, for every participant including Malcolm Gordon (malgordon).

    All launches come from the participants API. The organiser's blog post is not a separate source: the organiser and
    Malcolm Gordon are the same person, so one entry per launch (matched on launch post URL and on product name)."""
    items, seen = [], set()
    people = [p["username"] for p in _get("/api/public/participants")["participants"] if p.get("shipped")]
    for u in people:
        d = _get(f"/api/public/u/{u}")
        for e in d["entries"]:
            if e["day"] != day:
                continue
            slot = e.get("key") or f"{day:02d}"   # bonus launches have their own key (worker/participants/bonus.js)
            url = f"{SITE}/u/{u}/day-{slot}/"
            keys = [url, "name:" + " ".join(str(e.get("product_name") or "").lower().split())]
            if any(k in seen for k in keys):
                continue
            seen.update(keys)
            items.append({"maker": d["profile"].get("display_name") or u, "name": e["product_name"],
                          "url": e.get("product_url") or "", "own": False, "image": e.get("image"), "thumb_uri": icon_tile(u, e.get("key") or day, e["product_name"]), "user": u})
    # Malcolm's launch first, then everyone else A to Z.
    items.sort(key=lambda i: (i["user"] != OWNER, i["name"].lower()))
    meta = {"title": "", "type": "", "summary": "", "thumb": None, "slug": f"day-{day:02d}", "day": day}
    return meta, items


def plural(n, one, many):
    return f"{n} {one if n == 1 else many}"


LINKEDIN_FOOTER = "30 Products 30 Days is a West Tech Fest satellite event."
# Company page URLs: Buffer turns a pasted LinkedIn company URL into a tag of that page.
LINKEDIN_TAGS = ["https://www.linkedin.com/company/west-tech-fest/", "https://www.linkedin.com/company/30-products-30-days/"]


def caption(day, date, items, platform):
    """Says plainly that these launched yesterday. Instagram links are not clickable, so https:// is dropped."""
    strip = (lambda u: u.replace("https://", "")) if platform == "instagram" else (lambda u: u)
    when = f"{date:%a} {date.day} {date:%b}"
    lines = [f"Yesterday's launches: Day {day:02d} of 30 ({when}). {plural(len(items), 'new product', 'new products')} launched yesterday."]
    lines += [f"• {i['name']}, by {i['maker']}. {strip(i['url'])}" for i in items]
    lines += [f"Everyone taking part: {strip(COMMUNITY)}", f"{day} of 30 shipped.", "#30products30days"]
    if platform == "linkedin":  # rule set 5 Dec 2026, updated 8 and 10 Dec 2026: footer line last, both company pages tagged
        lines += ["", LINKEDIN_FOOTER, " ".join(LINKEDIN_TAGS)]
    return "\n".join(lines)


def alt(day, items):
    names = "; ".join(f"{i['name']} by {i['maker']}" for i in items)
    return (f"Card for Day {day:02d} of 30 listing {plural(len(items), 'product', 'products')} launched yesterday, with its icon tile: {names}. "
            f"Progress bar showing {day} of 30 shipped.")


def shoot(html, out, size, scale):
    from playwright.sync_api import sync_playwright
    tmp = out.with_suffix(".html")
    tmp.write_text(html, encoding="utf-8")
    with sync_playwright() as p:
        kw = {"executable_path": os.environ["CHROME_PATH"]} if os.environ.get("CHROME_PATH") else {}
        b = p.chromium.launch(args=["--allow-file-access-from-files"], **kw)
        pg = b.new_page(viewport=size, device_scale_factor=scale)
        pg.goto(tmp.as_uri())
        pg.evaluate("document.fonts.ready")
        pg.wait_for_timeout(300)
        pg.screenshot(path=str(out))
        b.close()
    tmp.unlink()


def images(meta, items, stem):
    """One combined image per format (square: Instagram and Facebook, landscape: LinkedIn, 9:16: stories)."""
    m = dict(meta, badge="Launched yesterday")
    M = render.MULTI
    shoot(render.page_multi(m, items, "square"), OUT / f"{stem}.png", {"width": 540, "height": 540}, 2)
    shoot(render.page_multi(m, items, "linkedin"), OUT / f"{stem}-linkedin.png", {"width": 600, "height": 314}, 2)
    shoot(render.page_story(m, items), OUT / f"{stem}-story.png", {"width": 540, "height": 960}, 2)


def do_render(date):
    day = (date - DAY1).days + 1
    if not 1 <= day <= 30:
        print(f"{date} is not a challenge day (Day 1 is {DAY1}); nothing to review."); return
    meta, items = review(day)
    if not items:
        print(f"Day {day} ({date}): no launches found; nothing to post."); return
    OUT.mkdir(parents=True, exist_ok=True)
    stem = f"digest-{date}"
    images(meta, items, stem)
    manifest = {"date": str(date), "day": day, "reviewed_at": dt.datetime.now(PERTH).isoformat(timespec="minutes"),
                "items": [{k: v for k, v in i.items() if k != "thumb_uri"} for i in items],
                "captions": {p: caption(day, date, items, p) for p in ("instagram", "facebook", "linkedin")},
                "alt": alt(day, items)}
    (OUT / f"{stem}.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Day {day} ({date}): {len(items)} launch(es) reviewed; images and captions ready.")


def due_at(date):
    """POST_AT_PERTH (e.g. 10:00): the Perth time on the morning AFTER launch day `date`, as ISO UTC for Buffer's dueAt.

    Fixed from the launch date, never rolled forward by a late run (fix 8 Dec 2026: a run GitHub started 12 hours late used to
    push the posts to the next day). If that time has already passed, returns None and the posts go out immediately.
    No POST_AT_PERTH = post now."""
    hhmm = os.environ.get("POST_AT_PERTH", "").strip()
    if not hhmm:
        return None
    h, m = (int(x) for x in hhmm.split(":"))
    t = dt.datetime.combine(date + dt.timedelta(days=1), dt.time(h, m), tzinfo=PERTH)
    if t <= dt.datetime.now(PERTH) + dt.timedelta(minutes=2):
        print(f"WARNING: {t:%a %d %b %H:%M} Perth has already passed (run started late); posting now instead of rolling to tomorrow.")
        return None
    return t.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")


KEYS = [p for p, _ in post.PLATFORMS] + [k for k, _, _ in post.STORIES]


def is_done(date):
    """True when nothing is left to do for this launch day: all posts recorded, or no challenge day / no launches."""
    day = (date - DAY1).days + 1
    if not 1 <= day <= 30:
        return True
    state = json.loads(post.STATE.read_text()) if post.STATE.exists() else {}
    if all(k in state.get(f"digest-{date}", {}) for k in KEYS):
        return True
    try:
        return not review(day)[1]
    except Exception as e:
        print(f"could not check launches ({e}); treating as not done", file=sys.stderr)
        return False


def do_status(date):
    done = is_done(date)
    print(f"digest-{date} done={str(done).lower()}")
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a") as f:
            f.write(f"done={str(done).lower()}\n")


def do_repost(date, dry=False):
    """Delete the posts already queued in Buffer for this launch day, clear them from posted.json, then post again
    (immediately, unless POST_AT_PERTH is set). Aborts without reposting if any delete fails, so nothing is duplicated."""
    key = os.environ.get("BUFFER_API_KEY", "")
    stem = f"digest-{date}"
    state = json.loads(post.STATE.read_text()) if post.STATE.exists() else {}
    if dry:
        print(f"dry run: would delete {state.get(stem, {})} from Buffer, clear them, and post {stem} again"); return
    if not key:
        sys.exit("BUFFER_API_KEY is not set")
    for k, pid in list(state.get(stem, {}).items()):
        d = post.gql('mutation { deletePost(input: { id: %s }) { __typename ... on MutationError { message } } }' % post.q(pid), key)
        res = (d.get("data") or {}).get("deletePost") or {}
        msg = res.get("message") or json.dumps(d.get("errors") or "")
        if res.get("message") or d.get("errors"):
            if "not found" not in msg.lower():
                sys.exit(f"Could not delete {k} ({pid}): {msg}. Nothing reposted; delete it in Buffer and rerun.")
        print(f"deleted {k} ({pid}) {res.get('__typename', '')}")
        state[stem].pop(k)
    state.pop(stem, None)
    post.STATE.write_text(json.dumps(state, indent=2) + "\n")
    do_post(date, False)


def do_post(date, dry):
    post.DUE_AT = due_at(date)
    if post.DUE_AT:
        print(f"Scheduling for Buffer publish at {post.DUE_AT} (POST_AT_PERTH={os.environ.get('POST_AT_PERTH')})")
    stem = f"digest-{date}"
    mf = OUT / f"{stem}.json"
    if not mf.exists():
        print("No midnight review found for this day; running it now.")
        do_render(date)
    if not mf.exists():
        return
    manifest = json.loads(mf.read_text(encoding="utf-8"))
    base = os.environ.get("IMAGE_BASE", "").rstrip("/")
    if not base.startswith("https://"):
        sys.exit("IMAGE_BASE must be the public https folder holding social/out")
    key = os.environ.get("BUFFER_API_KEY", "")
    if not key and not dry:
        sys.exit("BUFFER_API_KEY is not set, so nothing can be posted")
    state = json.loads(post.STATE.read_text()) if post.STATE.exists() else {}
    done = state.get(stem, {})
    feed = [(p, v) for p, v in post.PLATFORMS if p not in done]
    stories = [(k, v, s) for k, v, s in post.STORIES if k not in done]
    if not feed and not stories:
        print(f"{stem} already posted: {done}"); return
    chans = post.channels(key) if key else []
    picked = {}
    for p, var in feed + [(s, v) for _, v, s in stories if s not in {x for x, _ in feed}]:
        want = os.environ.get(var, "").strip()
        if dry and not key:
            picked[p] = {"id": want or f"dry-{p}", "name": want or p, "service": p}; continue
        ch = post.pick(chans, p, want) if want else None
        if not ch:
            post.show(chans); sys.exit(f"Set {var} to the id or exact name of the 30products30days {p} channel.")
        picked[p] = ch
    img = {"square": f"{base}/{stem}.png", "linkedin": f"{base}/{stem}-linkedin.png", "story": f"{base}/{stem}-story.png"}
    if not dry:
        for u in img.values():
            if not post.wait_live(u):
                sys.exit(f"Image is not live yet: {u}")
    caps, a = manifest["captions"], manifest["alt"]
    for p, _ in feed:
        print(f"== {p} -> {picked[p]['name']}")
        pid = post.create(picked[p], p, {}, img["linkedin" if p == "linkedin" else "square"], key, dry, text=caps[p], alt=a)
        if not dry:
            done[p] = pid; state[stem] = done
            post.STATE.write_text(json.dumps(state, indent=2) + "\n"); print(f"  posted ({pid})")
    for k, _, s in stories:
        print(f"== {s} story -> {picked[s]['name']}")
        pid = post.create(picked[s], s, {}, img["story"], key, dry, story=True, text=caps[s], alt=a)
        if not dry:
            done[k] = pid; state[stem] = done
            post.STATE.write_text(json.dumps(state, indent=2) + "\n"); print(f"  posted ({pid})")


if __name__ == "__main__":
    argv = sys.argv[1:]
    date = launch_date(argv)
    if "--render" in argv:
        do_render(date)
    elif "--status" in argv:
        do_status(date)
    elif "--repost" in argv:
        do_repost(date, "--dry-run" in argv)
    elif "--post" in argv:
        do_post(date, "--dry-run" in argv)
    else:
        sys.exit(__doc__)
