"""Builds the four streak badges (brand/badges/streak-N.svg) with text outlined from the design-system fonts.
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

# id, number, fill, text colour (ink on white/yellow/pink, white on orbit)
TIERS = [(3, "#FFFFFF", INK), (10, "#FFD21F", INK), (20, "#FF6F91", INK), (30, "#4B5BFF", "#FFFFFF")]
big = TTFont(os.path.join(FONTS, "BricolageGrotesque-ExtraBold.ttf"))
small = TTFont(os.path.join(FONTS, "DMSans-Bold.ttf"))
for n, fill, fg in TIERS:
    num = text_path(big, str(n), 58, 48, 66, -3)
    lab = text_path(small, "IN A ROW", 10.5, 48, 83, 1.6)
    star2 = '<path d="M18 14 L20 20 L26 22 L20 24 L18 30 L16 24 L10 22 L16 20 Z" fill="#FFD21F" stroke="%s" stroke-width="2.5" stroke-linejoin="round"/>' % INK if n == 30 else ""
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" role="img" aria-label="%d posts in %d consecutive days">'
           '<circle cx="54" cy="58" r="46" fill="%s"/>'
           '<circle cx="48" cy="52" r="46" fill="%s" stroke="%s" stroke-width="5"/>'
           '<path d="%s" fill="%s"/><path d="%s" fill="%s"/>'
           '<path d="M100 6 L104 18 L116 22 L104 26 L100 38 L96 26 L84 22 L96 18 Z" fill="#FF6F91" stroke="%s" stroke-width="3" stroke-linejoin="round"/>%s</svg>'
           ) % (n, n, INK, fill, INK, num, fg, lab, fg, INK, star2)
    open(os.path.join(HERE, "streak-%d.svg" % n), "w").write(svg)
    print("streak-%d.svg" % n, len(svg))
