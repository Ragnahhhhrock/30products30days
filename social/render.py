#!/usr/bin/env python3
"""Render the square (1080x1080) social image for a launch post.

  python3 social/render.py blog/posts/day-07-name.md [out.png]            square 1080x1080 (Instagram, Facebook)
  python3 social/render.py blog/posts/day-07-name.md [out.png] --linkedin   landscape 1200x628 (LinkedIn)
  python3 social/render.py blog/posts/day-07-name.md [out.png] --x          16:9 1200x675 (X)
  python3 social/render.py blog/posts/day-07-name.md [out.png] --story      9:16 1080x1920 (Instagram story, Facebook story)

When other participants also launched that day (social/community.py), the image lists every product\ninstead of just this post's.

Built only from design-system tokens: ink outlines (3px), hard bottom-right
shadow, Bricolage Grotesque 800 + DM Sans, DayBadge with only the number swapped.
Set CHROME_PATH to use a local Chrome instead of Playwright's Chromium.
"""
import html, os, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from launchpost import parse, day_label
from community import launches

ROOT = pathlib.Path(__file__).resolve().parent.parent
FONTS = (ROOT / "design-system" / "fonts").as_uri()
STAR = "M100 6 L104 18 L116 22 L104 26 L100 38 L96 26 L84 22 L96 18 Z"  # from DayBadge
E = html.escape


def row(i, m):
    """One row of a multi-product card: each product shows its icon tile (thumb_uri holds the tile; never a screenshot or thumbnail)."""
    t = f'<img class="rt" alt="" src="{i["thumb_uri"]}">' if i.get("thumb_uri") else ""
    txt = f'<div class="name">{E(i["name"])}</div><div class="sub">by {E(i["maker"])} \u00b7 {E(i["price"])}</div>'
    return f'<div class="row has-t"><div class="rtxt">{txt}</div>{t}</div>' if t else f'<div class="row">{txt}</div>'

def shot(m, cls="shot"):
    """The product's icon tile (launch-icons/day-NN.svg via data/launch-icons.json) as an inline image, or "" if none.
    Rule 7 Dec 2026: no screenshots or thumbnails in social images; the name stays for the callers below."""
    import base64, json
    key = f"malgordon/{m['day']}"
    mp = ROOT / "data" / "launch-icons.json"
    f = json.loads(mp.read_text()).get(key) if mp.exists() else None
    f = ROOT / f.lstrip("/") if f else None
    if not f or not f.exists():
        return ""
    return f'<img class="{cls}" alt="" src="data:image/svg+xml;base64,{base64.b64encode(f.read_bytes()).decode()}" style="object-fit:contain;object-position:center">'


