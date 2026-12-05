---
name: 30p30d-launch-ready-site
description: Use when building a product site for the 30 Products 30 Days challenge, to make it design-consistent, discoverable and trackable before launch.
---

# Launch-Ready Site Checklist (30 Products 30 Days)

A shared build standard for challenge participants. Follow it for every product site so each launch looks consistent, shares well and can be found.

## 1. Design
1. Create three distinct design directions (palette, type, layout feel). Show them to the owner and wait for a pick.
2. Write a short design system and style guide for the chosen direction: colors, type scale, spacing, components, tone of voice.
3. Build only to that guide. Do not create any page or asset that doesn't comply. If something is needed that the guide doesn't cover, extend the guide first.

## 2. Metadata (every page)
- Unique `<title>` and meta description
- Canonical URL
- Open Graph and Twitter/X card tags
- `theme-color`
- JSON-LD structured data (`WebSite`, plus `SoftwareApplication` or `Product` where it fits)

## 3. Images and icons
- Open Graph image, 1200x630, matching the design system
- Favicon (`.ico` and SVG if possible), Apple touch icon (180x180), and home-screen icons (192 and 512) referenced in `site.webmanifest`
- Launch icon tile for the 30 Products 30 Days home page list (required to submit a launch): square, exactly 512x512 px, PNG or WebP, 500 KB or less. No JPG, GIF, SVG or screenshots. Design-system colours, one simple glyph on a solid background, art kept inside the centre 80 percent. It shows at 104 px, so make sure it reads small. Ask the owner for it, or design it from the guide, before launch day.

## 4. Discoverability
- `sitemap.xml` and `robots.txt`
- Custom 404 page
- Privacy page (and terms if the product takes payments or uploads)
- Correct `www` to apex redirect and HTTPS

## 5. Analytics (pick what suits you)
- Add Stupidly Easy Analytics: https://sea.marcusholmes.me/agents.md
- Optional: Google Analytics 4 (one property, one data stream per site; add a consent notice if your audience needs one)
- Optional: Google Search Console (verify via DNS TXT or meta tag, then submit the sitemap)
- Optional: Google tag gateway if your domain is on Cloudflare and you use a Google tag

Steps that need a dashboard login (Search Console, GA, DNS) can't always be done by the AI. List them for the owner as a short to-do rather than claiming they're done.

## 6. Forms and abuse
- Protect any contact or signup form with a bot check (for example Cloudflare Turnstile).

## 7. Community
- Add the "Part of 30 Products 30 Days" badge linking to https://30products30days.com/badge/
- Launch with one post on the challenge site, using the style guide at https://30products30days.com/connect/
- Upload the icon tile (section 3) with the `upload_launch_icon` tool or the Icon tile field on https://30products30days.com/account/. The launch can't be submitted without it.

## 8. Pre-launch QA
Run Lighthouse (aim for 90+ on each category), check mobile layout, preview the share card, and check for broken links. Report pass/fail for each item above.

Never put secrets or private IDs in the repo; keep them in environment variables or the host's settings.
