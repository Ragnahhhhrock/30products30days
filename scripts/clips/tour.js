// Generic product tour: open on a phone-sized screen, use it like a first-time visitor, record.
// Safety: every non-GET request is blocked (nothing is submitted, bought or signed up for), no typing into fields,
// only buttons that start or open the product are pressed.
const { open, record, sleep, tapMarkers } = require('./lib');
const fs = require('fs');
const list = JSON.parse(fs.readFileSync(process.argv[2]));
const OUT = process.env.CLIP_OUT || 'clip-rec'; fs.mkdirSync(OUT, { recursive: true });
// CLIP_VP=desktop (rule 20 Dec 2026, most visitors are on desktop): record on a 1280x720 desktop screen instead of a phone.
const DESK = process.env.CLIP_VP === 'desktop';
const VP = DESK ? { width: 1280, height: 720, deviceScaleFactor: 1, isMobile: false, hasTouch: false } : { width: 390, height: 693, deviceScaleFactor: 1, isMobile: true, hasTouch: false };
// CLIP_SLOW=N (20 Dec 2026): slow-motion capture. The page's clocks (performance.now, Date, requestAnimationFrame,
// timers, CSS/Web animations, media) run at 1/N speed so a GPU-less recorder (software rendering) can draw every frame;
// the tour's own pauses are N times longer, and the cut is sped back up N times (cut.py speed argument).
const SLOW = Math.max(1, +process.env.CLIP_SLOW || 1);
const zz = ms => sleep(ms * SLOW);
const slowInit = SLOW > 1 ? new Function(`
  const S = 1 / ${SLOW};
  const pn = performance.now.bind(performance), p0 = pn();
  performance.now = () => p0 + (pn() - p0) * S;
  const RD = Date, d0 = RD.now(), dn = RD.now.bind(RD);
  const now = () => Math.round(d0 + (dn() - d0) * S);
  function SD(...a) { if (!new.target) return new RD(now()).toString(); return a.length ? new RD(...a) : new RD(now()); }
  SD.prototype = RD.prototype; SD.now = now; SD.parse = RD.parse; SD.UTC = RD.UTC;
  window.Date = SD;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = cb => raf(() => cb(performance.now()));
  const st = window.setTimeout.bind(window), si = window.setInterval.bind(window);
  window.setTimeout = (f, ms, ...a) => st(f, (ms || 0) / S, ...a);
  window.setInterval = (f, ms, ...a) => si(f, (ms || 0) / S, ...a);
  document.addEventListener('play', e => { try { e.target.playbackRate = S; } catch (x) {} }, true);
`) : undefined;
const CTA = /^\s*(▶|►)?\s*(play( now| game| free| the game)?|start( game| playing| now| here)?|begin|tap to (play|start)|click to (play|start)|let'?s go|go!?|new game|try( it)?( now| free)?|demo|launch|enter|explore|open( the)? (app|map|game)|get started|continue|skip|got it|ok(ay)?|next|accept|i'?m ready|ready)\b/i;
const BAD = /(log ?in|sign ?(in|up)|register|subscribe|buy|pay|checkout|donate|stripe|cart|order|book|contact|github|download|install|share|tweet|email|delete|reset)/i;
(async () => {
  for (const [key, url] of list) {
    const slug = key.replace('/', '-');
    const res = { key, url, steps: [] };
    let browser;
    const killer = setTimeout(() => { res.err = 'timeout'; try { browser && browser.process() && browser.process().kill('SIGKILL'); } catch (e) {} }, 100000 * SLOW);
    try {
      const o = await open(url, VP, slowInit);
      browser = o.browser; const page = o.page;
      if (SLOW > 1) { const c = await page.target().createCDPSession(); await c.send('Animation.enable'); await c.send('Animation.setPlaybackRate', { playbackRate: 1 / SLOW }); }
      await zz(3000);
      await tapMarkers(page);
      await record(page, `${OUT}/${slug}`, async () => {
        await zz(1800);
        for (let round = 0; round < 2; round++) {
          const cta = await page.evaluate((ctaSrc, badSrc) => {
            const C = new RegExp(ctaSrc, 'i'), B = new RegExp(badSrc, 'i');
            const els = [...document.querySelectorAll('button,a,[role=button],input[type=button],input[type=submit],.btn,.button')];
            for (const el of els) {
              const t = (el.innerText || el.value || el.getAttribute('aria-label') || '').trim().slice(0, 40);
              const r = el.getBoundingClientRect(), href = el.getAttribute('href') || '';
              if (!t || r.width < 20 || r.height < 14 || r.bottom < 0 || r.top > innerHeight * 1.6) continue;
              if (el.type === 'submit' && el.form) continue;
              if (C.test(t) && !B.test(t) && !B.test(href) && !/^https?:/.test(href) && !/^mailto:/.test(href)) {
                el.scrollIntoView({ block: 'center' }); const q = el.getBoundingClientRect();
                return { t, x: q.left + q.width / 2, y: q.top + q.height / 2 };
              }
            }
            return null;
          }, CTA.source, BAD.source);
          if (!cta) break;
          await zz(500);
          await page.mouse.click(cta.x, cta.y); res.steps.push('click:' + cta.t);
          await zz(1800);
        }
        const cv = await page.evaluate(() => {
          const c = [...document.querySelectorAll('canvas')].map(c => c.getBoundingClientRect()).filter(r => r.width * r.height > innerWidth * innerHeight * 0.3)[0];
          return c ? { x: c.left + c.width / 2, y: c.top + c.height / 2, w: c.width, h: c.height } : null;
        });
        if (cv) {
          res.steps.push('canvas-play');
          const end = Date.now() + 8000 * SLOW; let i = 0;
          const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space', 'ArrowRight', 'ArrowLeft'];
          while (Date.now() < end) {
            const k = keys[i % keys.length];
            await page.keyboard.down(k); 
            const x = cv.x + (Math.random() - .5) * cv.w * .6, y = cv.y + (Math.random() - .3) * cv.h * .5;
            await page.mouse.move(x, y); await page.mouse.down(); await zz(120); await page.mouse.move(x + (Math.random() - .5) * 80, y - 40, { steps: 4 * SLOW }); await page.mouse.up();
            await zz(250); await page.keyboard.up(k); await zz(200); i++;
          }
        } else {
          res.steps.push('scroll');
          const H = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
          const target = Math.min(H, VP.height * 2.2), steps = 60;
          for (let s = 1; s <= steps; s++) { await page.evaluate(y => scrollTo(0, y), target * s / steps); await zz(70); }
          await zz(1200);
          for (let s = steps; s >= 0; s -= 3) { await page.evaluate(y => scrollTo(0, y), target * s / steps); await zz(40); }
          await zz(1200);
        }
      });
      res.title = await page.title();
      await page.screenshot({ path: `${OUT}/${slug}.end.jpg`, type: 'jpeg', quality: 70 });
    } catch (e) { res.err = String(e.message || e).slice(0, 200); }
    clearTimeout(killer);
    try { browser && await Promise.race([browser.close(), sleep(5000)]); } catch (e) {}
    console.log(JSON.stringify(res));
    fs.appendFileSync(`${OUT}/log.jsonl`, JSON.stringify(res) + '\n');
  }
})();