def page(m):
    n = m["day"]
    day = f"{n:02d}"
    title = m["title"]
    tsize = 56 if len(title) <= 16 else 44 if len(title) <= 30 else 32
    pct = round(n / 30 * 100)
    return f"""<!doctype html><html lang="en"><meta charset="utf-8"><style>
@font-face{{font-family:"Bricolage Grotesque";font-weight:800;src:url({FONTS}/BricolageGrotesque-ExtraBold.ttf)}}
@font-face{{font-family:"DM Sans";font-weight:400;src:url({FONTS}/DMSans-Regular.ttf)}}
@font-face{{font-family:"DM Sans";font-weight:700;src:url({FONTS}/DMSans-Bold.ttf)}}
*{{box-sizing:border-box;margin:0}}
body{{width:540px;height:540px;background:#F2F5FA;font-family:"DM Sans",Arial,sans-serif;color:#0F1B3D;position:relative;overflow:hidden}}
.card{{position:absolute;left:24px;top:24px;width:482px;height:482px;background:#FFFFFF;border:3px solid #0F1B3D;border-radius:28px;box-shadow:10px 10px 0 0 #0F1B3D;overflow:hidden;display:flex;flex-direction:column}}
.head{{display:flex;align-items:center;gap:12px;padding:12px 20px;background:#FF6F91;border-bottom:3px solid #0F1B3D}}
.day{{font:800 22px/1 "Bricolage Grotesque",Arial,sans-serif;letter-spacing:-.5px}}
.type{{margin-left:auto;background:#FFFFFF;border:2px solid #0F1B3D;border-radius:999px;padding:4px 12px;font:700 12px/1.2 "DM Sans",Arial,sans-serif}}
.body{{flex:1;padding:24px;display:flex;flex-direction:column;gap:12px}}
h1{{font:800 {tsize}px/1 "Bricolage Grotesque",Arial,sans-serif;letter-spacing:-2px}}
p{{font:400 20px/1.55 "DM Sans",Arial,sans-serif;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}}
.price{{margin-top:auto;font:800 32px/1.1 "Bricolage Grotesque",Arial,sans-serif;letter-spacing:-1px}}
.foot{{padding:14px 24px 18px;border-top:3px solid #0F1B3D;background:#FFFFFF}}
.label{{font:700 13px/1.3 "DM Sans",Arial,sans-serif;letter-spacing:2px;text-transform:uppercase;margin-bottom:8px}}
.track{{height:16px;border:3px solid #0F1B3D;border-radius:999px;background:#FFFFFF;overflow:hidden}}
.fill{{height:100%;width:{pct}%;background:#FFD21F;border-right:3px solid #0F1B3D}}
.shot{{flex:1 1 0;height:0;width:100%;border:3px solid #0F1B3D;border-radius:12px;object-fit:cover;object-position:top;min-height:0;display:block}}
</style><body><div class="card">
<div class="head"><svg width="56" height="56" viewBox="0 0 120 120" role="img" aria-label="Day {day}"><circle cx="54" cy="58" r="46" fill="#0F1B3D"/><circle cx="48" cy="52" r="46" fill="#FFD21F" stroke="#0F1B3D" stroke-width="5"/><text x="48" y="68" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="800" font-size="50" letter-spacing="-3" fill="#0F1B3D">{day}</text><path d="{STAR}" fill="#FF6F91" stroke="#0F1B3D" stroke-width="3" stroke-linejoin="round"/></svg>
<span class="day">{E(day_label(m))}</span><span class="type">{E(m['type'])}</span></div>
<div class="body"><h1>{E(title)}</h1>{shot(m) or "<p>" + E(m['summary']) + "</p>"}<div class="price" style="{'margin-top:0' if shot(m) else ''}">{E(m['price'])}</div></div>
<div class="foot"><div class="label">{n} of 30 shipped</div><div class="track" role="progressbar" aria-valuemin="0" aria-valuemax="30" aria-valuenow="{n}"><div class="fill"></div></div></div>
</div></body></html>"""

