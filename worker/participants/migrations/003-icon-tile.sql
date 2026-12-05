-- Icon tile for the home page launch list (512x512 PNG or WebP). Apply with:
-- npx wrangler d1 execute 30p30d-participants --remote --file=migrations/003-icon-tile.sql
ALTER TABLE entries ADD COLUMN icon_key TEXT;
