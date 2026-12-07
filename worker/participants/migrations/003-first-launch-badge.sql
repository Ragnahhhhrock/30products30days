-- First launch badge, awarded retrospectively to every participant who already has a published, visible post whose day has arrived.
-- Run after deploying the Workers (new posts are awarded automatically):
-- npx wrangler d1 execute 30p30d-participants --remote --file=migrations/003-first-launch-badge.sql
-- Safe to re-run: a badge is only ever inserted once. seen=0 so each member sees the "badge awarded" notice on /account/ once.
-- Day 1 = 28 Nov 2026 (Perth calendar date), matching START in index.js.
INSERT OR IGNORE INTO badges (participant_id, badge, awarded_at, seen)
SELECT e.participant_id, 'first-launch', MIN(e.updated_at), 0
FROM entries e
JOIN participants p ON p.id = e.participant_id
WHERE e.status = 'published' AND e.hidden = 0 AND p.status = 'approved'
  AND e.day <= CAST(julianday(date('now', '+8 hours')) - julianday('2026-11-27') AS INTEGER)
GROUP BY e.participant_id;
