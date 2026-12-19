const { open, record, sleep } = require('./lib');
const fs = require('fs');
const HOLES = +(process.argv[2] || 2);
(async () => {
  const { browser, page } = await open('http://127.0.0.1:9103/', { width: 390, height: 693, deviceScaleFactor: 1, isMobile: true, hasTouch: false }, () => {
    // slow-motion capture: the game's clock runs at 1/4 speed so the software renderer can keep up; sped back up in the edit
    const rn = performance.now.bind(performance), base = rn(); window.__SCALE = 0.25;
    performance.now = () => base + (rn() - base) * window.__SCALE;
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => raf(() => cb(performance.now()));
  });
  await sleep(4000);
  await page.screenshot({ path: 'putt_title.png' });
  // solver helpers: run the game's own physics() forward from a saved state, then put everything back
  await page.evaluate(() => {
    window.__snap = () => ({ ball: { ...ball, ramp: ball.ramp ? { ...ball.ramp } : null }, state, gt, strokes, sinkT, fallT, lastSurf,
      sl: sl ? { ...sl } : null, gate: dyn.gate.map(q => q.k), bri: dyn.bri.map(m => [m.x, m.y, m.px, m.py]),
      pat: dyn.pat.map(p => [p.x, p.vx, p.dir]), mov: dyn.mov.map(m => [m.x, m.y, m.vx, m.vy]), spin: dyn.spin.map(s => s.a) });
    window.__restore = s => { ball = { ...s.ball, ramp: s.ball.ramp ? { ...s.ball.ramp } : null }; state = s.state; gt = s.gt; strokes = s.strokes; sinkT = s.sinkT; fallT = s.fallT; lastSurf = s.lastSurf;
      if (sl && s.sl) Object.assign(sl, s.sl); dyn.gate.forEach((q, i) => q.k = s.gate[i]); dyn.bri.forEach((m, i) => [m.x, m.y, m.px, m.py] = s.bri[i]);
      dyn.pat.forEach((p, i) => [p.x, p.vx, p.dir] = s.pat[i]); dyn.mov.forEach((m, i) => [m.x, m.y, m.vx, m.vy] = s.mov[i]); dyn.spin.forEach((q, i) => q.a = s.spin[i]); };
    window.__sim = (ux, uy, pw, Taim) => { const physics = _phys;
      const s0 = __snap(); const bs = bounceSound; bounceSound = () => {};
      let res = { sunk: false, d: 1e9, t: 0 };
      try {
        strokes = 0; ball.vx = ball.vy = 0; state = 'aim';
        for (let t = 0; t < Taim; t += 1 / 240) physics(1 / 240);
        const sp = 40 + 330 * pw; ball.vx = ux * sp; ball.vy = uy * sp; state = 'roll';
        let t = 0;
        for (; t < 9; t += 1 / 240) {
          physics(1 / 240);
          if (state === 'sink') { res = { sunk: true, d: 0, t }; break; }
          if (state === 'fall') { res = { sunk: false, d: 1e8, t }; break; }
          if (state === 'aim') break;
        }
        if (!res.sunk && state !== 'fall') res = { sunk: false, d: Math.hypot(LV.hole[0] - ball.x, LV.hole[1] - ball.y), t };
      } finally { bounceSound = bs; __restore(s0); }
      return res;
    };
    const _phys = physics;
    physics = function (dt) {
      const f = window.__fire;
      if (f && gt >= f.at - 1e-9 && (state === 'aim')) { window.__fire = null; f.ev('pointerup', f.x, f.y); f.done(); }
      return _phys(dt);
    };
    window.__solve = (Taim) => {
      const all = [];
      const tryit = (a, pw) => { const ux = Math.cos(a * Math.PI / 180), uy = Math.sin(a * Math.PI / 180), r = __sim(ux, uy, pw, Taim);
        const o = { a, pw, ux, uy, score: r.sunk ? -1e6 + pw * 10 : r.d, ...r }; all.push(o); return o; };
      for (let a = 0; a < 360; a += 2) for (let pw = 0.12; pw <= 1.001; pw += 0.04) tryit(a, pw);
      if (!all.some(o => o.sunk)) {
        const top = all.slice().sort((x, y) => x.score - y.score).slice(0, 12);
        for (const c of top) for (let da = -2; da <= 2; da += 0.25) for (let dp = -0.04; dp <= 0.04; dp += 0.005) { const p = c.pw + dp; if (p > 0.1 && p <= 1) tryit(c.a + da, p); }
      }
      return all.sort((x, y) => x.score - y.score)[0];
    };
    // drag on the canvas like a finger, releasing exactly when the game clock reaches the planned moment
    window.__shoot = (sh, Taim) => new Promise(done => {
      const target = gt + Taim, b = camBasis(), len = sh.pw * 120;
      // solve r*sdx + f*(-sdy) = u*len  for screen drag (sdx, sdy)
      const det = b.r[0] * (-b.f[1]) - (-b.f[0]) * b.r[1];
      const sdx = (sh.ux * len * (-b.f[1]) - (-b.f[0]) * sh.uy * len) / det, sdy = (b.r[0] * sh.uy * len - sh.ux * len * b.r[1]) / det;
      const r = cv.getBoundingClientRect(), sx = r.left + r.width / 2, sy = r.top + r.height * 0.62;
      const ev = (type, x, y) => cv.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: 7, bubbles: true, pointerType: 'touch', isPrimary: true }));
      ev('pointerdown', sx, sy);
      const t0 = gt;
      (function tick() {
        const k = Math.min(1, (gt - t0) / (Taim * 0.8));
        ev('pointermove', sx - sdx * k, sy - sdy * k);
        if (k >= 1) { window.__fire = { at: target, x: sx - sdx, y: sy - sdy, ev, done }; } else requestAnimationFrame(tick);
      })();
    });
  });
  await page.evaluate(L => { startGame(); if (L) loadLevel(L); }, +(process.argv[3] || 0));
  await sleep(3000);
  const log = [];
  await record(page, 'f_putt', async () => {
    for (let shot = 0; shot < 20; shot++) {
      // wait for the ball to stop
      let st;
      for (let i = 0; i < 400; i++) {
        st = await page.evaluate(() => ({ state, lv, inGame }));
        if (st.state === 'done') { await sleep(2500); if (st.lv + 1 >= HOLES) { st.inGame = false; break; } await page.evaluate(() => nextHole()); await sleep(2500); continue; }
        if (st.state === 'aim' || !st.inGame) break; await sleep(100);
      }
      if (!st.inGame || st.lv >= HOLES) break;
      await sleep(700);
      const Taim = 0.9;
      const p0 = Date.now() / 1000;
      const sh = await page.evaluate(T => { paused = true; const s = __solve(T); return s; }, Taim);
      const p1 = Date.now() / 1000;
      log.push({ hole: st.lv, pause: [p0, p1], shot: sh });
      console.log('hole', st.lv + 1, 'plan', sh.a, sh.pw.toFixed(2), sh.sunk ? 'SINK' : 'd=' + sh.d.toFixed(1), 'solve', (p1 - p0).toFixed(1) + 's');
      await page.evaluate(() => { paused = false; });
      await page.evaluate((s, T) => __shoot(s, T), sh, Taim);
      await sleep(400);
      // wait for result
      for (let i = 0; i < 120; i++) { const s2 = await page.evaluate(() => state); if (s2 !== 'roll') break; await sleep(100); }
      const after = await page.evaluate(() => ({ state, lv, strokes }));
      log[log.length - 1].after = after; log[log.length - 1].tEnd = Date.now() / 1000;
      console.log(' ->', after);
      await sleep(3500);
    }
  });
  fs.writeFileSync('putt_log.json', JSON.stringify(log));
  await browser.close();
})();
