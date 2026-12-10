"""Every launch on one challenge day, from the public participants API (the same data /community/ uses).

  from community import launches
  items = launches(meta)    # [{"maker","name","price","url","own"}, ...], Malcolm's own launch first

Each item links to its launch post: Malcolm's to the blog post, everyone else's to /u/<username>/day-NN/.
The result is cached in social/out/day-NN-launches.json so the image and the captions for one day always
list the same products (render.py writes it first, post.py reads it). If the API cannot be reached, the
list is just the post being published, which is how it worked before. Delete the cache file to refetch.
"""
import json, pathlib, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from launchpost import SITE, blog_url

API = "https://30p30d-participants.malgordonperth.workers.dev"
OWNER = "malgordon"          # the account whose posts live on the blog
OWNER_NAME = "Malcolm Gordon"
OUT = pathlib.Path(__file__).resolve().parent / "out"

def _get(path):
    req = urllib.request.Request(API + path, headers={"Origin": SITE, "User-Agent": "30products30days-social/1.0"})
    with urllib.request.urlopen(req, timeout=30) as r:   # the API only answers requests from the site's origin
        return json.load(r)

def _fetch(meta):
    day = meta["day"]
    own = {"maker": OWNER_NAME, "name": meta["title"], "price": meta["price"], "url": meta.get("link") or "", "own": True}
    items = [own]
    try:
        people = [p["username"] for p in _get("/api/public/participants")["participants"] if p.get("shipped")]
        def one(u):
            d = _get(f"/api/public/u/{u}")
            return [(d["profile"]["display_name"], u, e) for e in d["entries"] if e["day"] == day]
        with ThreadPoolExecutor(8) as ex:
            found = [x for res in ex.map(one, people) for x in res]
    except Exception as e:
        print(f"community: could not load other launches ({e}); using this post only", file=sys.stderr)
        return items
    for maker, user, e in sorted(found, key=lambda x: x[2].get("product_name", "").lower()):
        if user == OWNER:
            continue   # already listed, with its blog post link
        items.append({"maker": maker, "name": e["product_name"], "price": e.get("price") or "Free",
                      "url": e.get("product_url") or "", "own": False})
    return items

def launches(meta):
    cache = OUT / f"day-{meta['day']:02d}-launches.json"
    if cache.exists():
        return json.loads(cache.read_text())
    items = _fetch(meta)
    OUT.mkdir(parents=True, exist_ok=True)
    cache.write_text(json.dumps(items, indent=2, ensure_ascii=False) + "\n")
    return items

if __name__ == "__main__":
    from launchpost import parse
    for i in launches(parse(sys.argv[1])):
        print(i)
