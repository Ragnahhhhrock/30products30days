#!/usr/bin/env python3
"""Make the launch post image for a launch post whose product has NO Open Graph image (rule 7 Dec 2026).

Use the product's og:image first (see LAUNCH_WORKFLOW.md step 1). Only when there is none, this screenshots the homepage
and crops it to Open Graph proportions (1200x630, saved at 1600x840), for the launch blog post ONLY. Never a thumbnail:
no screenshot or thumbnail goes on the home page, in the digest email or in social images (those use the icon tile).

  python3 blog/make_images.py blog/posts/day-NN-name.md [--from-screenshot]

Screenshots the product's homepage (front matter `link`) at 1200x630 (scaled to 1600x840) and saves:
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
        pg = b.new_page(viewport={"width": 1200, "height": 630}, device_scale_factor=1600 / 1200)
        pg.goto(link, wait_until="networkidle", timeout=45000); pg.wait_for_timeout(1500)
        pg.screenshot(path=str(shot.with_suffix(".png"))); b.close()
    Image.open(shot.with_suffix(".png")).convert("RGB").resize((1600, 840)).save(shot, "WEBP", quality=82)
    shot.with_suffix(".png").unlink()


add = [f"{k}: /blog/img/{f.name}" for k, f in (("image", shot),) if not re.search(rf"^{k}:", text, re.M)]
if add: post.write_text(text.replace("\n---\n", "\n" + "\n".join(add) + "\n---\n", 1), encoding="utf-8")
print(f"{shot.name} {Image.open(shot).size}")
