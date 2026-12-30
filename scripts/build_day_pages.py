#!/usr/bin/env python3
"""Build the day permalink pages /day/01/ ... /day/30/ from index.html (20 Dec 2026).

Each date heading on the home page links to its day page, which lists only that day's launches
(home-list.js with window.HOME_DAY = N). The page is index.html with its own title, description,
canonical and social tags, a compact day header in place of the home hero, and links to the
previous day, next day and all products (/products/). Re-run after changing index.html:

    python3 scripts/build_day_pages.py
"""
import datetime, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://30products30days.com"
START = datetime.date(2026, 11, 28)   # Day 1


def page(src, n):
    d = START + datetime.timedelta(days=n - 1)
    long = d.strftime("%A %-d %B %Y")
    short = d.strftime("%a %-d %b")
    nn = f"{n:02d}"
    title = f"Day {n} launches, {short} | 30 Products in 30 Days"
    desc = f"Every product launched on Day {n} of 30 Products in 30 Days ({long})."
    url = f"{SITE}/day/{nn}/"
    s = src
    s = s.replace("<title>30 Products in 30 Days</title>", f"<title>{title}</title>", 1)
    s = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{desc}">', s, count=1)
    s = re.sub(r'<meta property="og:title" content="[^"]*">', f'<meta property="og:title" content="Day {n} launches, {short}">', s, count=1)
    s = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{desc}">', s, count=1)
    s = re.sub(r'<meta property="og:url" content="[^"]*">', f'<meta property="og:url" content="{url}">', s, count=1)
    s = re.sub(r'<meta name="twitter:title" content="[^"]*">', f'<meta name="twitter:title" content="Day {n} launches, {short}">', s, count=1)
    s = re.sub(r'<meta name="twitter:description" content="[^"]*">', f'<meta name="twitter:description" content="{desc}">', s, count=1)
    s = re.sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{url}">', s, count=1)
    # Relative asset paths in index.html would break one folder down.
    s = s.replace('href="design-system/', 'href="/design-system/').replace("url(design-system/", "url(/design-system/")
    s = s.replace('src="brand/', 'src="/brand/')
    s = s.replace('<a class="site-nav__link" href="/" aria-current="page">Home</a>', '<a class="site-nav__link" href="/">Home</a>', 1)
    prev = f'<a href="/day/{n - 1:02d}/" rel="prev">&larr; Day {n - 1}</a>' if n > 1 else '<span></span>'
    nxt = f'<a href="/day/{n + 1:02d}/" rel="next">Day {n + 1} &rarr;</a>' if n < 30 else '<span></span>'
    hero = (f'<header class="day-hero">\n    <p class="day-hero__kicker">Day {n} of 30</p>\n    <h1>{long}</h1>\n'
            f'    <p class="lead">Every product launched on Day {n} of the challenge.</p>\n'
            f'    <nav class="day-hero__nav" aria-label="Other days">{prev}<a href="/products/">All products</a>{nxt}</nav>\n  </header>')
    s, k = re.subn(r'<header class="home-hero">.*?</header>', hero, s, count=1, flags=re.S)
    assert k == 1, "home hero not found"
    # The "What's next" notification is for the home page only.
    s = re.sub(r'  <section class="next-up".*?</section>\n\n', '', s, count=1, flags=re.S)
    s = re.sub(r"\n  /\* What's next notification.*?(?=\n</style>)", '', s, count=1, flags=re.S)
    s, k = re.subn(r'<script src="/home-list\.js', f'<script>window.HOME_DAY = {n};</script>\n<script src="/home-list.js', s, count=1)
    assert k == 1, "home-list.js script not found"
    return s


def main():
    src = (ROOT / "index.html").read_text()
    for n in range(1, 31):
        out = ROOT / "day" / f"{n:02d}" / "index.html"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(page(src, n))
    # Sitemap: one URL per day page.
    sm = ROOT / "sitemap.xml"
    x = sm.read_text()
    x = re.sub(r"<url><loc>https://30products30days\.com/day/\d\d/</loc></url>", "", x)
    x = x.replace("</urlset>", "".join(f"<url><loc>{SITE}/day/{n:02d}/</loc></url>" for n in range(1, 31)) + "</urlset>")
    sm.write_text(x)
    print("built day/01 to day/30 and updated sitemap.xml")


if __name__ == "__main__":
    main()
