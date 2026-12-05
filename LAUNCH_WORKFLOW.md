# Product launch workflow

Run this for every new product launch (one per day, Day 1 = 28 Nov 2026, Perth time). Everything must conform to `design-system/README.md` and `design-system/tokens.json`. Do not put "built with Claude" in promotional material unless explicitly told to.

**Flow (3 Dec 2026):** (1) the launch post is made by a community member, and for Mal's own products it is posted as the community member `malgordon` (not as an organiser blog post); (2) the home page lists it automatically with a summary linking to the launch post (2b); (3) the digest builds ONE combined image and captions from the day's launch posts at 00:00 Perth; (4) it posts to social at 10:00 Perth via Buffer; (5) the digest email goes to subscribers at 00:00 Perth. No advent calendar posts.

Inputs needed: day number, product name, type (Digital / Physical / Service), one-sentence summary, price, product URL.

## 0. Badge
Before launch, make sure the product's page carries the challenge badge (snippets under "Challenge badge" in `CLAUDE.md`).

## 1. Blog post
- Create `blog/posts/day-NN-product-name.md` with front matter (`day`, `title`, `type`, `date`, `summary`, `price`, `link` and tags assigned in `data/launch-tags.json` (step 2b)). Format and voice: see `blog/README.md`.
- **Rule (5 Dec 2026): Open Graph image first.** Check the product's homepage for `og:image` (`curl -sL <link> | grep -i og:image`). If it has one, download it and use it as the post hero image, resized to 1600px wide with the aspect ratio kept (`blog/img/day-NN-name.webp`; `build.py` reads the real size). Only if there is no OG image, fall back to the screenshot below.
- Hero image: `python3 blog/make_images.py blog/posts/day-NN-name.md` screenshots the product's homepage (`link`) at 1600x1000 (`blog/img/day-NN-name.webp`, top of the post, `image:`). Check it looks right (no cookie banner or error page).
- **Thumbnail (rule 3 Dec 2026): a designed product profile image, NEVER a screenshot-derived one (they look ugly).** Draw the product's 160x160 icon `launch-icons/day-NN.svg` first (see 2b), then run `python3 blog/make_thumb.py blog/posts/day-NN-name.md`. It builds a 640x400 design-system card (yellow ground, framed icon, day label, product name) to `blog/img/day-NN-name-thumb.webp`, sets `thumb:` and refreshes `thumbs.json`.
- The blog list now shows each post in full (no previews), so the thumbnail is used by the home page, the daily social digest and community pages. Every post still needs one.
- **Rule (2 Dec 2026): EVERY product launch post has a product thumbnail image, including community (participant) posts.** Never publish or submit a launch without one. For community launches made through the MCP (`start_launch` / `submit_launch`), make a designed thumbnail (icon card as above, never a screenshot) and attach it with `upload_launch_image` before submitting. Also request the icon tile upload (spec under 2b) and attach it with `upload_launch_icon`; submission is blocked without it.
- Replace every `{{placeholder}}`, then run `python3 blog/build.py`.
- The launch post (the `malgordon` community launch, see Flow above) is the official launch notification. Use the slug `day-NN-product-title` (lowercase, hyphens, no punctuation) for the post and its URL.

## 2. Advent calendar
Removed (3 Dec 2026). There is no advent calendar page or entry any more.

## 2b. Home page listing: icon and category tags
- **Rule (5 Dec 2026): every launch needs an uploaded icon tile.** Spec: square, exactly **512 x 512 px**, **PNG or WebP**, **500 KB or less** (no JPG, GIF or SVG). Design-system colours, one simple glyph, solid background, art inside the centre 80 percent, no screenshots. Community launches upload it with the MCP `upload_launch_icon` tool or the Icon tile field on `/account/`; both reject anything off-spec and the launch cannot be submitted without it. The home page shows it first (shown at 104 px), then falls back to the drawn SVG below, then initials. Ask for the file when starting a launch.
The home page lists every launch (organiser and community) newest first: icon, title, description, category tags.
- Icon: add a square 160x160 SVG to `launch-icons/day-NN.svg` (design-system colours, 5px Midnight outlines, one simple glyph, no screenshots) and map it in `data/launch-icons.json` as `"username/day"`. Launches with no entry get an initials tile automatically.
- Tags: assign 2 or 3 from `data/launch-tag-list.json` in `data/launch-tags.json` as `"username/day"`. Community launches with no entry get automatic tags from `home-list.js`; correct them by adding an entry.

Digest signup card: `home-list.js` inserts a signup card between the 2nd and 3rd launch on the home page. It posts name and email to the existing signup worker (role `digest`), so subscribers are the `signups` rows with role `digest`. `worker/digest` emails them yesterday's launches at midnight Perth and serves the unsubscribe page (deploy steps in `worker/digest/README.md`).

