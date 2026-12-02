#!/usr/bin/env python3
"""Rebuild the advent calendar doors: one door per day, holding every launch made that day.

  python3 advent/build_advent.py            # fetch, make thumbnails, rewrite the doors in advent/index.html
  python3 advent/build_advent.py --check    # exit 1 if advent/index.html would change

Reads the public participants API (the data behind /community/): the organiser's launches and every other
maker's. Each launch becomes a card inside that day's door: its image (320x200 webp in advent/thumbs/launches/)
linked to the product's own URL, the product name, the maker and a "Read the post" link. A day with no launch
stays a locked door. Door markup, tear-open script and hero counter are otherwise unchanged.
Run by .github/workflows/advent-daily.yml at 00:05 Perth, so each day's launches are compiled once it has ended.
Do not hand-edit the doors; edit this script.
"""
import datetime, html, io, json, pathlib, re, sys, urllib.request

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
from PIL import Image

SITE = "https://30products30days.com"
API = "https://30p30d-participants.malgordonperth.workers.dev"
OWNER = "malgordon"
START = datetime.date(2026, 11, 28)
PAGE = HERE / "index.html"
THUMBS = HERE / "thumbs" / "launches"
esc = lambda s: html.escape(str(s or ""), quote=True)
STAR = "M100 6 L104 18 L116 22 L104 26 L100 38 L96 26 L84 22 L96 18 Z"


def get(path, raw=False):
    req = urllib.request.Request(API + path, headers={"Origin": SITE, "User-Agent": "30products30days-advent/1.0"})
    with urllib.request.urlopen(req, timeout=30) as r:  # the API only answers requests from the site's origin
        return r.read() if raw else json.load(r)


def safe_url(u):
    return u if isinstance(u, str) and u.startswith(("https://", "http://")) else ""


def blog_slugs():
    return {int(p.name[4:6]): p.stem for p in sorted((ROOT / "blog" / "posts").glob("day-*.md")) if p.name[4:6] != "00"}


def collect():
    slugs, items = blog_slugs(), []
    for p in get("/api/public/participants")["participants"]:
        if not p.get("shipped"):
            continue
        d = get("/api/public/u/" + p["username"])
        for e in d["entries"]:
            day = e["day"]
            post = (f"/blog/{slugs[day]}/" if p["username"] == OWNER and day in slugs
                    else f"/u/{p['username']}/day-{day:02d}/")
            items.append({"user": p["username"], "maker": d["profile"]["display_name"], "post": post, **e})
    return sorted(items, key=lambda i: (i["day"], i["user"] != OWNER, i["product_name"].lower(), i["user"]))


def thumb(i):
    """Launch image -> 320x200 webp. Returns its site path, or '' if the launch has no image."""
    if not i.get("image"):
        return ""
    THUMBS.mkdir(parents=True, exist_ok=True)
    dest = THUMBS / f"{i['user']}-day-{i['day']:02d}.webp"
    im = Image.open(io.BytesIO(get(i["image"], raw=True))).convert("RGB")
    w, h = im.size  # cover-crop to 8:5
    if w / h > 1.6:
        nw = int(h * 1.6); im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    else:
        im = im.crop((0, 0, w, int(w / 1.6)))
    im.resize((320, 200), Image.LANCZOS).save(dest, "WEBP", quality=80)
    return "/" + str(dest.relative_to(ROOT))


def badge(day):
    n = f"{day:02d}"
    return (f'<svg class="l30-badge" width="56" height="56" viewBox="0 0 120 120" role="img" aria-label="Day {n}">'
            f'<circle cx="54" cy="58" r="46" fill="#0F1B3D"/><circle cx="48" cy="52" r="46" fill="#FFD21F" stroke="#0F1B3D" stroke-width="5"/>'
            f'<text x="48" y="68" text-anchor="middle" font-family="var(--font-display)" font-weight="800" font-size="50" letter-spacing="-3" fill="#0F1B3D">{n}</text>'
            f'<path d="{STAR}" fill="#FF6F91" stroke="#0F1B3D" stroke-width="3" stroke-linejoin="round"/></svg>')


def launch_card(i, src):
    n, name, url = f"{i['day']:02d}", i["product_name"], safe_url(i.get("product_url"))
    img = f'<img src="{esc(src)}" alt="Day {n}: {esc(name)}" width="320" height="200" loading="lazy">' if src else ""
    media = (f'<a class="door__thumb" href="{esc(url)}" target="_blank" rel="noopener" aria-label="Open Day {n}: {esc(name)}">{img}</a>'
             if url and img else (f'<span class="door__thumb">{img}</span>' if img else ""))
    return (f'<li class="launch">{media}<h2>{esc(name)}</h2><p class="launch__by">by {esc(i["maker"])}</p>'
            f'<a class="launch__post" href="{esc(i["post"])}">Read the post</a></li>')


def door(day, launches, srcs):
    date = START + datetime.timedelta(days=day - 1)
    label, n = f"{date.day} {date.strftime('%b')}", f"{day:02d}"
    colour = "pink" if day % 2 else "blue"
    inside = ""
    if launches:
        inside = ('<div class="door__inside" inert aria-hidden="true">'
                  f'<p class="label door__count">{len(launches)} launch{"" if len(launches) == 1 else "es"}</p><ul class="launches">'
                  + "".join(launch_card(i, srcs[(i["user"], day)]) for i in launches) + "</ul></div>")
    else:
        inside = '<div class="door__inside" aria-hidden="true"></div>'
    half = f'<span class="half__in">{badge(day)}<span class="door__date">{label}</span><span class="door__hint">Day {n}</span></span>'
    return (f'<li class="door door--{colour} door--locked{" door--multi" if launches else ""}" data-day="{day}" '
            f'data-date="{date.isoformat()}" data-label="{label}" data-post="{1 if launches else 0}">'
            f'<span class="today-tag" hidden>Today</span>{inside}'
            f'<button type="button" class="door__cover" disabled aria-disabled="true" aria-label="Day {n}, {label}, not open yet">'
            f'<span class="half half--l">{half}</span><span class="half half--r" aria-hidden="true">{half}</span></button></li>')


def main():
    items = collect()
    srcs = {(i["user"], i["day"]): thumb(i) for i in items}
    doors = "".join(door(d, [i for i in items if i["day"] == d], srcs) for d in range(1, 31))
    days = len({i["day"] for i in items})
    page = old = PAGE.read_text(encoding="utf-8")
    page = re.sub(r'<ol class="doors"[^>]*>.*?</ol>', lambda m: f'<ol class="doors" aria-label="Advent calendar">{doors}</ol>', page, count=1, flags=re.S)
    plural = "launch" if len(items) == 1 else "launches"
    page = re.sub(r'<div class="l30-progress" role="progressbar".*?</div></div></div>',
                  lambda m: (f'<div class="l30-progress" role="progressbar" aria-valuemin="0" aria-valuemax="30" aria-valuenow="{days}" aria-label="{days} of 30 days shipped, {len(items)} {plural}">\n'
                             f'<div class="l30-progress__label">{days} OF 30 DAYS SHIPPED &middot; {len(items)} {plural.upper()}</div>\n'
                             f'<div class="l30-progress__track"><div class="l30-progress__fill" style="width:{days / 30 * 100:.1f}%"></div></div></div>'),
                  page, count=1, flags=re.S)
    if "--check" in sys.argv:
        sys.exit(0 if page == old else 1)
    PAGE.write_text(page, encoding="utf-8")
    print(f"{len(items)} launches on {days} days from {len({i['user'] for i in items})} makers")


if __name__ == "__main__":
    main()
