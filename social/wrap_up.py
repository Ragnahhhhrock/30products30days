#!/usr/bin/env python3
"""Schedule the challenge wrap-up posts in Buffer. Everything comes from social/wrap-up/posts.json.

"status" in that file decides what a push does (.github/workflows/wrap-up-social.yml):
  draft     nothing is posted. Checks the channels and media links, rehearses each post as a private draft that is deleted at once, and writes social/wrap-up/check.json
  approved  schedules the posts for "due": a reel on Instagram and Facebook, the wide video on LinkedIn, the static image as both stories
  report    asks Buffer whether each post went out, and writes check.json
X is not connected to Buffer, so its post is text to paste by hand. Post ids are kept in social/posted.json under "wrap-up".
Networks refuse custom covers, so each cover is baked into the first 4 frames of its video. Media is passed by link; Buffer drops links on 14 April 2027 (then: upload and pass ids).
"""
import datetime, json, os, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import post
HERE = pathlib.Path(__file__).resolve().parent / "wrap-up"
BASE = "https://30products30days.com/social/wrap-up/"
JOBS = (("instagram", "instagram", "reel"), ("facebook", "facebook", "reel"), ("linkedin", "linkedin", "wide"),
        ("instagram_story", "instagram", "story"), ("facebook_story", "facebook", "story"))
q = post.q

def mutation(ch, service, kind, cfg, level, draft=False):
    m = {k: BASE + v for k, v in cfg["media"].items()}
    if kind == "story":
        extra = ", shouldShareToFeed: false" if service == "instagram" else ""
        meta = f"metadata: {{ {service}: {{ type: story{extra} }} }}"
        alt = f"metadata: {{ altText: {q(cfg['alt'])} }}" if level == 0 else ""
        asset = f"{{ image: {{ url: {q(m['story'])} {alt} }} }}"
    else:
        extra = ", shouldShareToFeed: true" if service == "instagram" else ""
        meta = f"metadata: {{ {service}: {{ type: reel{extra} }} }}" if kind == "reel" else ""
        v = "vertical" if kind == "reel" else "wide"
        thumb = "metadata: { thumbnailOffset: 0 }" if service == "instagram" and level == 0 else ""   # the cover is baked into the first frames
        asset = f"{{ video: {{ url: {q(m[v])} {thumb} }} }}"
    return f"""mutation {{ createPost(input: {{ text: {q(cfg['posts'][service])} channelId: {q(ch['id'])} schedulingType: automatic
      mode: customScheduled dueAt: {q(cfg['due'])} {'saveToDraft: true' if draft else ''} {meta} assets: [{asset}] }}) {{
      ... on PostActionSuccess {{ post {{ id }} }} ... on MutationError {{ message }} }} }}"""

def tags(pid, key):
    """The company tags Buffer has on a LinkedIn post."""
    d = post.gql("query { post(input: { id: %s }) { status text externalLink metadata { ... on LinkedInPostMetadata { annotations { content text url serviceEntityId indices type } } } } }" % q(pid), key)
    p = (d.get("data") or {}).get("post")
    return {"status": p["status"], "link": p.get("externalLink"), "end": p["text"][-170:], "annotations": (p.get("metadata") or {}).get("annotations")} if p else d.get("errors")