## 3-5a. Social posts: daily digest (replaces per-push posting from 2 Dec 2026)
Social posting no longer fires when a blog post is pushed. `.github/workflows/social-digest.yml` runs on a schedule (Perth time):
- **00:00:** review every launch on the site from the previous day (blog post plus every participant's launch), build ONE combined image using each product's thumbnail (square for Instagram and Facebook, landscape for LinkedIn, 9:16 for the stories) and the captions (`python3 social/digest.py --render`; output `social/out/digest-YYYY-MM-DD.*`).
- **10:00:** post that digest to Instagram, Facebook, LinkedIn and the two stories through Buffer (`python3 social/digest.py --post`). Captions and the image badge say the products launched yesterday. State key `digest-YYYY-MM-DD` in `social/posted.json`.
- Manual run: Actions, "Daily launch digest", choose step and optional date (post step defaults to dry run). `social-post.yml` is now manual only. The sections below describe the old per-push flow, kept for the manual path and the image/caption details.

## (Old per-push flow) 3. Instagram post, 4. Facebook post, 5. LinkedIn post, 5a. Instagram and Facebook stories (automatic)
Order is fixed: blog post, Instagram, Facebook, LinkedIn, then the stories. Pushing the blog post to `main` triggers `.github/workflows/social-post.yml`, which first checks the day's advent entry exists (retired: the advent calendar no longer exists), then:
- renders the images from the post's front matter (`social/render.py`, design-system tokens only): square 1080x1080 for Instagram and Facebook, landscape 1200x628 for LinkedIn;
- posts it immediately to the 30products30days Instagram account, the Facebook page and Malcolm's personal LinkedIn through Buffer (`social/post.py`; Buffer mode shareNow, no queue delay) with the daily caption:
  ```
  Day NN of 30: Product name.   (NN is the day of the challenge, zero-padded: Day 01 of 30 ... Day 30 of 30)
  One sentence on what it is and who it is for.
  Price. Read the launch post: <blog post URL>   (https://30products30days.com/blog/<post-file-name>/)
  N of 30 shipped.
  #30products30days
  ```
- **Every product launched that day, not only Malcolm's.** `social/community.py` reads the public participants API (the data behind `/community/`) and lists each participant's launch for that day. When more than one product launched, the image becomes a list card (up to 5 rows square, 3 LinkedIn, 4 X, then "+N more") and the caption becomes:
  ```
  Day NN of 30: N products launched today.
  • Product name, by Maker. Price. <launch post link>   (Malcolm's: blog post; others: https://30products30days.com/u/<username>/day-NN/)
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
Commit the post, thumbnail and icon, and push to `main` on this repo. Pushing does not post to social: the daily digest picks launches up at 00:00 Perth, so push before midnight Perth.

## Posting via the MCP (for other builders, e.g. Marcus)
You can post your launch entry from Claude through the 30 Products 30 Days MCP instead of the website.
- Connect it once: in Claude, open Settings > Connectors, add the 30 Products 30 Days MCP, sign in with your challenge account, and enable it for the chat. It does not appear in a chat until it is enabled there.
- Server URL: `https://mcp.30products30days.com/mcp` (registrant page: https://30products30days.com/connect/). Sign in with your approved email.
- Other agents (same URL, same steps afterwards):
  - Codex CLI: `codex mcp add 30products --url https://mcp.30products30days.com/mcp`, then `codex mcp login 30products` and check `/mcp`.
  - Antigravity CLI: add to `~/.gemini/config/mcp_config.json`: `{"mcpServers":{"30products":{"serverUrl":"https://mcp.30products30days.com/mcp"}}}`, then `/mcp` to authenticate.
  - Grok CLI: `grok mcp add --transport http 30products https://mcp.30products30days.com/mcp` (or `/mcps` in a session).
  - Hermes Agent: `hermes mcp add 30products --url https://mcp.30products30days.com/mcp --auth oauth`, then `/reload-mcp`.
- Tell Claude explicitly: "Use the 30 Products 30 Days MCP to post my entry." If Claude says it cannot find it, ask it to search its tools for `30_Products_30_Days_MCP` (the tools are `get_style_guide`, `save_entry`, `publish_entry`, `upload_entry_image`, `upload_launch_icon`, `list_entries`). The tools may be deferred, so Claude has to search for them before use.
- Claude should call `get_style_guide` first, save with `save_entry`, show you the draft, and only call `publish_entry` once you approve.
- If Claude still cannot find it, the connector is not enabled for your account or chat. Post on the website instead and re-check the connector afterwards.

## Checklist
- [ ] Challenge badge on the product page
- [ ] Blog post built, no placeholders
- [ ] Home page icon and category tags added (step 2b)
- [ ] Hero screenshot (`image`) and designed icon thumbnail (`thumb`, no screenshots) made and the thumbnail shows in the blog list
- [ ] Launch pushed before midnight Perth so the next digest (image 00:00, social 10:00, email 00:00) includes it
- [ ] Participant sync run succeeded (`/u/malgordon/` shows the post)
- [ ] Committed and pushed
