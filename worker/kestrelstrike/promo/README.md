# Kestrel Strike promo video

25 s promo, wide (1920x1080) and portrait (1080x1920), cut on the beat of `public/audio/soundtrack.mp3` (174 BPM, section from 2:29 with the drop at 2:34).

Rebuild:
1. Copy `public/` to a scratch dir, add `window.__e=s=>eval(s);` after the opening `{` of the main script and `if(window.__skipR)return;` before the main render, serve it on :8080.
2. `tools/runall.sh w` and `tools/runall.sh p` capture gameplay with an autopilot bot in headless Chrome (virtual clock, 30 fps).
3. `python3 tools/edit.py w out.mp4` / `p` composes cuts, zooms, neon captions (Orbitron) and the URL. Shot list in `tools/shots.py`.