def page_landscape(m):
    """1200x627 (LinkedIn) variant: same card, laid out wide. Viewport 600x314 at 2x."""
    n = m["day"]; day = f"{n:02d}"
    title = m["title"]
    tsize = 48 if len(title) <= 12 else 36 if len(title) <= 30 else 28
    pct = round(n / 30 * 100)
    return f"""<!doctype html><html lang="en"><meta charset="utf-8"><style>
@font-face{{font-family:"Bricolage Grotesque";font-weight:800;src:url({FONTS}/BricolageGrotesque-ExtraBold.ttf)}}
@font-face{{font-family:"DM Sans";font-weight:400;src:url({FONTS}/DMSans-Regular.ttf)}}
@font-face{{font-family:"DM Sans";font-weight:700;src:url({FONTS}/DMSans-Bold.ttf)}}
*{{box-sizing:border-box;margin:0}}
body{{width:600px;height:314px;background:#F2F5FA;font-family:"DM Sans",Arial,sans-serif;color:#0F1B3D;position:relative;overflow:hidden}}
.card{{position:absolute;left:20px;top:18px;width:556px;height:270px;background:#FFFFFF;border:3px solid #0F1B3D;border-radius:28px;box-shadow:8px 8px 0 0 #0F1B3D;overflow:hidden;display:flex;flex-direction:column}}
.head{{display:flex;align-items:center;gap:12px;padding:6px 20px;background:#FF6F91;border-bottom:3px solid #0F1B3D}}
.day{{font:800 22px/1 "Bricolage Grotesque",Arial,sans-serif;letter-spacing:-.5px}}
.type{{margin-left:auto;background:#FFFFFF;border:2px solid #0F1B3D;border-radius:999px;padding:4px 12px;font:700 12px/1.2 "DM Sans",Arial,sans-serif}}
.body{{flex:1;padding:14px 24px;display:flex;flex-direction:column;gap:8px;min-height:0}}
h1{{font:800 {tsize}px/1 "Bricolage Grotesque",Arial,sans-serif;letter-spacing:-1.5px}}
p{{font:400 16px/1.5 "DM Sans",Arial,sans-serif;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}}
.foot{{display:flex;align-items:center;gap:16px;padding:10px 24px;border-top:3px solid #0F1B3D;background:#FFFFFF}}
.label{{font:700 13px/1.3 "DM Sans",Arial,sans-serif;letter-spacing:2px;text-transform:uppercase;white-space:nowrap}}
.track{{flex:1;height:16px;border:3px solid #0F1B3D;border-radius:999px;background:#FFFFFF;overflow:hidden}}
.fill{{height:100%;width:{pct}%;background:#FFD21F;border-right:3px solid #0F1B3D}}
.price{{font:800 22px/1 "Bricolage Grotesque",Arial,sans-serif;letter-spacing:-.5px;white-space:nowrap}}
.body.has-shot{{flex-direction:row;gap:20px}}.body.has-shot .txt{{flex:1;display:flex;flex-direction:column;gap:8px;min-width:0}}
.shot{{height:100%;aspect-ratio:8/5;border:3px solid #0F1B3D;border-radius:12px;object-fit:cover;object-position:top;display:block;min-height:0}}
</style><body><div class="card">
<div class="head"><svg width="40" height="40" viewBox="0 0 120 120" role="img" aria-label="Day {day}"><circle cx="54" cy="58" r="46" fill="#0F1B3D"/><circle cx="48" cy="52" r="46" fill="#FFD21F" stroke="#0F1B3D" stroke-width="5"/><text x="48" y="68" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="800" font-size="50" letter-spacing="-3" fill="#0F1B3D">{day}</text><path d="{STAR}" fill="#FF6F91" stroke="#0F1B3D" stroke-width="3" stroke-linejoin="round"/></svg>
<span class="day">{E(day_label(m))}</span><span class="type">{E(m['type'])}</span></div>
<div class="body{' has-shot' if shot(m) else ''}"><div class="txt"><h1>{E(title)}</h1><p>{E(m['summary'])}</p></div>{shot(m)}</div>
<div class="foot"><div class="label">{n} of 30 shipped</div><div class="track" role="progressbar" aria-valuemin="0" aria-valuemax="30" aria-valuenow="{n}"><div class="fill"></div></div><div class="price">{E(m['price'])}</div></div>
</div></body></html>"""

