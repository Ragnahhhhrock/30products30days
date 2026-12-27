-- Comments on every post (27 Dec 2026). Safe to re-run. Apply BEFORE deploying the participants Worker:
-- npx wrangler d1 execute 30p30d-participants --remote --file=migrations/005-comments.sql
CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post TEXT NOT NULL,                        -- "<username>/<day>", "<username>/NN-bonus" or "blog/<slug>"
  participant_id INTEGER,                    -- set when a signed-in member commented, NULL for a visitor
  name TEXT NOT NULL,
  body TEXT NOT NULL,
  hidden INTEGER NOT NULL DEFAULT 0,         -- set by an admin only
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS comments_post ON comments (post, hidden, created_at);
