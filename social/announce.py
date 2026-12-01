#!/usr/bin/env python3
"""Render the images for an announcement post (no day counter, no progress bar).

  python3 social/announce.py blog/posts/day-00-name.md

Writes social/out/<slug>.png (1080x1080, Instagram and Facebook) and
social/out/<slug>-linkedin.png (1200x628). Captions live in social/announce/<slug>.json
and are posted by social/post.py. Same design tokens as social/render.py.
"""
import html, os, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from launchpost import parse

ROOT = pathlib.Path(__file__).resolve().parent.parent
FONTS = (ROOT / "design-system" / "fonts").as_uri()
E = html.escape

CSS = """@font-face{font-family:"Bricolage Grotesque";font-weight:800;src:url(%(f)s/BricolageGrotesque-ExtraBold.ttf)}
@font-face{font-family:"DM Sans";font-weight:400;src:url(%(f)s/DMSans-Regular.ttf)}
@font-face{font-family:"DM Sans";font-weight:700;src:url(%(f)s/DMSans-Bold.ttf)}
*{box-sizing:border-box;margin:0}
body{background:#F2F5FA;font-family:"DM Sans",Arial,sans-serif;color:#0F1B3D;position:relative;overflow:hidden}
.card{position:absolute;background:#FFFFFF;border:3px solid #0F1B3D;overflow:hidden;display:flex;flex-direction:column}
.head{display:flex;align-items:center;background:#FF6F91;border-bottom:3px solid #0F1B3D}
.type{background:#FFFFFF;border:2px solid #0F1B3D;border-radius:999px;font:700 12px/1.2 "DM Sans",Arial,sans-serif;padding:4px 12px}
.name{font:800 20px/1 "Bricolage Grotesque",Arial,sans-serif;letter-spacing:-.5px}
.body{flex:1;display:flex;flex-direction:column;min-height:0}
h1{font-family:"Bricolage Grotesque",Arial,sans-serif;font-weight:800}
p{font-family:"DM Sans",Arial,sans-serif;font-weight:400}
.foot{display:flex;align-items:center;justify-content:space-between;border-top:3px solid #0F1B3D;background:#FFD21F}
.price{font-family:"Bricolage Grotesque",Arial,sans-serif;font-weight:800}
.url{font-family:"DM Sans",Arial,sans-serif;font-weight:700}
"""

def page(m, kind):
    if kind == "square":
        w, h = 540, 540
        card = "left:24px;top:24px;width:482px;height:482px;border-radius:28px;box-shadow:10px 10px 0 0 #0F1B3D"
        css = (".head{padding:14px 20px;gap:12px}.body{padding:28px 24px;gap:14px}"
               "h1{font-size:50px;line-height:1;letter-spacing:-2px}p{font-size:21px;line-height:1.5}"
               ".foot{padding:14px 24px}.price{font-size:30px}.url{font-size:15px}")
    else:
        w, h = 600, 314
        card = "left:20px;top:18px;width:556px;height:270px;border-radius:28px;box-shadow:8px 8px 0 0 #0F1B3D"
        css = (".head{padding:8px 20px;gap:12px}.body{padding:14px 24px;gap:8px}"
               "h1{font-size:34px;line-height:1;letter-spacing:-1.5px}p{font-size:16px;line-height:1.5}"
               ".foot{padding:10px 24px}.price{font-size:22px}.url{font-size:13px}")
    return (f'<!doctype html><html lang="en"><meta charset="utf-8"><style>{CSS % {"f": FONTS}}'
            f'body{{width:{w}px;height:{h}px}}.card{{{card}}}{css}</style><body><div class="card">'
            f'<div class="head"><span class="name">30 Products 30 Days</span><span class="type" style="margin-left:auto">{E(m["type"])}</span></div>'
            f'<div class="body"><h1>{E(m["title"])}</h1><p>{E(m["summary"])}</p></div>'
            f'<div class="foot"><span class="price">{E(m["price"])}</span><span class="url">30products30days.com</span></div>'
            f'</div></body></html>')

def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    m = parse(sys.argv[1])
    out = ROOT / "social" / "out"
    out.mkdir(parents=True, exist_ok=True)
    from playwright.sync_api import sync_playwright
    jobs = (("square", out / f"{m['slug']}.png", {"width": 540, "height": 540}),
            ("landscape", out / f"{m['slug']}-linkedin.png", {"width": 600, "height": 314}))
    with sync_playwright() as p:
        kw = {"executable_path": os.environ["CHROME_PATH"]} if os.environ.get("CHROME_PATH") else {}
        b = p.chromium.launch(args=["--allow-file-access-from-files"], **kw)
        for kind, path, size in jobs:
            tmp = path.with_suffix(".html")
            tmp.write_text(page(m, kind), encoding="utf-8")
            pg = b.new_page(viewport=size, device_scale_factor=2)
            pg.goto(tmp.as_uri())
            pg.evaluate("document.fonts.ready")
            pg.wait_for_timeout(300)
            pg.screenshot(path=str(path))
            tmp.unlink()
            print(path)
        b.close()

if __name__ == "__main__":
    main()
