const puppeteer = (() => { try { return require('puppeteer-core'); } catch (e) { return require('/home/claude/node_modules/puppeteer-core'); } })();
const fs = require('fs');
const BLOCK = /googletagmanager|google-analytics|sea\.marcusholmes\.me|stripe\.com|doubleclick/;
async function open(url, vp, init) {
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000,
    args: ['--no-sandbox', ...(process.env.HTTPS_PROXY ? ['--proxy-server=' + process.env.HTTPS_PROXY, '--proxy-bypass-list=127.0.0.1;localhost'] : []), '--autoplay-policy=no-user-gesture-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const page = await browser.newPage();
  await page.setViewport(vp);
  await page.setRequestInterception(true);
  page.on('request', r => {
    const u = r.url();
    // keep analytics, payments and score/leaderboard writes away from production
    if (BLOCK.test(u) || (r.method() !== 'GET' && !u.startsWith('data:'))) return r.abort();
    r.continue();
  });
  if (init) await page.evaluateOnNewDocument(init);
  page.on('pageerror', e => console.log('pageerror', e.message));
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  return { browser, page };
}
async function record(page, dir, fn) {
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const cdp = await page.target().createCDPSession();
  const frames = [];
  cdp.on('Page.screencastFrame', async f => {
    frames.push(f.metadata.timestamp);
    fs.writeFileSync(`${dir}/${String(frames.length).padStart(5, '0')}.jpg`, Buffer.from(f.data, 'base64'));
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1, maxWidth: 2000, maxHeight: 2000 });
  await fn();
  await cdp.send('Page.stopScreencast');
  fs.writeFileSync(`${dir}/times.json`, JSON.stringify(frames));
  console.log('frames', frames.length, 'secs', (frames[frames.length - 1] - frames[0]).toFixed(1));
}
// visible touch marker, like 'show taps' in a phone screen recording
async function tapMarkers(page) {
  await page.evaluate(() => {
    const st = document.createElement('style');
    st.textContent = '.__tap{position:fixed;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:rgba(255,255,255,.45);border:3px solid #fff;box-shadow:0 0 0 2px rgba(0,0,0,.25);pointer-events:none;z-index:2147483647;animation:__t .45s ease-out forwards}@keyframes __t{from{transform:scale(.5);opacity:1}to{transform:scale(1.3);opacity:0}}';
    document.head.appendChild(st);
    addEventListener('pointerdown', e => { const d = document.createElement('div'); d.className = '__tap'; d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 500); }, true);
  });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = { open, record, sleep, tapMarkers };
