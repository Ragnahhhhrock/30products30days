# Daily launch digest

Two scheduled runs each day (Perth has no daylight saving):
- **01:00 Perth (cron `0 17 * * *` UTC):** compiles every launch from the previous day, from all community members, each launch once (the organiser and Mal Gordon are the same person), and stores it in `digest_compiled`.
- **08:00 Perth (cron `0 0 * * *` UTC):** emails that list to everyone with `consent = 1` in the `signups` table of the `30p30d-signups` D1 database (minus `digest_unsub`), plus the optional `MONITOR_EMAIL` copy. Nothing is sent when there were no launches, and each day is sent once (`digest_log`).

The email is sent by this Worker through Cloudflare Email Service. No Gmail drafts are created.

Launches are read through the `PARTICIPANTS` service binding to the `30p30d-participants` Worker, not its public workers.dev address (requests to that address started failing on 18 Dec 2026 and stopped the digest until 24 Dec). Only the 08:00 cron emails. Logs are on: check the Worker's Observability tab if a digest is missed.

## Blog posts sent as email (27 Dec 2026)
Add `email: yes` to a blog post's front matter and publish it with today's date. The hourly check (10:15 to 17:15 Perth, `posts.js`) emails the whole post to every subscriber and every approved participant, one email per address, minus anyone who unsubscribed. Each post is sent once (`post_email_log`). A post not dated today is never sent.

## Deploy
Automatic: `.github/workflows/deploy-digest-worker.yml` deploys on every push to `worker/digest/` (repo secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`). Worker secrets persist across deploys. Manual route, one time:
1. `cd worker/digest`
2. `npx wrangler secret put UNSUB_SECRET` (any long random string; it signs unsubscribe links)
3. `npx wrangler secret put DIGEST_ADMIN_TOKEN` (any long random string; guards the preview and test routes)
4. `npx wrangler deploy`

The Worker creates its own two tables (`digest_unsub`, `digest_log`) on first run. Sending uses the same Cloudflare Email Service setup as the participants Worker (`contact@30products30days.com`).

## Checks
- Preview the email: `curl -H "Authorization: Bearer $DIGEST_ADMIN_TOKEN" "https://30products30days.com/digest/admin/preview?day=5" > preview.html`
- Send one test copy: `curl -X POST -H "Authorization: Bearer $DIGEST_ADMIN_TOKEN" "https://30products30days.com/digest/admin/test?day=5&to=you@example.com"` (does not touch the sent log)
- Run the whole send by hand: `POST /digest/admin/run?day=5` (add `&force=1` to resend a day that was already sent). `POST /digest/admin/compile?day=5` recompiles the stored list for a day.

## Unsubscribe
Every email has an unsubscribe link and `List-Unsubscribe` headers. The link opens a confirm page at `/digest/unsubscribe`; the button adds the address to `digest_unsub`. A signed token stops anyone unsubscribing other people. Someone who unsubscribes and later fills in the card again stays unsubscribed until their row is removed from `digest_unsub`.
