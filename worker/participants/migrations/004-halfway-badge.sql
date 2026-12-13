-- "Made it half way" badge, awarded retrospectively to every approved participant with a published, visible post on each of days 1 to 15.
-- Run after deploying both Workers (new posts are awarded automatically):
-- npx wrangler d1 execute 30p30d-participants --remote --file=migrations/004-halfway-badge.sql
-- Safe to re-run: a badge is only ever inserted once. seen=0 so each member sees the "badge awarded" notice on /account/ once.
-- Day 1 = 28 Nov 2026 (Perth calendar date), so day 15 opens on 12 Dec 2026.
INSERT OR IGNORE INTO badges (participant_id, badge, awarded_at, seen)
SELECT e.participant_id, 'halfway', MAX(e.updated_at), 0
FROM entries e
JOIN participants p ON p.id = e.participant_id
WHERE e.status = 'published' AND e.hidden = 0 AND p.status = 'approved' AND e.day BETWEEN 1 AND 15
  AND CAST(julianday(date('now', '+8 hours')) - julianday('2026-11-27') AS INTEGER) >= 15
GROUP BY e.participant_id
HAVING COUNT(DISTINCT e.day) = 15;
