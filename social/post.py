#!/usr/bin/env python3
"""Queue a launch on the 30 Products 30 Days Instagram account, Facebook page and Malcolm's LinkedIn through Buffer.

  python3 social/post.py blog/posts/day-07-name.md [--dry-run]
  python3 social/post.py --list-channels

Same Buffer account and API key as the other autoposters (Buffer, Settings, API).
Env:
  BUFFER_API_KEY                  secret (required unless --dry-run)
  BUFFER_ORGANIZATION_ID          optional; the account's first organisation if unset
  BUFFER_INSTAGRAM_CHANNEL        channel id or name of the 30products30days Instagram channel
  BUFFER_FACEBOOK_CHANNEL         channel id or name of the 30products30days Facebook page channel
  BUFFER_LINKEDIN_CHANNEL         channel id or name of the LinkedIn profile channel
  IMAGE_URL                       public https URL of the square image (Instagram, Facebook)
  IMAGE_URL_LINKEDIN              public https URL of the landscape 1200x628 image (LinkedIn)
  IMAGE_URL_STORY                 public https URL of the 1080x1920 story image (Instagram story, Facebook story)
  BUFFER_MODE                     ignored: posts always go out immediately (shareNow), never queued
The channel is never guessed: if it is not set or not found, the script lists what Buffer has and stops,
so a launch can never land on another project's account. State is kept in social/posted.json.
"""
import json, os, pathlib, sys, time
import urllib.error, urllib.request
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from launchpost import parse, caption, alt_text
from community import launches

API = os.environ.get("BUFFER_API_URL", "https://api.buffer.com")
STATE = pathlib.Path(__file__).resolve().parent / "posted.json"
# Launch order: blog post, advent calendar entry, then Instagram, Facebook, LinkedIn. A failure stops the run, so a later platform never goes before an earlier one.
PLATFORMS = (("instagram", "BUFFER_INSTAGRAM_CHANNEL"), ("facebook", "BUFFER_FACEBOOK_CHANNEL"),
             ("linkedin", "BUFFER_LINKEDIN_CHANNEL"))

# Stories go last, after the feed posts and LinkedIn, so a story problem never holds up a feed post.
# (state key, channel env var, service). The Instagram story goes to the same account as the Instagram post,
# and the Facebook story to the same page as the Facebook post.
STORIES = (("instagram_story", "BUFFER_INSTAGRAM_CHANNEL", "instagram"), ("facebook_story", "BUFFER_FACEBOOK_CHANNEL", "facebook"))

def q(s):
    return json.dumps(s, ensure_ascii=False)

