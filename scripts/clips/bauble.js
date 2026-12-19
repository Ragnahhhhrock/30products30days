const { open, record, sleep, tapMarkers } = require('./lib');
const fs = require('fs');
(async () => {
  const { browser, page } = await open('http://127.0.0.1:9101/', { width: 390, height: 693, deviceScaleFactor: 2, isMobile: true, hasTouch: false });
  await sleep(1500);
  await tapMarkers(page);
  await page.click('#play');
  const log = []; const t0 = Date.now();
  await record(page, 'f_bauble', async () => {
    const end = Date.now() + 45000;
    while (Date.now() < end) {
      const s = await page.evaluate(() => {
        const g = __g(), r = document.getElementById('c').getBoundingClientRect();
        return { state: g.state, items: (g.state === 'play' ? g.items : []).filter(o => !o.dead && o.pop > .9 && !g.TYPES[o.type].bad)
          .map(o => ({ x: o.x + r.left, y: o.y + r.top, age: o.age, life: o.life, type: o.type })) };
      });
      if (s.state !== 'play') break;
      const t = s.items.filter(o => o.age > o.life * 0.5 || (o.type !== 'red' && o.age > .25)).sort((a, b) => (b.age / b.life) - (a.age / a.life))[0];
      if (t) { await page.mouse.click(t.x, t.y); log.push([(Date.now() - t0) / 1000, t.type]); await sleep(160); }
      await sleep(40);
    }
  });
  fs.writeFileSync('bauble_log.json', JSON.stringify(log));
  console.log(log.filter(l => l[1] !== 'red'));
  await browser.close();
})();