def page_x(m):
    """1200x675 (X, 16:9) variant: same card on an 800x450 layout, rendered at 1.5x."""
    n = m["day"]; day = f"{n:02d}"
    title = m["title"]
    tsize = 64 if len(title) <= 12 else 52 if len(title) <= 30 else 40
    pct = round(n / 30 * 100)
    return f"""<!doctype html><html lang="en"><meta charset="utf-8"><style>
@font-face{{font-family:"Bricolage Grotesque";font-weight:800;src:url({FONTS}/BricolageGrotesque-ExtraBold.ttf)}}
@font-face{{font-family:"DM Sans";font-weight:400;src:url({FONTS}/DMSans-Regular.ttf)}}
@font-face{{font-family:"DM Sans";font-weight:700;src:url({FONTS}/DMSans-Bold.ttf)}}
*{{box-sizing:border-box;margin:0}}
body{{width:800px;height:450px;background:#F2F5FA;font-family:"DM Sans",Arial,sans-serif;color:#0F1B3D;position:relative;overflow:hidden}}
.card{{position:absolute;left:32px;top:28px;width:726px;height:386px;background:#FFFFFF;border:3px solid #0F1B3D;border-radius:28px;box-shadow:10px 10px 0 0 #0F1B3D;overflow:hidden;display:flex;flex-direction:column}}
.head{{display:flex;align-items:center;gap:14px;padding:10px 28px;background:#FF6F91;border-bottom:3px solid #0F1B3D}}
.day{{font:800 26px/1 "Bricolage Grotesque",Arial,sans-serif;letter-spacing:-.5px}}
.type{{margin-left:auto;background:#FFFFFF;border:2px solid #0F1B3D;border-radius:999px;padding:5px 14px;font:700 14px/1.2 "DM Sans",Arial,sans-serif}}
.body{{flex:1;padding:22px 28px;display:flex;flex-direction:column;gap:10px;min-height:0}}
h1{{font:800 {tsize}px/1 "Bricolage Grotesque",Arial,sans-serif;letter-spacing:-2px}}
p{{font:400 21px/1.5 "DM Sans",Arial,sans-serif;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}}
.price{{margin-top:auto;font:800 32px/1.1 "Bricolage Grotesque",Arial,sans-serif;letter-spacing:-1px}}
.foot{{display:flex;align-items:center;gap:18px;padding:14px 28px;border-top:3px solid #0F1B3D;background:#FFFFFF}}
.label{{font:700 13px/1.3 "DM Sans",Arial,sans-serif;letter-spacing:2px;text-transform:uppercase;white-space:nowrap}}
.track{{flex:1;height:16px;border:3px solid #0F1B3D;border-radius:999px;background:#FFFFFF;overflow:hidden}}
.fill{{height:100%;width:{pct}%;background:#FFD21F;border-right:3px solid #0F1B3D}}
.body.has-shot h1{{font-size:40px!important}}.body.has-shot{{flex-direction:row;gap:24px}}.body.has-shot .txt{{flex:1;display:flex;flex-direction:column;gap:10px;min-width:0}}
.shot{{height:100%;aspect-ratio:8/5;border:3px solid #0F1B3D;border-radius:12px;object-fit:cover;object-position:top;display:block;min-height:0}}
</style><body><div class="card">
<div class="head"><svg width="52" height="52" viewBox="0 0 120 120" role="img" aria-label="Day {day}"><circle cx="54" cy="58" r="46" fill="#0F1B3D"/><circle cx="48" cy="52" r="46" fill="#FFD21F" stroke="#0F1B3D" stroke-width="5"/><text x="48" y="68" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="800" font-size="50" letter-spacing="-3" fill="#0F1B3D">{day}</text><path d="{STAR}" fill="#FF6F91" stroke="#0F1B3D" stroke-width="3" stroke-linejoin="round"/></svg>
<span class="day">{E(day_label(m))}</span><span class="type">{E(m['type'])}</span></div>
<div class="body{' has-shot' if shot(m) else ''}"><div class="txt"><h1>{E(m['title'])}</h1><p>{E(m['summary'])}</p><div class="price">{E(m['price'])}</div></div>{shot(m)}</div>
<div class="foot"><div class="label">{n} of 30 shipped</div><div class="track" role="progressbar" aria-valuemin="0" aria-valuemax="30" aria-valuenow="{n}"><div class="fill"></div></div></div>
</div></body></html>"""

