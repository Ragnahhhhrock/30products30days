# Kestrel Strike

Neon tilt-shift canyon shooter, live at https://kestrelstrike.30products30days.com (day launch for 30 Products 30 Days).

- `public/` static game (Three.js r160 vendored), share image, icons, privacy and 404 pages.
- `src/worker.js` serves the assets and the global high score API: `POST /api/start` issues a run token, `POST /api/scores` logs one score per run, `GET /api/scores?n=10` returns the board. `GET /api/stats` returns the totals over every flight (games, enemies, bombs, shells, Kestrels lost, seconds) and `POST /api/stats` reports one flight's totals so far.
- D1 database `kestrelstrike-scores` (schema in `schema.sql`, already applied).
- Deploys from `.github/workflows/deploy-kestrelstrike.yml` on every push to main that touches this folder.
- GA4: put the Measurement ID in `<meta name="ga-id">` in `public/index.html`. Events: game_start, section_clear, game_over, score_submit, coffee_click.
