# Repo rules

Read `design-system/README.md` and `design-system/tokens.json` before building anything. Nothing ships that does not conform to them.

## Product launches

For every new product launch, follow `LAUNCH_WORKFLOW.md` (blog post, advent calendar entry, Instagram post, Facebook post).

## Advent calendar entries (`advent/index.html`)

The calendar is one door per day, and each door holds every launch made that day (the organiser's and all community members'). The doors are generated; do not hand-write or hand-edit them.

- Run `python3 advent/build_advent.py` after a launch (it also runs daily at 00:05 Perth via `.github/workflows/advent-daily.yml`). It reads the participants API, saves each launch image as a 320x200 webp in `advent/thumbs/launches/`, and rewrites the doors and hero counter.
- Each launch card: image inside a rounded frame with the 3px `outline` border and hard bottom-right `shadow-hard-sm` (no blurred shadows, no stock photos), wrapped in an `<a>` to the product's own URL (not the blog post) with `aria-label` "Open Day NN: Product name", visible focus state, 44px or larger touch target, `target="_blank" rel="noopener"`; then the product name (Bricolage Grotesque 800), the maker (DM Sans) and a "Read the post" link. Alt text "Day NN: Product name". Text contrast 4.5:1 or better.
- A door with at least one launch has `data-post="1"` so the page script unlocks it on its date.
- To change the design, edit the CSS in `advent/index.html` and the generator, then check the door opens on its date, images render and links go to the right products. Then commit and push to this repo.
- The older per-day SVG thumbnails (`advent/thumbs/day-NN.svg`, `advent/make_thumb.py`) are no longer used by the doors.

## Challenge badge (every product)
Every product built for the challenge must carry the "Part of 30 Products 30 Days" badge (source: https://30products30days.com/badge/). Put it on the product's own page, in the footer or main page area, linking to https://30products30days.com/?ref=badge. Paste the snippet as is: no script, no tracking, nothing to host. Do not recolour or redraw it. Use the light snippet on light pages, the dark one on dark pages. If the product has no HTML (physical, service), use a plain link to the same URL on its page or link-in-bio.

Light page:
```html
<a href="https://30products30days.com/?ref=badge" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:10px;min-height:44px;padding:6px 20px 6px 8px;background:#FFD21F;color:#0F1B3D;border:3px solid #0F1B3D;border-radius:999px;box-shadow:4px 4px 0 0 #0F1B3D;font:700 15px/1.2 'DM Sans',Arial,sans-serif;text-decoration:none"><img src="https://30products30days.com/brand/logos/launch-badge.svg" alt="" width="32" height="32" style="display:block"><span>Part of 30 Products 30 Days</span></a>
```
Dark page:
```html
<a href="https://30products30days.com/?ref=badge" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:10px;min-height:44px;padding:6px 20px 6px 8px;background:#16234F;color:#F2F5FA;border:3px solid #F2F5FA;border-radius:999px;box-shadow:4px 4px 0 0 #050A1F;font:700 15px/1.2 'DM Sans',Arial,sans-serif;text-decoration:none"><img src="https://30products30days.com/brand/logos/launch-badge.svg" alt="" width="32" height="32" style="display:block"><span>Part of 30 Products 30 Days</span></a>
```
