#!/usr/bin/env python3
"""Add every community launch to the advent calendar page.

  python3 advent/build_community.py            # fetch, make thumbnails, rewrite the community block
  python3 advent/build_community.py --check    # exit 1 if advent/index.html would change

Reads the public participants API (the data behind /community/), skips the site owner (those launches are the
numbered doors above), and for each other maker's published launch:
  - saves the maker's launch image as a 640x400 webp, then makes advent/thumbs/community/<user>-day-NN.svg
    with advent/make_thumb.py (design-system tokens only, DayBadge, product name, 3:4 portrait);
  - writes a card (thumbnail linked to the product's own URL, maker, "Read the post") into the block between
    <!-- community:start --> and <!-- community:end --> in advent/index.html, grouped by challenge day.
Run by .github/workflows/advent-community.yml, so new launches appear without anyone touching the page.
"""
import datetime, html, io, json, pathlib, sys, urllib.request

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
from PIL import Image
import make_thumb

SITE = "https://30products30days.com"
API = "https://30p30d-participants.malgordonperth.workers.dev"
OWNER = "malgordon"
START = datetime.date(2026, 11, 28)
PAGE = HERE / "index.html"
THUMBS = HERE / "thumbs" / "community"
START_MARK, END_MARK = "<!-- community:start -->", "<!-- community:end -->"
esc = lambda s: html.escape(str(s or ""), quote=True)


def get(path, raw=False):
    req = urllib.request.Request(API + path, headers={"Origin": SITE, "User-Agent": "30products30days-advent/1.0"})
    with urllib.request.urlopen(req, timeout=30) as r:  # the API only answers requests from the site's origin
        return r.read() if raw else json.load(r)


def safe_url(u):
    return u if isinstance(u, str) and u.startswith(("https://", "http://")) else ""


def collect():
    items = []
    for p in get("/api/public/participants")["participants"]:
        if p["username"] == OWNER or not p.get("shipped"):
            continue
        d = get("/api/public/u/" + p["username"])
        for e in d["entries"]:
            items.append({"user": p["username"], "maker": d["profile"]["display_name"], **e})
    return sorted(items, key=lambda i: (i["day"], i["product_name"].lower(), i["user"]))


def make_thumb_for(i):
    """Launch image -> 640x400 webp -> advent thumbnail SVG. Returns the SVG's site path."""
    THUMBS.mkdir(parents=True, exist_ok=True)
    stem = f"{i['user']}-day-{i['day']:02d}"
    webp, svg = THUMBS / f"{stem}.webp", THUMBS / f"{stem}.svg"
    if i.get("image"):
        im = Image.open(io.BytesIO(get(i["image"], raw=True))).convert("RGB")
        w, h = im.size  # cover-crop to 8:5
        t = 8 / 5
        if w / h > t:
            nw = int(h * t); im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
        else:
            nh = int(w / t); im = im.crop((0, 0, w, nh))
        im.resize((640, 400), Image.LANCZOS).save(webp, "WEBP", quality=80)
    meta = {"day": str(i["day"]), "title": i["product_name"], "type": i.get("type") or "Digital",
            "price": i.get("price") or "Free"}
    if webp.exists():
        meta["thumb"] = "/" + str(webp.relative_to(ROOT))
    svg.write_text(make_thumb.thumb(meta), encoding="utf-8")
    return "/" + str(svg.relative_to(ROOT))


def card(i, svg):
    day = f"{i['day']:02d}"
    name = i["product_name"]
    url = safe_url(i.get("product_url"))
    post = f"/u/{i['user']}/day-{day}/"
    img = f'<img src="{esc(svg)}" alt="Day {day}: {esc(name)}" width="310" height="410" loading="lazy">'
    thumb = (f'<a class="cm__thumb" href="{esc(url)}" target="_blank" rel="noopener" '
             f'aria-label="Open Day {day}: {esc(name)}">{img}</a>') if url else f'<span class="cm__thumb">{img}</span>'
    return (f'<li class="cm__card">{thumb}<h3>{esc(name)}</h3>'
            f'<p class="cm__by">by <a href="/u/{esc(i["user"])}/advent/">{esc(i["maker"])}</a></p>'
            f'<a class="l30-btn l30-btn--primary" href="{post}">Read the post</a></li>')


def block(items, svgs):
    if not items:
        return ""
    makers = {i["user"] for i in items}
    out = [f'<section class="cm" aria-labelledby="cm-h"><p class="label">From the community</p>'
           f'<h2 id="cm-h">Community launches</h2>'
           f'<p class="lead">{len(items)} products from {len(makers)} {"maker" if len(makers) == 1 else "makers"} '
           f'taking part. <a href="/community/">See everyone</a>.</p>']
    for day in sorted({i["day"] for i in items}):
        date = START + datetime.timedelta(days=day - 1)
        label = f"{date.day} {date.strftime('%b')}"
        out.append(f'<h3 class="cm__day">Day {day:02d} <span>{label}</span></h3><ul class="cm__grid" aria-label="Day {day:02d} community launches">')
        out += [card(i, svgs[(i["user"], i["day"])]) for i in items if i["day"] == day]
        out.append("</ul>")
    out.append("</section>")
    return "\n".join(out)


def main():
    items = collect()
    svgs = {(i["user"], i["day"]): make_thumb_for(i) for i in items}
    page = PAGE.read_text(encoding="utf-8")
    new = f"{START_MARK}\n{block(items, svgs)}\n{END_MARK}"
    if START_MARK in page:
        a, b = page.index(START_MARK), page.index(END_MARK) + len(END_MARK)
        page = page[:a] + new + page[b:]
    else:
        page = page.replace("</ol>\n</main>", "</ol>\n" + new + "\n</main>", 1)
    if "--check" in sys.argv:
        sys.exit(0 if PAGE.read_text(encoding="utf-8") == page else 1)
    PAGE.write_text(page, encoding="utf-8")
    print(f"{len(items)} community launches from {len({i['user'] for i in items})} makers")


if __name__ == "__main__":
    main()