def page_story(m, items):
    """1080x1920 (9:16) story: same card on a 540x960 layout rendered at 2x. The card sits in the middle band so
    the top ~250px and bottom ~340px (where the apps draw their UI) stay clear. Lists every product when several launched."""
    n = m["day"]; day = f"{n:02d}"
    pct = round(n / 30 * 100)
    if len(items) > 1:
        cap = 5
        shown = items if len(items) <= cap else items[:cap - 1]
        rows = "".join(row(i, m) for i in shown)
        if len(shown) < len(items):
            rows += f'<div class="row"><div class="name">+{len(items) - len(shown)} more</div><div class="sub">30products30days.com/community</div></div>'
        badge_txt = m.get("badge") or f"{len(items)} products"
        body = f'<div class="rows">{rows}</div>'
    else:
        title = m["title"]
        tsize = 64 if len(title) <= 12 else 48 if len(title) <= 24 else 36
        badge_txt = m.get("badge") or m["type"]
        sh = shot(m)
        body = (f'<div class="body"><h1 style="font-size:{tsize}px">{E(title)}</h1>'
                + (f'{sh}' if sh else f'<p>{E(m["summary"])}</p>')
                + f'<div class="price" style="{"margin-top:0" if sh else ""}">{E(m["price"])}</div></div>')
    return f"""<!doctype html><html lang="en"><meta charset="utf-8"><style>
@font-face{{font-family:"Bricolage Grotesque";font-weight:800;src:url({FONTS}/BricolageGrotesque-ExtraBold.ttf)}}
@font-face{{font-family:"DM Sans";font-weight:400;src:url({FONTS}/DMSans-Regular.ttf)}}
@font-face{{font-family:"DM Sans";font-weight:700;src:url({FONTS}/DMSans-Bold.ttf)}}
*{{box-sizing:border-box;margin:0}}
body{{width:540px;height:960px;background:#FFD21F;font-family:"DM Sans",Arial,sans-serif;color:#0F1B3D;position:relative;overflow:hidden}}
.card{{position:absolute;left:30px;top:150px;width:480px;height:540px;background:#FFFFFF;border:3px solid #0F1B3D;border-radius:28px;box-shadow:10px 10px 0 0 #0F1B3D;overflow:hidden;display:flex;flex-direction:column}}
.head{{display:flex;align-items:center;gap:12px;padding:12px 20px;background:#FF6F91;border-bottom:3px solid #0F1B3D}}
.day{{font:800 24px/1 "Bricolage Grotesque",Arial,sans-serif;letter-spacing:-.5px}}
.type{{margin-left:auto;background:#FFFFFF;border:2px solid #0F1B3D;border-radius:999px;padding:4px 12px;font:700 13px/1.2 "DM Sans",Arial,sans-serif}}
.body{{flex:1;padding:28px 24px;display:flex;flex-direction:column;gap:14px;min-height:0}}
h1{{font:800 64px/1 "Bricolage Grotesque",Arial,sans-serif;letter-spacing:-2px}}
p{{font:400 22px/1.5 "DM Sans",Arial,sans-serif;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}}
.price{{margin-top:auto;font:800 36px/1.1 "Bricolage Grotesque",Arial,sans-serif;letter-spacing:-1px}}
.rows{{flex:1;min-height:0;display:flex;flex-direction:column}}
.row{{flex:1;display:flex;flex-direction:column;justify-content:center;padding:0 24px;border-bottom:2px solid #0F1B3D;min-height:0}}
.row:last-child{{border-bottom:0}}
.name{{font:800 28px/1.1 "Bricolage Grotesque",Arial,sans-serif;letter-spacing:-1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}
.sub{{font:400 16px/1.4 "DM Sans",Arial,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}
.foot{{padding:14px 24px 18px;border-top:3px solid #0F1B3D;background:#FFFFFF}}
.label{{font:700 13px/1.3 "DM Sans",Arial,sans-serif;letter-spacing:2px;text-transform:uppercase;margin-bottom:8px}}
.track{{height:16px;border:3px solid #0F1B3D;border-radius:999px;background:#FFFFFF;overflow:hidden}}
.fill{{height:100%;width:{pct}%;background:#FFD21F;border-right:3px solid #0F1B3D}}
.shot{{flex:1 1 0;height:0;width:100%;border:3px solid #0F1B3D;border-radius:12px;object-fit:cover;object-position:top;display:block;min-height:0}}
.row.has-t{{flex-direction:row;align-items:center;gap:14px}}.row.has-t .rtxt{{flex:1;min-width:0}}
.rt{{height:78%;max-height:110px;aspect-ratio:1/1;border:3px solid #0F1B3D;border-radius:18px;box-shadow:4px 4px 0 0 #0F1B3D;object-fit:cover;display:block;background:#FFD21F}}
.url{{position:absolute;left:30px;width:480px;top:740px;text-align:center;font:800 26px/1.2 "Bricolage Grotesque",Arial,sans-serif;letter-spacing:-.5px}}
</style><body><div class="card">
<div class="head"><svg width="56" height="56" viewBox="0 0 120 120" role="img" aria-label="Day {day}"><circle cx="54" cy="58" r="46" fill="#0F1B3D"/><circle cx="48" cy="52" r="46" fill="#FFD21F" stroke="#0F1B3D" stroke-width="5"/><text x="48" y="68" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="800" font-size="50" letter-spacing="-3" fill="#0F1B3D">{day}</text><path d="{STAR}" fill="#FF6F91" stroke="#0F1B3D" stroke-width="3" stroke-linejoin="round"/></svg>
<span class="day">{E(day_label(m))}</span><span class="type">{E(badge_txt)}</span></div>
{body}
<div class="foot"><div class="label">{n} of 30 shipped</div><div class="track" role="progressbar" aria-valuemin="0" aria-valuemax="30" aria-valuenow="{n}"><div class="fill"></div></div></div>
</div><div class="url">30products30days.com</div></body></html>"""

