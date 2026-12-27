# Product launch workflow

Run this for every new product launch (one per day, Day 1 = 28 Nov 2026, Perth time). Everything must conform to `design-system/README.md` and `design-system/tokens.json`. Do not put "built with Claude" in promotional material unless explicitly told to.

**Flow (3 Dec 2026):** (1) the launch post is made by a community member, and for Mal's own products it is posted as the community member `malgordon` (not as an organiser blog post); (2) the home page lists it automatically with a summary (icon tile) whose icon tile and title link to the product itself, never to the launch blog post (2b); (3) the digest builds ONE combined image and captions from the day's launch posts at 00:00 Perth; (4) it posts to social at 10:00 Perth via Buffer; (5) the digest email goes to subscribers at 00:00 Perth. No advent calendar posts.

Inputs needed: day number, product name, type (Digital / Physical / Service), one-sentence summary, product URL. **No price anywhere (rule 10 Dec 2026): not in launch posts, blog posts, social captions or images, the digest email or the home page.**

## 0. Badge
The challenge badge goes on the product's homepage or home screen only (snippets under "Challenge badge" in `CLAUDE.md`). Do not also insert it, or any "30 Products 30 Days" mention, elsewhere in the product's repo (README, docs, extra pages), and do not push to a product repo just for the badge (rule 5 Dec 2026).

## 1. Blog post
- Create `blog/posts/day-NN-product-name.md` with front matter (`day`, `title`, `type`, `date`, `summary`, `link` and tags assigned in `data/launch-tags.json` (step 2b)). Format and voice: see `blog/README.md`.
- **Image rules (7 Dec 2026; replace every earlier thumbnail, icon tile and OG rule):**
  1. **Full launch blog post: the product's Open Graph image.** Check the product's homepage for `og:image` (`curl -sL <link> | grep -i og:image`). If it has one, insert it at the top of the post (`image:` in the front matter): download it and resize to 1600px wide with the aspect ratio kept (`blog/img/day-NN-name.webp`; `build.py` reads the real size). For community launches made through the MCP, attach it with `upload_launch_image` (`image_url` = the og:image URL) before submitting.
  2. **No OG image: screenshot fallback, in the launch blog post only.** `python3 blog/make_images.py blog/posts/day-NN-name.md` screenshots the product's homepage (`link`) and crops it to Open Graph proportions (1200x630, saved 1600x840). Check it looks right (no cookie banner or error page). Use it in the blog post only, nowhere else.
  3. **Icon tile for every launch from every community member (create it if missing; rule 7 Dec 2026).** This covers all participants, not only Mal's: community files are `launch-icons/<username>-NN.svg`. Never leave a home page entry on the automatic initials tile. Draw `launch-icons/day-NN.svg` (160x160, design-system colours, 5px ink outlines, same style as the others), add `"username/day": "/launch-icons/day-NN.svg"` to `data/launch-icons.json`, and make its email twin: `rsvg-convert -w 208 -h 208 launch-icons/day-NN.svg -o launch-icons/png/day-NN.png` (email clients do not render SVG).
  3b. **Automatic (7 Dec 2026):** when a community launch is published, the Workers start `.github/workflows/icon-tile.yml`, which runs `scripts/make_icon_tile.py` and pushes the tile, email PNG, `data/launch-icons.json` entry and tags. It also runs hourly as a sweep. Mal's own launches still get their tile in the same commit as the post.
  4. **The icon tile is used in:** the home page summary entry, the daily digest email entry, and every product entry in all social media images (Instagram, Facebook, LinkedIn, X, stories, the combined daily image).
  5. **No thumbnail images anywhere.** Do not run `make_thumb.py` (retired), do not use `thumb:` front matter, `blog/img/*-thumb.webp` or `data/community-thumbs.json`. An OG image is not a thumbnail.
