# Daily launch digest

Emails everyone who subscribed on the home page the launches from the day that just ended, at midnight Perth (cron `0 16 * * *` UTC). Subscribers are the rows of the `signups` table in the `30p30d-signups` D1 database with `role = 'digest'` (the home page card posts them through the `30p30d-signup` Worker). Nothing is sent when yesterday had no launches, and each day is sent once (`digest_log`).

## Deploy (one time)
1. `cd worker/digest`
2. `npx wrangler secret put UNSUB_SECRET` (any long random string; it signs unsubscribe links)
3. `npx wrangler secret put DIGEST_ADMIN_TOKEN` (any long random string; guards the preview and test routes)
4. `npx wrangler deploy`

The Worker creates its own two tables (`digest_unsub`, `digest_log`) on first run. Sending uses the same Cloudflare Email Service setup as the participants Worker (`contact@30products30days.com`).

## Check it before the first midnight
- Preview the email: `curl -H "Authorization: Bearer $DIGEST_ADMIN_TOKEN" "https://30products30days.com/digest/admin/preview?day=5" > preview.html`
- Send one test copy: `curl -X POST -H "Authorization: Bearer $DIGEST_ADMIN_TOKEN" "https://30products30days.com/digest/admin/test?day=5&to=you@example.com"` (does not touch the sent log)
- Run the whole send by hand: `POST /digest/admin/run?day=5` (add `&force=1` to resend a day that was already sent)

## Unsubscribe
Every email has an unsubscribe link and `List-Unsubscribe` headers. The link opens a confirm page at `/digest/unsubscribe`; the button adds the address to `digest_unsub`. A signed token stops anyone unsubscribing other people. Someone who unsubscribes and later fills in the card again stays unsubscribed until their row is removed from `digest_unsub`.