# size name -> viewport, device scale, card box, shadow, badge px, row cap, name px, sub px
MULTI = {
    "square":   dict(vw=540, vh=540, scale=2,   card=(24, 24, 482, 482), sh=10, badge=56, cap=5, name=24, sub=15),
    "linkedin": dict(vw=600, vh=314, scale=2,   card=(20, 18, 556, 270), sh=8,  badge=40, cap=3, name=19, sub=13),
    "x":        dict(vw=800, vh=450, scale=1.5, card=(32, 28, 726, 386), sh=10, badge=52, cap=4, name=26, sub=16),
}

def page_multi(m, items, kind):
    """Same card as the single-product image, but listing every product launched that day.
    Shows up to `cap` rows; if there are more, the last row says how many more are on /community/."""
    c = MULTI[kind]
    n = m["day"]; day = f"{n:02d}"
    pct = round(n / 30 * 100)
    shown = items if len(items) <= c["cap"] else items[:c["cap"] - 1]
    rows = "".join(row(i, m) for i in shown)
    if len(shown) < len(items):
        rows += f'<div class="row"><div class="name">+{len(items) - len(shown)} more</div><div class="sub">30products30days.com/community</div></div>'
    x, y, w, h = c["card"]
    return f"""<!doctype html><html lang="en"><meta charset="utf-8"><style>
@font-face{{font-family:"Bricolage Grotesque";font-weight:800;src:url({FONTS}/BricolageGrotesque-ExtraBold.ttf)}}
@font-face{{font-family:"DM Sans";font-weight:400;src:url({FONTS}/DMSans-Regular.ttf)}}
@font-face{{font-family:"DM Sans";font-weight:700;src:url({FONTS}/DMSans-Bold.ttf)}}
*{{box-sizing:border-box;margin:0}}
body{{width:{c['vw']}px;height:{c['vh']}px;background:#F2F5FA;font-family:"DM Sans",Arial,sans-serif;color:#0F1B3D;position:relative;overflow:hidden}}
.card{{position:absolute;left:{x}px;top:{y}px;width:{w}px;height:{h}px;background:#FFFFFF;border:3px solid #0F1B3D;border-radius:28px;box-shadow:{c['sh']}px {c['sh']}px 0 0 #0F1B3D;overflow:hidden;display:flex;flex-direction:column}}
.head{{display:flex;align-items:center;gap:12px;padding:8px 20px;background:#FF6F91;border-bottom:3px solid #0F1B3D}}
.day{{font:800 22px/1 "Bricolage Grotesque",Arial,sans-serif;letter-spacing:-.5px}}
.type{{margin-left:auto;background:#FFFFFF;border:2px solid #0F1B3D;border-radius:999px;padding:4px 12px;font:700 12px/1.2 "DM Sans",Arial,sans-serif}}
.body{{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center}}
.row{{flex:1;max-height:130px;min-height:0;display:flex;flex-direction:column;justify-content:center;padding:0 24px;border-bottom:2px solid #0F1B3D}}
.row:last-child{{border-bottom:0}}
.row.has-t{{flex-direction:row;align-items:center;gap:14px}}.row.has-t .rtxt{{flex:1;min-width:0}}
.rt{{height:78%;max-height:92px;aspect-ratio:1/1;border:3px solid #0F1B3D;border-radius:18px;box-shadow:4px 4px 0 0 #0F1B3D;object-fit:cover;display:block;background:#FFD21F}}
.name{{font:800 {c['name']}px/1.1 "Bricolage Grotesque",Arial,sans-serif;letter-spacing:-1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}
.sub{{font:400 {c['sub']}px/1.4 "DM Sans",Arial,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}
.foot{{display:flex;align-items:center;gap:16px;padding:10px 24px;border-top:3px solid #0F1B3D;background:#FFFFFF}}
.label{{font:700 13px/1.3 "DM Sans",Arial,sans-serif;letter-spacing:2px;text-transform:uppercase;white-space:nowrap}}
.track{{flex:1;height:16px;border:3px solid #0F1B3D;border-radius:999px;background:#FFFFFF;overflow:hidden}}
.fill{{height:100%;width:{pct}%;background:#FFD21F;border-right:3px solid #0F1B3D}}
</style><body><div class="card">
<div class="head"><svg width="{c['badge']}" height="{c['badge']}" viewBox="0 0 120 120" role="img" aria-label="Day {day}"><circle cx="54" cy="58" r="46" fill="#0F1B3D"/><circle cx="48" cy="52" r="46" fill="#FFD21F" stroke="#0F1B3D" stroke-width="5"/><text x="48" y="68" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="800" font-size="50" letter-spacing="-3" fill="#0F1B3D">{day}</text><path d="{STAR}" fill="#FF6F91" stroke="#0F1B3D" stroke-width="3" stroke-linejoin="round"/></svg>
<span class="day">{E(day_label(m))}</span><span class="type">{E(m.get("badge") or f"{len(items)} products")}</span></div>
<div class="body">{rows}</div>
<div class="foot"><div class="label">{n} of 30 shipped</div><div class="track" role="progressbar" aria-valuemin="0" aria-valuemax="30" aria-valuenow="{n}"><div class="fill"></div></div></div>
</div></body></html>"""

