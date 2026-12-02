#!/usr/bin/env python3
"""Make the product screenshot and list thumbnail for a launch post.

  python3 blog/make_images.py blog/posts/day-NN-name.md [--from-screenshot]

Screenshots the product's homepage (front matter `link`) at 1600x1000 and saves:
  blog/img/day-NN-name.webp        screenshot, shown at the top of the post (`image`)
  blog/img/day-NN-name-thumb.webp  640x400 thumbnail, shown in the blog list in place of the summary text (`thumb`)
Also rewrites blog/img/thumbs.json (day -> thumbnail, for the homepage feed).
Then adds `image:` and `thumb:` to the post's front matter if missing.
--from-screenshot skips the browser and rebuilds the thumbnail from the existing screenshot.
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
shot, thumb = ROOT / "img" / f"{stem}.webp", ROOT / "img" / f"{stem}-thumb.webp"
shot.parent.mkdir(exist_ok=True)

if "--from-screenshot" not in sys.argv:
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        try: b = p.chromium.launch()
        except Exception: b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = b.new_page(viewport={"width": 1600, "height": 1000})
        pg.goto(link, wait_until="networkidle", timeout=45000); pg.wait_for_timeout(1500)
        pg.screenshot(path=str(shot.with_suffix(".png"))); b.close()
    Image.open(shot.with_suffix(".png")).convert("RGB").save(shot, "WEBP", quality=82)
    shot.with_suffix(".png").unlink()

im = Image.open(shot).convert("RGB")
im.resize((640, 400), Image.LANCZOS).save(thumb, "WEBP", quality=80)

add = [f"{k}: /blog/img/{f.name}" for k, f in (("image", shot), ("thumb", thumb)) if not re.search(rf"^{k}:", text, re.M)]
if add: post.write_text(text.replace("\n---\n", "\n" + "\n".join(add) + "\n---\n", 1), encoding="utf-8")
# day -> thumbnail map, used by the homepage "Latest posts" feed (organiser's own launches)
import json
tm = {}
for f in sorted((ROOT / "posts").glob("day-*.md")):
    t = f.read_text(encoding="utf-8")
    d, th = re.search(r"^day:\s*(\d+)", t, re.M), re.search(r"^thumb:\s*(\S+)", t, re.M)
    if d and th and int(d.group(1)) > 0: tm[str(int(d.group(1)))] = th.group(1)
(ROOT / "img" / "thumbs.json").write_text(json.dumps(tm, indent=1) + "\n", encoding="utf-8")
print(f"{shot.name} {Image.open(shot).size}, {thumb.name} {Image.open(thumb).size}")
