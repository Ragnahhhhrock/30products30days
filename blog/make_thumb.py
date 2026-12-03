#!/usr/bin/env python3
"""Make the designed profile-image thumbnail for a launch post (never a screenshot).

<<<<<<< HEAD
  python3 blog/make_thumb.py blog/posts/day-NN-name.md [--by "Member name"]
  python3 blog/make_thumb.py --day N --title "Product" [--by "Member name"] --out file.webp   (no post, e.g. MCP launches)
=======
  python3 blog/make_thumb.py blog/posts/day-NN-name.md
>>>>>>> be1b5ab (Add West Tech Fest satellite event banner to homepage)

Needs launch-icons/day-NN.svg (the product's 160x160 icon: design-system colours, 5px Midnight
outlines, one simple glyph). Draw that first. Composes a 640x400 design-system card: Launch yellow
ground, icon in a 3px-outlined frame with hard shadow, day label and product name in Bricolage
Grotesque 800. Saves blog/img/<stem>-thumb.webp and sets `thumb:` in the post front matter.
Needs rsvg-convert and Pillow.
"""
import pathlib, re, subprocess, sys, io
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent; REPO = ROOT.parent
<<<<<<< HEAD
import argparse
ap = argparse.ArgumentParser(); ap.add_argument("post", nargs="?"); ap.add_argument("--day", type=int); ap.add_argument("--title")
ap.add_argument("--by", default="Malcolm Gordon"); ap.add_argument("--out"); a = ap.parse_args()
if a.post:
    post = pathlib.Path(a.post); text = post.read_text(encoding="utf-8")
    day = int(re.search(r"^day:\s*(\d+)", text, re.M).group(1))
    title = re.search(r"^title:\s*(.+)$", text, re.M).group(1).strip()
else:
    post, text, day, title = None, "", a.day, a.title
=======
post = pathlib.Path(sys.argv[1]); text = post.read_text(encoding="utf-8")
day = int(re.search(r"^day:\s*(\d+)", text, re.M).group(1))
title = re.search(r"^title:\s*(.+)$", text, re.M).group(1).strip()
>>>>>>> be1b5ab (Add West Tech Fest satellite event banner to homepage)
icon_svg = REPO / "launch-icons" / f"day-{day:02d}.svg"
if not icon_svg.exists(): sys.exit(f"Draw {icon_svg} first (160x160 SVG, design-system colours).")
INK, YELLOW, W, H = "#0F1B3D", "#FFD21F", 640, 400
S = 2  # supersample
F = REPO / "design-system" / "fonts"
font = lambda f, s: ImageFont.truetype(str(F / f), s * S)
png = subprocess.run(["rsvg-convert", "-w", str(240 * S), "-h", str(240 * S), str(icon_svg)], capture_output=True, check=True).stdout
icon = Image.open(io.BytesIO(png)).convert("RGBA")
im = Image.new("RGB", (W * S, H * S), YELLOW); d = ImageDraw.Draw(im)
# icon frame with hard shadow, bottom-right
x, y, fs = 40, 80, 240
d.rounded_rectangle([(x + 8) * S, (y + 8) * S, (x + fs + 8) * S, (y + fs + 8) * S], 28 * S, fill=INK)
mask = Image.new("L", icon.size, 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, icon.size[0] - 1, icon.size[1] - 1], 28 * S, fill=255)
im.paste(icon, (x * S, y * S), mask)
d.rounded_rectangle([x * S, y * S, (x + fs) * S, (y + fs) * S], 28 * S, outline=INK, width=3 * S)
# day label + product name (wrapped)
tx = 320; d.text((tx * S, 84 * S), f"DAY {day:02d}", font=font("DMSans-Bold.ttf", 22), fill=INK)
words, lines, cur, fnt = title.split(), [], "", font("BricolageGrotesque-ExtraBold.ttf", 46)
for w in words:
    t = (cur + " " + w).strip()
    if d.textlength(t, font=fnt) <= (W - tx - 24) * S: cur = t
    else: lines.append(cur); cur = w
lines.append(cur)
for i, l in enumerate(lines[:4]): d.text((tx * S, (120 + i * 54) * S), l, font=fnt, fill=INK)
<<<<<<< HEAD
d.text((tx * S, 318 * S), "SUBMITTED BY", font=font("DMSans-Bold.ttf", 13), fill=INK)
d.text((tx * S, 336 * S), a.by, font=font("BricolageGrotesque-ExtraBold.ttf", 24), fill=INK)
out = pathlib.Path(a.out) if a.out else ROOT / "img" / f"{post.stem}-thumb.webp"
im.resize((W, H), Image.LANCZOS).save(out, "WEBP", quality=88)
if post and not re.search(r"^thumb:", text, re.M):
=======
d.text((tx * S, 336 * S), "30 PRODUCTS 30 DAYS", font=font("DMSans-Bold.ttf", 15), fill=INK)
out = ROOT / "img" / f"{post.stem}-thumb.webp"
im.resize((W, H), Image.LANCZOS).save(out, "WEBP", quality=88)
if not re.search(r"^thumb:", text, re.M):
>>>>>>> be1b5ab (Add West Tech Fest satellite event banner to homepage)
    post.write_text(text.replace("\n---\n", f"\nthumb: /blog/img/{out.name}\n---\n", 1), encoding="utf-8")
print(out.name)
# day -> thumbnail map, used by the homepage "Latest posts" feed
import json
tm = {}
for f in sorted((ROOT / "posts").glob("day-*.md")):
    t = f.read_text(encoding="utf-8")
    dd, th = re.search(r"^day:\s*(\d+)", t, re.M), re.search(r"^thumb:\s*(\S+)", t, re.M)
    if dd and th and int(dd.group(1)) > 0: tm[str(int(dd.group(1)))] = th.group(1)
(ROOT / "img" / "thumbs.json").write_text(json.dumps(tm, indent=1) + "\n", encoding="utf-8")
