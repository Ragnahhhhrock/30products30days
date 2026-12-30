#!/usr/bin/env python3
"""Post the "What's next" notice now through Buffer (30 Dec 2026): Instagram, Facebook, LinkedIn, then both stories.
Text in social/whats-next/posts.json, images from social/whats-next/build.py. Ids are kept in social/posted.json under
"whats-next", so a rerun only posts what is missing. Results with links go to social/whats-next/result.json."""
import json, os, pathlib, sys, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import post
HERE = pathlib.Path(__file__).resolve().parent / "whats-next"; BASE = "https://30products30days.com/social/whats-next/"
JOBS = (("instagram", "instagram", "square"), ("facebook", "facebook", "square"), ("linkedin", "linkedin", "wide"),
        ("instagram_story", "instagram", "story"), ("facebook_story", "facebook", "story"))
cfg = json.loads((HERE / "posts.json").read_text(encoding="utf-8"))
key = os.environ.get("BUFFER_API_KEY") or sys.exit("BUFFER_API_KEY is not set")
state = json.loads(post.STATE.read_text()); done = state.setdefault("whats-next", {})
chans = post.channels(key)
pick = {s: post.pick(chans, s, os.environ[f"BUFFER_{s.upper()}_CHANNEL"]) or sys.exit(f"No {s} channel") for s in ("instagram", "facebook", "linkedin")}
for f in ("square", "wide", "story"):
    post.wait_live(f"{BASE}{f}.jpg", 12) or sys.exit(f"Image is not live: {f}.jpg")
for k, s, img in JOBS:
    if k not in done:
        done[k] = post.create(pick[s], s, {}, f"{BASE}{img}.jpg", key, False, story=img == "story", text=cfg["posts"][s], alt=cfg["alt"])
        post.STATE.write_text(json.dumps(state, indent=2) + "\n")
for _ in range(16):   # up to 4 minutes for the networks to confirm
    out = {k: (post.gql("query { post(input: { id: %s }) { status sentAt externalLink error { message } } }" % post.q(i), key).get("data") or {}).get("post") for k, i in done.items()}
    (HERE / "result.json").write_text(json.dumps(out, indent=1) + "\n")
    if all(p and p["status"] in ("sent", "error") for p in out.values()): break
    time.sleep(15)
print(json.dumps(out, indent=1))
