#!/usr/bin/env python3
"""Render the "What's next" social images (30 Dec 2026): square.jpg, wide.jpg, story.jpg. python3 social/whats-next/build.py"""
import pathlib
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parent.parent
F = (ROOT / "design-system/fonts").as_uri(); PHOTO = (ROOT / "wrap-up/media/makers.webp").as_uri(); BADGE = (ROOT / "brand/logos/launch-badge.svg").as_uri()
SITES = [("Marcus Holmes", "marcusholmes.me"), ("Michael Williams", "thatmichaelguy.github.io/profile"), ("Mal Gordon", "malgordon.com")]
CSS = f"""@font-face{{font-family:B;font-weight:800;src:url({F}/BricolageGrotesque-ExtraBold.ttf)}}@font-face{{font-family:D;font-weight:500;src:url({F}/DMSans-Medium.ttf)}}@font-face{{font-family:D;font-weight:700;src:url({F}/DMSans-Bold.ttf)}}
*{{box-sizing:border-box;margin:0}}body{{background:#4B5BFF;color:#fff;font:500 28px/1.35 D;overflow:hidden}}
.c{{width:100vw;height:100vh;display:flex;flex-direction:column;justify-content:center}}
.tag{{align-self:flex-start;background:#FFD21F;color:#0F1B3D;border:3px solid #0F1B3D;border-radius:999px;font:700 24px/1 D;letter-spacing:2px;padding:12px 24px}}
h1{{font:800 72px/1 B;letter-spacing:-.03em}}
.ph{{background:url({PHOTO}) 60% 40%/cover;border:5px solid #0F1B3D;border-radius:28px;box-shadow:10px 10px 0 0 #0F1B3D}}
.s{{display:flex;flex-direction:column;gap:16px}}.s div{{background:#fff;color:#0F1B3D;border:4px solid #0F1B3D;border-radius:20px;box-shadow:6px 6px 0 0 #0F1B3D;padding:12px 24px}}
.s b{{display:block;font:800 30px/1.15 B}}.s span{{display:block;color:#33415F;font-size:24px}}
.f{{display:flex;align-items:center;gap:14px;font:700 26px/1 D}}.f img{{width:52px}}"""
TAG = '<span class="tag">WHAT’S NEXT</span>'; H = "<h1>The challenge is over.<br>The launches aren’t.</h1>"; PH = '<div class="ph"></div>'
S = '<div class="s">' + "".join(f"<div><b>{n}</b><span>{u}</span></div>" for n, u in SITES) + "</div>"
FT = f'<div class="f"><img src="{BADGE}">30products30days.com</div>'
LAY = {
 "square": (1080, 1080, ".c{padding:52px 60px;gap:26px}.ph{height:430px}.s{flex-direction:row;gap:18px}.s div{flex:1 1 auto;padding:14px 18px}.s b{font-size:27px}.s span{font-size:19px}.top{display:flex;justify-content:space-between;align-items:center}h1{font-size:76px}",
            f'<div class="c"><div class="top">{TAG}{FT}</div>{H}{PH}<p>Follow the makers for new launches:</p>{S}</div>'),
 "wide": (1200, 628, ".c{display:grid;grid-template-columns:540px 1fr;gap:44px;padding:40px 52px 40px 48px;align-items:center}.l{display:flex;flex-direction:column;gap:26px}.ph{height:400px;background-position:32% 40%}.tag{font-size:19px;padding:10px 20px}h1{font-size:50px}.r{display:flex;flex-direction:column;gap:18px}.s{gap:14px}.s div{padding:10px 20px}.s b{font-size:25px}.s span{font-size:20px}.f{font-size:23px}.f img{width:44px}",
          f'<div class="c"><div class="l">{PH}{FT}</div><div class="r">{TAG}{H}{S}</div></div>'),
 "story": (1080, 1920, ".c{padding:230px 72px 300px;gap:38px}.ph{height:530px}h1{font-size:92px}.tag{font-size:28px}.s{gap:20px}.s div{padding:16px 28px}.s b{font-size:36px}.s span{font-size:28px}p{font-size:34px}.f{font-size:32px}",
           f'<div class="c">{TAG}{H}{PH}<p>Follow the makers for new launches:</p>{S}{FT}</div>')}
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome")
    for n, (w, h, css, html) in LAY.items():
        g = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=2 if n == "wide" else 1)
        t = HERE / "_t.html"; t.write_text(f'<meta charset="utf-8"><style>{CSS}{css}</style>{html}', encoding="utf-8"); g.goto(t.as_uri()); g.evaluate("document.fonts.ready"); g.wait_for_timeout(300)
        print(n, g.evaluate("[document.querySelector('.c').scrollHeight,innerHeight,document.querySelector('.c').scrollWidth,innerWidth]"))
        g.screenshot(path=str(HERE / f"{n}.jpg"), type="jpeg", quality=92); t.unlink()