def main():
    argv = [a for a in sys.argv[1:] if not a.startswith("--")]
    landscape = "--linkedin" in sys.argv
    xmode = "--x" in sys.argv
    smode = "--story" in sys.argv
    if not argv:
        sys.exit(__doc__)
    post = pathlib.Path(argv[0])
    m = parse(post)
    suffix = "-linkedin" if landscape else "-x" if xmode else "-story" if smode else ""
    out = pathlib.Path(argv[1]) if len(argv) > 1 else ROOT / "social" / "out" / f"day-{m['day']:02d}{suffix}.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    from playwright.sync_api import sync_playwright
    tmp = out.with_suffix(".html")
    kind = "x" if xmode else "linkedin" if landscape else "square"
    items = launches(m)   # every product launched that day; one item means the usual single-product card
    if smode:
        tmp.write_text(page_story(m, items), encoding="utf-8")
        size = {"width": 540, "height": 960}; scale = 2
    elif len(items) > 1:
        tmp.write_text(page_multi(m, items, kind), encoding="utf-8")
        size = {"width": MULTI[kind]["vw"], "height": MULTI[kind]["vh"]}; scale = MULTI[kind]["scale"]
    else:
        tmp.write_text(page_x(m) if xmode else page_landscape(m) if landscape else page(m), encoding="utf-8")
        size = {"width": 800, "height": 450} if xmode else {"width": 600, "height": 314} if landscape else {"width": 540, "height": 540}
        scale = 1.5 if xmode else 2
    with sync_playwright() as p:
        kw = {"executable_path": os.environ["CHROME_PATH"]} if os.environ.get("CHROME_PATH") else {}
        b = p.chromium.launch(args=["--allow-file-access-from-files"], **kw)
        pg = b.new_page(viewport=size, device_scale_factor=scale)
        pg.goto(tmp.as_uri())
        pg.evaluate("document.fonts.ready")
        pg.wait_for_timeout(300)
        pg.screenshot(path=str(out))
        b.close()
    tmp.unlink()
    print(out)

if __name__ == "__main__":
    main()
