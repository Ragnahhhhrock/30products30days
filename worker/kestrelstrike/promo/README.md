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
