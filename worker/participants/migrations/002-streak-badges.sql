-- Streak badges awarded to participants. Apply to an existing database with:
-- npx wrangler d1 execute 30p30d-participants --remote --file=migrations/002-streak-badges.sql
CREATE TABLE IF NOT EXISTS badges (
  participant_id INTEGER NOT NULL,
  badge TEXT NOT NULL,                      -- streak-3 | streak-10 | streak-20 | streak-30
  awarded_at INTEGER NOT NULL,
  seen INTEGER NOT NULL DEFAULT 0,          -- 1 once the participant has seen the "badge awarded" notice
  PRIMARY KEY (participant_id, badge)
);