def main():
    cfg = json.loads((HERE / "posts.json").read_text(encoding="utf-8"))
    key = os.environ.get("BUFFER_API_KEY") or sys.exit("BUFFER_API_KEY is not set")
    state = json.loads(post.STATE.read_text())
    done = state.get("wrap-up", {})
    out = {"status": cfg["status"], "at": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")}
    save = lambda: (HERE / "check.json").write_text(json.dumps(out, indent=1) + "\n")
    if cfg["status"] == "report":
        for k, pid in done.items():
            d = post.gql("query { post(input: { id: %s }) { id status dueAt sentAt externalLink error { message } } }" % q(pid), key)
            out[k] = (d.get("data") or {}).get("post") or d.get("errors")
        save(); print(json.dumps(out, indent=1)); return
    chans = post.channels(key)
    want = {s: os.environ["BUFFER_%s_CHANNEL" % s.upper()] for s in ("instagram", "facebook", "linkedin")}
    pick = {s: post.pick(chans, s, w) for s, w in want.items()}
    out["channels"] = {s: bool(c) for s, c in pick.items()}
    out["media"] = {f: post.wait_live(BASE + f, 10) for f in cfg["media"].values()}
    if cfg["status"] != "approved":
        out["other_networks_for_30p30d"] = sorted({c["service"] for c in chans if "30" in c["name"] and c["service"] not in want})
        out["earlier_linkedin_tags"] = {k: tags(v["linkedin"], key) for k, v in list(state.items())[-3:] if v.get("linkedin")}
        for t in ("AnnotationInputLinkedIn",):
            ty = (post.gql('query { __type(name: %s) { inputFields { name type { name kind ofType { name kind } } } } }' % q(t), key).get("data") or {}).get("__type") or {}
            out[t] = [f"{f['name']}: {f['type'].get('name') or (f['type'].get('ofType') or {}).get('name')}" for f in ty.get("inputFields") or []]
        # Rehearsal: save each post as a private Buffer draft (never published), then delete it at once.
        for k, service, kind in JOBS:
            d = post.gql(mutation(pick[service], service, kind, cfg, 0, draft=True), key)
            res = (d.get("data") or {}).get("createPost") or {}
            if not res.get("post"):
                out[k] = "refused: " + (res.get("message") or json.dumps(d.get("errors") or d)[:300]); continue
            pid = res["post"]["id"]
            if service == "linkedin":
                out["linkedin_tags"] = tags(pid, key)
            x = post.gql("mutation { deletePost(input: { id: %s }) { __typename ... on MutationError { message } } }" % q(pid), key)
            r = (x.get("data") or {}).get("deletePost") or {}
            out[k] = "accepted, draft deleted" if r and not r.get("message") else f"accepted, but delete draft {pid} by hand: {r or x.get('errors')}"
        save(); print(json.dumps(out, indent=1)); return
    if not all(out["channels"].values()) or not all(out["media"].values()):
        save(); sys.exit(f"Not ready: {out}")
    if cfg["due"] <= datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S"):
        sys.exit("The due time has passed; set a new one")
    # A higher "revision" replaces posts that are still waiting: each old one is deleted before its new copy is made.
    rev = cfg.get("revision", 1)
    if done and state.get("wrap-up-revision", 1) != rev:
        for k in list(done):
            x = post.gql("mutation { deletePost(input: { id: %s }) { __typename ... on MutationError { message } } }" % q(done[k]), key)
            r = (x.get("data") or {}).get("deletePost") or {}
            if not r or r.get("message"):
                save(); sys.exit(f"Could not delete {k} ({done[k]}): {r or x.get('errors')}. Nothing new was made for it.")
            out.setdefault("replaced", {})[k] = done.pop(k); state["wrap-up"] = done
            post.STATE.write_text(json.dumps(state, indent=2) + "\n")
    state["wrap-up-revision"] = rev
    for k, service, kind in JOBS:
        if k in done:
            continue
        for level in (0, 1):
            d = post.gql(mutation(pick[service], service, kind, cfg, level), key)
            res = (d.get("data") or {}).get("createPost") or {}
            if res.get("post"):
                done[k] = res["post"]["id"]; state["wrap-up"] = done
                post.STATE.write_text(json.dumps(state, indent=2) + "\n"); break
            out[k + "_error"] = res.get("message") or json.dumps(d.get("errors") or d)[:300]
    out["scheduled_posts"] = {k: (post.gql("query { post(input: { id: %s }) { status dueAt text } }" % q(i), key).get("data") or {}).get("post") for k, i in done.items()}
    out["scheduled"] = sorted(done); save(); print(json.dumps(out, indent=1))
    if len(done) < len(JOBS):
        sys.exit("Some posts were not scheduled; see check.json")

if __name__ == "__main__":
    main()
