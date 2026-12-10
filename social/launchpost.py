"""Shared helpers for the launch social posts (front matter + caption)."""
import pathlib, re, sys

def parse(path):
    t = pathlib.Path(path).read_text(encoding="utf-8")
    m = re.match(r"---\n(.*?)\n---\n", t, re.S)
    if not m:
        sys.exit(f"{path}: missing front matter")
    meta = {}
    for line in m.group(1).splitlines():
        if ":" in line:
            k, v = line.split(":", 1)
            meta[k.strip()] = v.strip()
    for k in ("day", "title", "type", "summary", "price", "link"):
        if not meta.get(k):
            sys.exit(f"{path}: front matter '{k}' is empty")
    meta["day"] = int(meta["day"])
    meta["slug"] = pathlib.Path(path).stem
    return meta

SITE = "https://30products30days.com"

def blog_url(meta):
    return f"{SITE}/blog/{meta['slug']}/"

def day_label(meta):
    """"Day NN of 30", every day including the last (e.g. "Day 01 of 30", "Day 30 of 30")."""
    return f"Day {meta['day']:02d} of 30"

COMMUNITY = f"{SITE}/community/"

def caption(meta, platform):
    """Daily caption in the design-system voice. With more than one launch that day (meta["items"], from
    community.py) it lists every product with a link to its launch post; otherwise it is the single-product
    caption ending with this launch's blog post link. Instagram captions are not clickable, so links are
    shown without https://."""
    n = meta["day"]
    items = meta.get("items") or []
    strip = (lambda u: u.replace("https://", "")) if platform == "instagram" else (lambda u: u)
    if len(items) > 1:
        lines = [f"{day_label(meta)}: {len(items)} products launched today."]
        lines += [f"• {i['name']}, by {i['maker']}. {i['price']}. {strip(i['url'])}" for i in items]
        lines += [f"Everyone taking part: {strip(COMMUNITY)}", f"{n} of 30 shipped.", "#30products30days"]
        return "\n".join(lines)
    link = strip(meta.get("link") or "")   # rule 10 Dec 2026: product link, never the launch blog post
    head = f"{day_label(meta)}: {meta['title']}."
    return (f"{head}\n"
            f"{meta['summary']}\n"
            f"{meta['price']}. Try it: {link}\n"
            f"{n} of 30 shipped.\n"
            f"#30products30days")

def alt_text(meta):
    n = meta["day"]
    items = meta.get("items") or []
    if len(items) > 1:
        names = "; ".join(f"{i['name']} by {i['maker']}, {i['price'].lower()}" for i in items)
        return (f"Card for {day_label(meta)} listing {len(items)} products launched today: {names}. "
                f"Progress bar showing {n} of 30 shipped.")
    return (f"Product card for {day_label(meta)}, {meta['title']}, {meta['type'].lower()}, "
            f"{meta['price']}. Progress bar showing {n} of 30 shipped.")
