# Kestrel Strike promo video

25 s promo, wide (1920x1080) and portrait (1080x1920), cut on the beat of `public/audio/soundtrack.mp3` (174 BPM, section from 2:29 with the drop at 2:34).

Rebuild:
1. Copy `public/` to a scratch dir, add `window.__e=s=>eval(s);` after the opening `{` of the main script and `if(window.__skipR)return;` before the main render, serve it on :8080.
2. `tools/runall.sh w` and `tools/runall.sh p` capture gameplay with an autopilot bot in headless Chrome (virtual clock, 30 fps).
3. `python3 tools/edit.py w out.mp4` / `p` composes cuts, zooms, neon captions (Orbitron) and the URL. Shot list in `tools/shots.py`.

## Portrait promo v2 (22 Dec 2026)

`kestrel-strike-promo-portrait-v2.mp4`: 25 s, 1080x1920, about 60 cuts, played natively in portrait. Sources in `tools-v2/`.

Rebuild (needs `puppeteer-core`, Chrome, Python with numpy, scipy, opencv, Pillow; paths at the top of `lib.js`, `sfx.js`, `edit.py` and `mix.py` point at `/home/user/rec` and the repo clone, change them first):
1. `node simp.js <seed> 90000` for seeds 11 to 14 flies the whole game and logs its sound. The flights only repeat exactly on the same game code (main at 166040f); on newer code choose new moments in `cliplist.json`.
2. `node clips2.js <seed> 1.5 1 cap2` draws the clips at 1080x1920 with a closer camera; `node sfx.js simp/<seed>.audio.json 1 x <seed>` renders the game sounds for them.
3. `python3 mix.py` makes the sound; `python3 edit.py part <k> <n> out.mp4` draws the picture in slices to join with ffmpeg. Cuts and captions are in `shots.py`.

`kestrel-strike-promo-portrait-v2-small.mp4` is the same video at 23 MB (two-pass, 6.9 Mbps) for uploads with a size limit.

## Portrait promo v3 (22 Dec 2026)

`kestrel-strike-promo-portrait-v3.mp4`: 43 s, 23 MB. Slower cut with labelled chapters (your ship, terrain, enemies, power-ups, 8 bosses, nuke). One fast zoom at the start of each chapter, none elsewhere. Made as v2, but with `tools-v3/`: `CL=cl4.json node clips3.js <seed> 1.5 1 cap3`, `node hero.js 1.5 1 cap3/hero 92`, `node icons.js`, `CL=cl4.json node sfx3.js ...`, then `mix3.py` and `edit3.py` (cuts and labels in `shots3.py`; it also needs `edit.py`, `shots.py`, `lib.js`, `hook.js`, `bot.js` and `inject.js` from `tools-v2/`).

`kestrel-strike-promo-portrait-v4.mp4` is v3 with a new start: it opens on the Ironclaw fight (clip `ironclaw` from the v2 clip list), so the first frame and thumbnail are in-game action.

`kestrel-strike-promo-portrait-v5.mp4` (42 s) is v4 without the orbiting jet; `hero.js` is no longer needed.

## Wide v5 and thumbnails (24 Dec 2026)

`kestrel-strike-promo-wide-v5.mp4` (1920x1080, 42 s, 23 MB) is the same edit and sound as portrait v5. `clipsw.js` with `clw.json` draws the same flights at 16:9 into `capw`; run `edit3.py` with `WIDE=1`. `thumb.py` makes both thumbnails from close-ups drawn with `thw.json` and `thp.json` (`PRMAX=2`, dsf 2, into `th2w` and `th2p`). Use the `edit.py` in `tools-v3/`.