- Replace every `{{placeholder}}`, then run `python3 blog/build.py`.
- The launch post (the `malgordon` community launch, see Flow above) is the official launch notification. Use the slug `day-NN-product-title` (lowercase, hyphens, no punctuation) for the post and its URL.

## 2. Advent calendar
Removed (3 Dec 2026). There is no advent calendar page or entry any more.

## 2b. Home page listing: category tags
The home page lists every launch (organiser and community) newest first: title, description, category tags, using the launch's icon tile (`data/launch-icons.json`; no thumbnail, no OG image).
- Tags: assign 2 or 3 from `data/launch-tag-list.json` in `data/launch-tags.json` as `"username/day"`. Community launches with no entry get automatic tags from `home-list.js`; correct them by adding an entry.
- **Mobile first:** add `"Mobile first"` to a launch's tags when the game or app is designed for phones first. It does not count toward the 2 or 3 tags; it shows as an extra pill.

Digest signup card: `home-list.js` inserts a signup card between the 2nd and 3rd launch on the home page. It posts name and email to the existing signup worker (role `digest`), so subscribers are the `signups` rows with role `digest`. `worker/digest` emails them yesterday's launches at midnight Perth and serves the unsubscribe page (deploy steps in `worker/digest/README.md`).

## 2c. Home page clip (rule 19 Dec 2026)
Every launch, from every community member, games and non-games, past and future, gets a short clip of the product in use, shown in its home page card under the pitch.
- **Record it from the real product**, never a drawn animation: open the product URL on a phone-sized screen (390x693), use it the way a first-time visitor would (press Play or Start, play a few seconds, tap through the main feature or scroll the page), and screen-record it. `scripts/clips/` has the recorder: `node scripts/clips/tour.js list.json` for the generic tour, then pick the best 6-7 seconds from the contact sheet (`python3 scripts/clips/sheet.py DIR 1.2 10 out.png`) and cut it (`python3 scripts/clips/cut.py DIR START END name [speed]`). Games deserve a scripted bot for a key moment (see `bauble.js`, `jingle.js`, `putt.js`).
- **Safety while recording:** every non-GET request is blocked, so nothing is submitted, bought, scored or signed up for; analytics are blocked; never type into fields or press sign-up, log-in, pay, donate or share buttons.
- **Output:** `launch-clips/<username>-NN.mp4` (portrait 360x640, H.264, muted, about 6-7 s, under 500 KB) plus `launch-clips/<username>-NN.jpg` poster (the three first game clips keep their names). Add `"username/day": {"src", "poster", "alt"}` to `data/launch-clips.json`; the alt says what happens in the clip.
- The home page plays it muted on a loop only while it is on screen, shows the poster under reduced motion, and links it to the product URL.
- If a product cannot be recorded (sign-in wall, blocked site, physical product with no page to use), record its homepage being scrolled instead and say so in the commit message.

- **Automatic (rule 20 Dec 2026, desktop first).** The moment a launch is published, `icon-tile.yml` (dispatched by the Workers, plus hourly) runs `scripts/make_launch_clip.py --sweep`: it opens the product URL on a **desktop screen (1280x720)**, uses it like a first-time visitor (`tour.js` with `CLIP_VP=desktop`), finds the three busiest non-blank 6.5 s windows, asks Claude which one best shows the product working (and for the alt text), and cuts it to `launch-clips/<username>-NN.mp4` at **960x540, 16:9**, entry `"wide": true, "auto": true` in `data/launch-clips.json`. Newest launch first, up to 3 per run; a launch that can't be recorded is retried 3 times (`data/launch-clip-skips.json`), then left for the daily manual sweep.
- **Slow-motion capture (rule 20 Dec 2026).** The recorders have no graphics card, so 3D pages render slowly in software and real-time recordings came out choppy (as low as 9 fps). `tour.js` with `CLIP_SLOW=6` runs the page's clocks (animation frames, timers, Date, CSS animations, media) at 1/6 speed and `cut.py` speeds the footage back up 6x (its speed argument), so clips play at normal speed with about 30 fps. `make_launch_clip.py` does this by default.
- **Where the clip shows:** the home page card and, automatically, the top of the launch post (`/u/<username>/day-NN/`, rendered by `worker/participants/pages.js` from `data/launch-clips.json`, right under the cover image). Nothing to edit in the post itself.
- Most visitors are on desktop, so new clips are desktop recordings. The older phone recordings (portrait 360x640) still work; `scripts/clips/widen.py` frames them 16:9 for the wide card layout.