def gql(query, key):
    req = urllib.request.Request(API, data=json.dumps({"query": query}).encode(), headers={
        "Authorization": f"Bearer {key}", "Content-Type": "application/json", "User-Agent": "30products30days-social/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit(f"Buffer returned {e.code}: {e.read().decode()[:300]}")

def channels(key):
    org = os.environ.get("BUFFER_ORGANIZATION_ID")
    if not org:
        d = gql("query { account { organizations { id name } } }", key)
        orgs = (((d.get("data") or {}).get("account") or {}).get("organizations")) or []
        if not orgs:
            sys.exit(f"No Buffer organisation found (set BUFFER_ORGANIZATION_ID): {json.dumps(d)[:300]}")
        org = orgs[0]["id"]
    d = gql("query { channels(input: { organizationId: %s }) { id name service } }" % q(org), key)
    return (d.get("data") or {}).get("channels") or []

def show(chans):
    for c in chans:
        print(f"  {c['service']:<10} {c['name']:<40} id={c['id']}")

def pick(chans, service, want):
    """Match by exact id, else exact name (case-insensitive), within the right service. Never a default."""
    pool = [c for c in chans if str(c["service"]).lower() == service]
    for c in pool:
        if c["id"] == want:
            return c
    hit = [c for c in pool if c["name"].strip().lower() == want.strip().lower()]
    return hit[0] if len(hit) == 1 else None

DUE_AT = None   # ISO 8601 UTC time; None = post immediately

def mutation(ch, service, text, image_url, alt, level, story=False):
    meta = ""
    if story:  # never falls back to a feed post: the story type stays in every attempt
        extra = ", shouldShareToFeed: false" if service == "instagram" else ""  # Buffer requires it on Instagram
        meta = f"metadata: {{ {service}: {{ type: story{extra} }} }}"
    elif level == 0:  # LinkedIn needs no platform metadata
        meta = {"instagram": "metadata: { instagram: { type: post, shouldShareToFeed: true } }",
                "facebook": "metadata: { facebook: { type: post } }"}.get(service, "")
    img_meta = f"metadata: {{ altText: {q(alt)} }}" if (level == 0 if story else level <= 1) else ""
    mode = "shareNow"  # always post instantly, no queue delay (BUFFER_MODE is deliberately ignored)
    if DUE_AT:  # the daily digest sets this so Buffer publishes it at a set time (10:00 Perth) instead of now
        mode = f"customScheduled\n    dueAt: {q(DUE_AT)}"
    return f"""mutation {{
  createPost(input: {{
    text: {q(text)}
    channelId: {q(ch['id'])}
    schedulingType: automatic
    mode: {mode}
    {meta}
    assets: [{{ image: {{ url: {q(image_url)} {img_meta} }} }}]
  }}) {{
    ... on PostActionSuccess {{ post {{ id }} }}
    ... on MutationError {{ message }}
  }}
}}"""

def create(ch, service, meta, image_url, key, dry, story=False, text=None, alt=None):
    text, alt = text or caption(meta, service), alt or alt_text(meta)
    err = ""
    # feed: full metadata, then alt text only, then the bare image post. story: with, then without alt text.
    for level in ((0, 1) if story else (0, 1, 2)):
        m = mutation(ch, service, text, image_url, alt, level, story)
        if dry:
            print(m); return "dry-run"
        d = gql(m, key)
        res = (d.get("data") or {}).get("createPost")
        if res and res.get("post"):
            return res["post"]["id"]
        err = (res or {}).get("message") or json.dumps(d.get("errors") or d)[:300]
        print(f"  {service}: attempt {level + 1} rejected: {err}")
    sys.exit(f"{service}{' story' if story else ''}: could not queue the post: {err}")

def wait_live(url, minutes=5):
    end = time.time() + minutes * 60
    while time.time() < end:
        try:
            req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": "30products30days-social/1.0"})
            with urllib.request.urlopen(req, timeout=20) as r:
                if r.status == 200:
                    return True
        except Exception:
            pass
        time.sleep(15)
    return False

ANNOUNCE = pathlib.Path(__file__).resolve().parent / "announce"

def announce(meta, dry, key):
    """Announcement posts (day 0): custom captions from social/announce/<slug>.json, images from social/announce.py.
    Feed posts only (Instagram, Facebook, LinkedIn); state is kept under the post's slug."""
    cfg_path = ANNOUNCE / f"{meta['slug']}.json"
    if not cfg_path.exists():
        print(f"Day {meta['day']} is not a launch and has no {cfg_path.name}; skipping."); return
    cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
    base = os.environ.get("IMAGE_URL", "").rsplit("/", 1)[0]
    if not base.startswith("https://"):
        sys.exit("IMAGE_URL must be a public https URL")
    slug = meta["slug"]
    state = json.loads(STATE.read_text()) if STATE.exists() else {}
    done = state.get(slug, {})
    todo = [(p, v) for p, v in PLATFORMS if p not in done]
    if not todo:
        print(f"{slug} already posted: {done}"); return
    if not key and not dry:
        sys.exit("BUFFER_API_KEY is not set, so nothing can be posted")
    chans = channels(key) if key else []
    picked = {}
    for p, var in todo:
        want = os.environ.get(var, "").strip()
        if dry and not key:
            picked[p] = {"id": want or f"dry-{p}", "name": want or p, "service": p}; continue
        ch = pick(chans, p, want) if want else None
        if not ch:
            show(chans); sys.exit(f"Set {var} to the id or exact name of the 30products30days {p} channel.")
        picked[p] = ch
    urls = {p: f"{base}/{slug}{'-linkedin' if p == 'linkedin' else ''}.png" for p, _ in todo}
    for u in sorted(set(urls.values())):
        if not dry and not wait_live(u):
            sys.exit(f"Image is not live yet: {u}")
    for p, _ in todo:
        print(f"== {p} -> {picked[p]['name']}")
        pid = create(picked[p], p, meta, urls[p], key, dry, text=cfg[p], alt=cfg["alt"])
        if not dry:
            done[p] = pid
            state[slug] = done
            STATE.write_text(json.dumps(state, indent=2) + "\n")
            print(f"  queued ({pid})")

def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    dry = "--dry-run" in sys.argv
    key = os.environ.get("BUFFER_API_KEY", "")
    if "--list-channels" in sys.argv:
        if not key:
            sys.exit("BUFFER_API_KEY is not set")
        show(channels(key)); return
    if not args:
        sys.exit(__doc__)
    meta = parse(args[0])
    day = str(meta["day"])
    if meta["day"] < 1:
        announce(meta, dry, key); return
    meta["items"] = launches(meta)   # every product launched that day, not only this post's
    urls = {p: os.environ.get("IMAGE_URL_LINKEDIN" if p == "linkedin" else "IMAGE_URL", "") for p, _ in PLATFORMS}
    for p, u in urls.items():
        if not u.startswith("https://"):
            sys.exit(f"{'IMAGE_URL_LINKEDIN' if p == 'linkedin' else 'IMAGE_URL'} must be a public https URL")
    story_url = os.environ.get("IMAGE_URL_STORY", "")
    if not story_url.startswith("https://"):
        sys.exit("IMAGE_URL_STORY must be a public https URL")
    if not key and not dry:
        sys.exit("BUFFER_API_KEY is not set, so nothing can be posted")
    state = json.loads(STATE.read_text()) if STATE.exists() else {}
    done = state.get(day, {})
    todo = [(p, v) for p, v in PLATFORMS if p not in done]
    todo_stories = [(k, v, svc) for k, v, svc in STORIES if k not in done]
    if not todo and not todo_stories:
        print(f"Day {day} already posted: {done}"); return
    chans = channels(key) if key else []
    picked = {}
    for p, var in todo + [(svc, v) for _, v, svc in todo_stories if svc not in {x for x, _ in todo}]:
        want = os.environ.get(var, "").strip()
        if dry and not key:
            picked[p] = {"id": want or f"dry-{p}", "name": want or p, "service": p}; continue
        ch = pick(chans, p, want) if want else None
        if not ch:
            print(f"{var} is {'not set' if not want else 'not a ' + p + ' channel in this Buffer account'}. Channels available:")
            show(chans)
            sys.exit(f"Set {var} to the id or exact name of the 30products30days {p} channel.")
        picked[p] = ch
    for u in sorted({urls[p] for p, _ in todo} | ({story_url} if todo_stories else set())):
        if not dry and not wait_live(u):
            sys.exit(f"Image is not live yet: {u}")
    for p, _ in todo:
        print(f"== {p} -> {picked[p]['name']}")
        pid = create(picked[p], p, meta, urls[p], key, dry)
        if not dry:
            done[p] = pid
            state[day] = done
            STATE.write_text(json.dumps(state, indent=2) + "\n")
            print(f"  queued ({pid})")
    for k, _, svc in todo_stories:
        print(f"== {svc} story -> {picked[svc]['name']}")
        pid = create(picked[svc], svc, meta, story_url, key, dry, story=True)
        if not dry:
            done[k] = pid
            state[day] = done
            STATE.write_text(json.dumps(state, indent=2) + "\n")
            print(f"  queued ({pid})")

if __name__ == "__main__":
    main()
