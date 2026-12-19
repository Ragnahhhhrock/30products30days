const { open, record, sleep } = require('./lib');
const fs = require('fs');
(async () => {
  const { browser, page } = await open('http://127.0.0.1:9102/', { width: 390, height: 693, deviceScaleFactor: 2, isMobile: true, hasTouch: false });
  await sleep(2500);
  await page.screenshot({ path: 'jingle_title.png' });
  await page.keyboard.press('Space');
  await sleep(1500);
  // in-page bot: watches the ball and presses the real flipper keys, like a player would
  await page.evaluate(() => {
    const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true }));
    const down = { L: 0, R: 0 }, CODE = { L: 'KeyZ', R: 'Slash' };
    window.__events = [];
    setInterval(() => {
      const G = window.__G; if (!G || !G.eng) return;
      const e = G.eng, now = performance.now();
      for (const s of ['L', 'R']) if (down[s] && now > down[s]) { key('keyup', CODE[s]); down[s] = 0; }
      if (e.state === 'ready' && !G.pulling && !window.__plunging) {
        window.__plunging = true; key('keydown', 'Space');
        setTimeout(() => { key('keyup', 'Space'); window.__plunging = false; }, 700 + Math.random() * 300);
        return;
      }
      for (const f of e.flippers) {
        const ppm = f.x / f.body.getPosition().x;
        for (const b of e.balls) {
          const p = b.body.getPosition(), v = b.body.getLinearVelocity();
          const x = p.x * ppm, y = p.y * ppm;
          const x0 = Math.min(f.x, f.x + Math.cos(f.rest) * f.len) - 6, x1 = Math.max(f.x, f.x + Math.cos(f.rest) * f.len) + 6;
          if (x > x0 && x < x1 && y > f.y - 34 && y < f.y + 10 && v.y > -0.5 && !down[f.side]) {
            const side = f.side; down[side] = now + 220; key('keydown', CODE[side]);
          }
        }
      }
    }, 16);
  });
  await record(page, 'f_jingle', async () => { await sleep(60000); });
  const st = await page.evaluate(() => ({ score: __G.eng.score, state: __G.eng.state, ballNo: __G.eng.ballNo }));
  console.log(st);
  await browser.close();
})();
