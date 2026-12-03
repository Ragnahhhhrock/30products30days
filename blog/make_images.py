#!/usr/bin/env python3
"""Make the product screenshot (post hero image) for a launch post.

THUMBNAILS ARE NOT MADE HERE: they are designed profile images, never screenshots. Use blog/make_thumb.py.

  python3 blog/make_images.py blog/posts/day-NN-name.md [--from-screenshot]

Screenshots the product's homepage (front matter `link`) at 1600x1000 and saves:
  blog/img/day-NN-name.webp        screenshot, shown at the top of the post (`image`)
Then adds `image:` to the post's front matter if missing.
Needs playwright (pip) and Chrome/Chromium; no other dependencies.
"""
import pathlib, re, sys
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent
args = [a for a in sys.argv[1:] if not a.startswith("--")]
if not args: sys.exit(__doc__)
post = pathlib.Path(args[0]); text = post.read_text(encoding="utf-8")
link = re.search(r"^link:\s*(\S+)", text, re.M).group(1)
stem = post.stem
shot = ROOT / "img" / f"{stem}.webp"
shot.parent.mkdir(exist_ok=True)

if True:
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        try: b = p.chromium.launch()
        except Exception: b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = b.new_page(viewport={"width": 1600, "height": 1000})
        pg.goto(link, wait_until="networkidle", timeout=45000); pg.wait_for_timeout(1500)
        pg.screenshot(path=str(shot.with_suffix(".png"))); b.close()
    Image.open(shot.with_suffix(".png")).convert("RGB").save(shot, "WEBP", quality=82)
    shot.with_suffix(".png").unlink()


add = [f"{k}: /blog/img/{f.name}" for k, f in (("image", shot),) if not re.search(rf"^{k}:", text, re.M)]
if add: post.write_text(text.replace("\n---\n", "\n" + "\n".join(add) + "\n---\n", 1), encoding="utf-8")
# day -> thumbnail map, used by the homepage "Latest posts" feed (organiser's own launches)
import json
tm = {}
for f in sorted((ROOT / "posts").glob("day-*.md")):
    t = f.read_text(encoding="utf-8")
    d, th = re.search(r"^day:\s*(\d+)", t, re.M), re.search(r"^thumb:\s*(\S+)", t, re.M)
    if d and th and int(d.group(1)) > 0: tm[str(int(d.group(1)))] = th.group(1)
(ROOT / "img" / "thumbs.json").write_text(json.dumps(tm, indent=1) + "\n", encoding="utf-8")
print(f"{shot.name} {Image.open(shot).size}")