## 3-5a. Social posts: daily digest (replaces per-push posting from 2 Dec 2026)
Social posting no longer fires when a blog post is pushed. `.github/workflows/social-digest.yml` runs on a schedule (Perth time):
- **00:00:** review every launch on the site from the previous day (blog post plus every participant's launch), build ONE combined image showing each launch's icon tile (square for Instagram and Facebook, landscape for LinkedIn, 9:16 for the stories) and the captions (`python3 social/digest.py --render`; output `social/out/digest-YYYY-MM-DD.*`).
- **10:00:** post that digest to Instagram, Facebook, LinkedIn and the two stories through Buffer (`python3 social/digest.py --post`). Captions and the image badge say the products launched yesterday. State key `digest-YYYY-MM-DD` in `social/posted.json`.
- Manual run: Actions, "Daily launch digest", choose step and optional date (post step defaults to dry run). `social-post.yml` is now manual only. The sections below describe the old per-push flow, kept for the manual path and the image/caption details.

## (Old per-push flow) 3. Instagram post, 4. Facebook post, 5. LinkedIn post, 5a. Instagram and Facebook stories (automatic)
Order is fixed: blog post, Instagram, Facebook, LinkedIn, then the stories. Pushing the blog post to `main` triggers `.github/workflows/social-post.yml`, which first checks the day's advent entry exists (retired: the advent calendar no longer exists), then:
- renders the images from the post's front matter (`social/render.py`, design-system tokens only): square 1080x1080 for Instagram and Facebook, landscape 1200x628 for LinkedIn;
- posts it immediately to the 30products30days Instagram account, the Facebook page and Malcolm's personal LinkedIn through Buffer (`social/post.py`; Buffer mode shareNow, no queue delay) with the daily caption:
  ```
  Day NN of 30: Product name.   (NN is the day of the challenge, zero-padded: Day 01 of 30 ... Day 30 of 30)
  One sentence on what it is and who it is for.
  Read the launch post: <blog post URL>   (https://30products30days.com/blog/<post-file-name>/)
  N of 30 shipped.
  #30products30days
  ```
- **Every product launched that day, not only Malcolm's.** `social/community.py` reads the public participants API (the data behind `/community/`) and lists each participant's launch for that day. When more than one product launched, the image becomes a list card (up to 5 rows square, 3 LinkedIn, 4 X, then "+N more") and the caption becomes:
  ```
  Day NN of 30: N products launched today.
  • Product name, by Maker. <product link>   (the product's own link, never the launch blog post)
  Everyone taking part: https://30products30days.com/community/
  N of 30 shipped.
  #30products30days
  ```
  Instagram shows the links without `https://` (not clickable). With one product, or if the API cannot be reached, the single-product image and caption above are used. The list is a snapshot taken when the blog post is pushed and cached in `social/out/day-NN-launches.json`, so push the blog post late in the day to catch more launches. Delete that file and rerun to refresh.
- **Stories (every launch, automatic):** whenever the Instagram post is created, the same run also posts an Instagram story to the 30products30days account and shares a story to the Facebook page. The story is a 1080x1920 (9:16) card rendered by `python3 social/render.py <post> --story` (`social/out/day-NN-story.png`; card kept in the middle band clear of the app UI; lists every product when several launched). It is queued through Buffer on the same two channels with `metadata: { <service>: { type: story } }` and never falls back to a feed post. Stories go last so a story problem never holds up a feed post. State keys `instagram_story` and `facebook_story` in `social/posted.json`.
- records the result in `social/posted.json`, so a rerun never double-posts.

Before pushing, preview the image: `python3 social/render.py blog/posts/day-NN-name.md out.png`. Check the run in the repo's Actions tab after the push. Requires secret `BUFFER_API_KEY` (the channel ids are built into the workflow). Test without posting via the workflow's manual run with `dry_run` on.

## 5b. Participant page (automatic)
Pushing the blog post to `main` also runs `.github/workflows/sync-participant.yml`, which publishes the same post to `/u/malgordon/` (blog list, post page) through the Worker's `POST /api/sync/entry` (`social/sync_participant.py`). Requires repo secret `PARTICIPANT_SYNC_TOKEN` = Worker secret `SYNC_TOKEN`. The door opens on its date (Perth time); public pages cache for 5 minutes. Test with the workflow's manual run (`dry_run` on).

## 6. Commit and push
Commit the post and its image, and push to `main` on this repo. Pushing does not post to social: the daily digest picks launches up at 00:00 Perth, so push before midnight Perth.

## Bonus launches (26 Dec 2026)
The site holds one launch per member per day. An extra launch on the same day is a bonus launch:
- Add it to `worker/participants/bonus.js` with a `key` such as `30-bonus` and an `opens` time, then bump the comment in `.github/workflows/deploy-participants-workers.yml` so the Worker deploys. The MCP tools do not list or edit bonus launches.
- Icon tile, tags and clip use the key in place of the day number (`"malgordon/30-bonus"`) and are made by hand: the automatic sweeps skip bonus launches.
- From `opens` it shows on the home page, Products, the blog, the member's page (`/u/<username>/day-30-bonus/`), the digest email and the social digest. It does not count towards "N of 30 shipped" or badges.

## Posting via the MCP (for other builders, e.g. Marcus)
You can post your launch entry from Claude through the 30 Products 30 Days MCP instead of the website.
- Connect it once: in Claude, open Settings > Connectors, add the 30 Products 30 Days MCP, sign in with your challenge account, and enable it for the chat. It does not appear in a chat until it is enabled there.
- Server URL: `https://mcp.30products30days.com/mcp` (registrant page: https://30products30days.com/connect/). Sign in with your approved email.
- Other agents (same URL, same steps afterwards):
  - Codex CLI: `codex mcp add 30products --url https://mcp.30products30days.com/mcp`, then `codex mcp login 30products` and check `/mcp`.
  - Antigravity CLI: add to `~/.gemini/config/mcp_config.json`: `{"mcpServers":{"30products":{"serverUrl":"https://mcp.30products30days.com/mcp"}}}`, then `/mcp` to authenticate.
  - Grok CLI: `grok mcp add --transport http 30products https://mcp.30products30days.com/mcp` (or `/mcps` in a session).
  - Hermes Agent: `hermes mcp add 30products --url https://mcp.30products30days.com/mcp --auth oauth`, then `/reload-mcp`.
- Tell Claude explicitly: "Use the 30 Products 30 Days MCP to post my entry." If Claude says it cannot find it, ask it to search its tools for `30_Products_30_Days_MCP` (the tools are `get_style_guide`, `save_entry`, `publish_entry`, `upload_entry_image`, `list_entries`). The tools may be deferred, so Claude has to search for them before use.
- Claude should call `get_style_guide` first, save with `save_entry`, show you the draft, and only call `publish_entry` once you approve.
- If Claude still cannot find it, the connector is not enabled for your account or chat. Post on the website instead and re-check the connector afterwards.

## Checklist
- [ ] Challenge badge on the product's homepage or home screen only (nothing added elsewhere in its repo)
- [ ] Blog post built, no placeholders
- [ ] Home page category tags added (step 2b)
- [ ] Product's OG image inserted in the launch blog post (OG-sized homepage screenshot, blog post only, if it has none)
- [ ] Home page clip recorded from the real product: `launch-clips/<username>-NN.mp4` + `.jpg` and a `data/launch-clips.json` entry
- [ ] Icon tile created: `launch-icons/day-NN.svg`, `data/launch-icons.json` entry and `launch-icons/png/day-NN.png`
- [ ] No thumbnail used anywhere
- [ ] Launch pushed before midnight Perth so the next digest (image 00:00, social 10:00, email 00:00) includes it
- [ ] Participant sync run succeeded (`/u/malgordon/` shows the post)
- [ ] Committed and pushed

**Rule (10 Dec 2026): never link to the product launch blog post from summaries.** On the home page the icon tile and the title link to the product's own URL (`product_url`; opens in a new tab). The daily digest email and social captions link to the product URL too. The launch blog post still exists as the official launch notification, but nothing in the home list, digest email or social posts points to it.


**Rule (11 Dec 2026): whenever a community member's name is inserted (home list, digest email, any page), link it to their profile page `/u/<username>/`.** Plain-text social captions can't link names, so they keep the name only.

## Day pages (20 Dec 2026)
Each date heading on the home page links to `/day/NN/`, a page listing only that day's launches. The pages are built from `index.html` by `python3 scripts/build_day_pages.py` (also updates `sitemap.xml`); re-run it after any change to `index.html`.

## Products page (23 Dec 2026)
The Launches page is now **Products** at `/products/` (`products/index.html`, `products/products.js`): yellow hero with counts, search, category pills, three cards per row. The header menu item is "Products" on every page (`blog/build.py`, `participants/p.js`, `worker/participants/pages.js` and the static pages). `/launches/` redirects to `/products/` (301 from the participants Worker, with `launches/index.html` as the fallback) and keeps `?category=`.

## Comments (27 Dec 2026)
Every post has a comments section: blog posts (`comments_block()` in `blog/build.py`) and launch posts (`worker/participants/pages.js`). Nothing to add per post.
- Front end: `comments/comments.js` and `comments/comments.css`. API: `worker/participants/comments.js`. Table: `comments` in D1 `30p30d-participants` (migration 005).
- Visitors add a name and pass Turnstile. Members signed in at `/account/` comment under their profile, with a Maker tag. Comments show straight away as plain text.
- The organiser gets an email for each new comment and can hide any comment at `/admin/`.
- One thread per launch: Mal's launch posts on the blog share it with `/u/malgordon/day-NN/`.
- **Sitemap:** `blog/build.py` rewrites `sitemap.xml` without the `/day/NN/` pages, so run `python3 scripts/build_day_pages.py` after it.

## Blog posts sent as email (27 Dec 2026)
Add `email: yes` to a non-launch post's front matter to also email it, on its date, to every subscriber and approved participant. Details: `worker/digest/README.md`.

## Wrap-up page (27 Dec 2026)
`/wrap-up/` is built by `python3 scripts/build_wrap_up.py` from `data/wrap-up.json` (every launch, the visitor-board snapshot, extra makers' words under `words`: `{"thatmichaelguy": ["paragraph", ...]}`). Styles and motion: `wrap-up/wrap-up.css`, `wrap-up/wrap-up.js`, `wrap-up/confetti.js`. The home page notification is `wrap-up/banner.js`; it replaced the Christmas banner and effects (`christmas.js`, `christmas.css`, removed). Comments use the key `page/wrap-up`, shared with the blog entry.

## Wrap-up social posts (28 Dec 2026)
Copy, media and time are in `social/wrap-up/posts.json`; `social/wrap_up.py` runs from `wrap-up-social.yml` on every push of that file. `draft` only checks, `approved` schedules in Buffer (reels on Instagram and Facebook, wide video on LinkedIn, static image as both stories), `report` reads the results back. X is posted by hand. Video goes in feeds; stories use the static image.
