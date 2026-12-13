"""Builds the four streak badges, the Made it half way badge (brand/badges/streak-N.svg) and the First launch badge (first-launch.svg) with text outlined from the design-system fonts.
Run: python3 brand/badges/build.py   (needs fontTools)"""
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import os
HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, "..", "..", "design-system", "fonts")
INK = "#0F1B3D"

def text_path(font, text, size, cx, base, tracking=0):
    gs, cmap, upm = font.getGlyphSet(), font.getBestCmap(), font["head"].unitsPerEm
    k = size / upm
    names = [cmap[ord(c)] for c in text]
    adv = [font["hmtx"][n][0] * k + tracking for n in names]
    x = cx - (sum(adv) - tracking) / 2
    pen = SVGPathPen(gs, ntos=lambda v: ("%.2f" % v).rstrip("0").rstrip("."))
    for n, a in zip(names, adv):
        gs[n].draw(TransformPen(pen, (k, 0, 0, -k, x, base)))
        x += a
    return pen.getCommands()

# pill badges: big number, divider, two-line label. fills: white, yellow, flamingo (ink text), orbit (white text)
# (file id, big text, line 1, line 2, fill, text colour, aria-label)
TIERS = [("first-launch", "1", "FIRST", "LAUNCH", "#FFD21F", INK, "First launch: posted their first launch")] + [
    ("streak-%d" % n, str(n), "DAYS", "IN A ROW", f, c, "%d posts in %d consecutive days" % (n, n))
    for n, f, c in [(3, "#FFFFFF", INK), (10, "#FFD21F", INK), (20, "#FF6F91", INK), (30, "#4B5BFF", "#FFFFFF")]]
# Special badge: all of days 1 to 15 posted. Midnight fill, white text.
TIERS.insert(1, ("halfway", "15", "MADE IT", "HALF WAY", INK, "#FFFFFF", "Made it half way: posted all of days 1 to 15"))
big = TTFont(os.path.join(FONTS, "BricolageGrotesque-ExtraBold.ttf"))
small = TTFont(os.path.join(FONTS, "DMSans-Bold.ttf"))
STAR = '<path d="M292 4 L297 18 L311 23 L297 28 L292 42 L287 28 L273 23 L287 18 Z" fill="#FF6F91" stroke="%s" stroke-width="3.5" stroke-linejoin="round"/>' % INK
for bid, bigtxt, t1, t2, fill, fg, aria in TIERS:
    num = text_path(big, bigtxt, 64, 70, 76, -3)
    l1 = text_path(small, t1, 25, 214, 52, 2)
    l2 = text_path(small, t2, 25, 214, 80, 2)
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 108" width="320" height="108" role="img" aria-label="%s">'
           '<rect x="11" y="21" width="298" height="80" rx="40" fill="%s"/>'
           '<rect x="5" y="15" width="298" height="80" rx="40" fill="%s" stroke="%s" stroke-width="5"/>'
           '<path d="M126 33 V77" stroke="%s" stroke-width="3.5" stroke-linecap="round" opacity=".35"/>'
           '<path d="%s" fill="%s"/><path d="%s" fill="%s"/><path d="%s" fill="%s"/>%s</svg>'
           ) % (aria, INK, fill, INK, fg, num, fg, l1, fg, l2, fg, STAR)
    open(os.path.join(HERE, bid + ".svg"), "w").write(svg)
    print(bid + ".svg", len(svg))
