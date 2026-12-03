# Product launch workflow

Run this for every new product launch (one per day, Day 1 = 28 Nov 2026, Perth time). Everything must conform to `design-system/README.md` and `design-system/tokens.json`. Do not put "built with Claude" in promotional material unless explicitly told to.

Inputs needed: day number, product name, type (Digital / Physical / Service), one-sentence summary, price, product URL.

## 0. Badge
Before launch, make sure the product's page carries the challenge badge (snippets under "Challenge badge" in `CLAUDE.md`).

## 1. Blog post
- Create `blog/posts/day-NN-product-name.md` with front matter (`day`, `title`, `type`, `date`, `summary`, `price`, `link`). Format and voice: see `blog/README.md`.
- Make the product images: `python3 blog/make_images.py blog/posts/day-NN-name.md`. It screenshots the product's homepage (`link`) at 1600x1000 (`blog/img/day-NN-name.webp`, shown at the top of the post) and saves a 640x400 thumbnail (`blog/img/day-NN-name-thumb.webp`), adding `image:` and `thumb:` to the front matter. Check both look right (no cookie banner or error page).
- The thumbnail replaces the summary text in the blog list, so every post needs one.
- **Rule (2 Dec 2026): EVERY product launch post has a product thumbnail image, including community (participant) posts.** Never publish or submit a launch without one. For community launches made through the MCP (`start_launch` / `submit_launch`), make a thumbnail from the product's homepage and attach it with `upload_launch_image` before submitting.
- Replace every `{{placeholder}}`, then run `python3 blog/build.py`.
- The blog post is the official launch notification.

## 2. Advent calendar entry
Follow "Advent calendar entries" in `CLAUDE.md`:
- Doors are generated: run `python3 advent/build_advent.py` (also runs at midnight Perth). It puts the launch in that day's door with its image linked to the product URL (not the blog post) and sets `data-post="1"`.
- Re-run `python3 blog/build.py` and check the door opens on its date.

### Community launches in the advent calendar (automatic, midnight)
The advent calendar has one door per day, and each door holds every launch made that day: the organiser's and every community member's, each with its image linked to the product's own URL, the maker's name and a "Read the post" link. `.github/workflows/advent-daily.yml` runs `python3 advent/build_advent.py` at 00:05 Perth (16:05 UTC) every day, pulls the participants API, saves launch images to `advent/thumbs/launches/`, rewrites the doors and the hero counter in `advent/index.html`, and commits only when something changed. Do not hand-edit the doors; edit the script. It can also be run by hand (Actions, "Advent calendar daily compile").

## 2b. Home page listing: icon and category tags
The home page lists every launch (organiser and community) newest first: icon, title, description, category tags.
- Icon: add a square 160x160 SVG to `launch-icons/day-NN.svg` (design-system colours, 5px Midnight outlines, one simple glyph, no screenshots) and map it in `data/launch-icons.json` as `"username/day"`. Launches with no entry get an initials tile automatically.
- Tags: assign 2 or 3 from `data/launch-tag-list.json` in `data/launch-tags.json` as `"username/day"`. Community launches with no entry get automatic tags from `home-list.js`; correct them by adding an entry.

Digest signup card: `home-list.js` inserts a signup card between the 2nd and 3rd launch on the home page. It posts name and email to the existing signup worker (role `digest`), so subscribers are the `signups` rows with role `digest`. `worker/digest` emails them yesterday's launches at midnight Perth and serves the unsubscribe page (deploy steps in `worker/digest/README.md`).

## 3-5a. Social posts: daily digest (replaces per-push posting from 2 Dec 2026)
Social posting no longer fires when a blog post is pushed. `.github/workflows/social-digest.yml` runs on a schedule (Perth time):
- **00:00:** review every launch on the site from the previous day (blog post plus every participant's launch), build ONE combined image using each product's thumbnail (square for Instagram and Facebook, landscape for LinkedIn, 9:16 for the stories) and the captions (`python3 social/digest.py --render`; output `social/out/digest-YYYY-MM-DD.*`).
- **10:00:** post that digest to Instagram, Facebook, LinkedIn and the two stories through Buffer (`python3 social/digest.py --post`). Captions and the image badge say the products launched yesterday. State key `digest-YYYY-MM-DD` in `social/posted.json`.
- Manual run: Actions, "Daily launch digest", choose step and optional date (post step defaults to dry run). `social-post.yml` is now manual only. The sections below describe the old per-push flow, kept for the manual path and the image/caption details.
- The advent calendar entry is still required for each launch, but nothing now blocks or triggers on it.

## (Old per-push flow) 3. Instagram post, 4. Facebook post, 5. LinkedIn post, 5a. Instagram and Facebook stories (automatic)
Order is fixed: blog post, advent entry, Instagram, Facebook, LinkedIn, then the stories. Push the blog post and the advent entry together (or the advent entry first). Pushing the blog post to `main` triggers `.github/workflows/social-post.yml`, which first checks the day's advent entry exists (it stops and posts nothing if not), then:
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
Pushing the blog post to `main` also runs `.github/workflows/sync-participant.yml`, which publishes the same post to `/u/malgordon/` (blog list, post page and advent door) through the Worker's `POST /api/sync/entry` (`social/sync_participant.py`). Requires repo secret `PARTICIPANT_SYNC_TOKEN` = Worker secret `SYNC_TOKEN`. The door opens on its date (Perth time); public pages cache for 5 minutes. Test with the workflow's manual run (`dry_run` on).

## 6. Commit and push
Commit the blog post, advent entry and thumbnail, and push to `main` on this repo. This push triggers the social posts.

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
- [ ] Challenge badge on the product page
- [ ] Blog post built, no placeholders
- [ ] Home page icon and category tags added (step 2b)
- [ ] Product screenshot + thumbnail made (`image`, `thumb`) and the thumbnail shows in the blog list
- [ ] Advent thumbnail + link + `data-post="1"`
- [ ] Social workflow run succeeded (Instagram, Facebook, LinkedIn, Instagram story, Facebook story)
- [ ] Participant sync run succeeded (`/u/malgordon/` shows the post)
- [ ] Committed and pushed
