/* Christmas Day mode. On at 00:00 Perth time on 25 Dec 2026, off from 1 Jan 2027. Add ?christmas=1 to the URL to preview Christmas Day, ?christmas=26 to 31 for a later day, ?christmas=0 to hide. */
(function () {
  var MSG = {
    label: '25 December',
    title: 'Merry Christmas from 30 Products 30 Days',
    body: 'Day 28 of 30. Thank you for building, launching and cheering each other on this month. Anything launched today earns the Christmas Day badge.'
  };
  function perthDate() {
    try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Perth', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
    catch (e) { return new Date(Date.now() + 8 * 36e5).toISOString().slice(0, 10); }
  }
  var q = new URLSearchParams(location.search).get('christmas');
  var today = perthDate(), preview = q === '1' ? 25 : (/^(2[5-9]|3[01])$/.test(q || '') ? +q : 0);
  if (!preview && (q === '0' || today < '2026-12-25' || today > '2026-12-31')) return;
  var date = preview || +today.slice(8);
  // After Christmas Day the badge line no longer applies; the challenge itself ends on 27 Dec (Day 30).
  if (date > 25) {
    MSG.label = date + ' December';
    MSG.body = (date <= 27 ? 'Day ' + (date + 3) + ' of 30. ' : 'That\u2019s all 30 days. ') + 'Thank you for building, launching and cheering each other on this month.';
  }

  var SPRITE = "<svg width=\"0\" height=\"0\" style=\"position:absolute\" aria-hidden=\"true\" focusable=\"false\"><defs><symbol id=\"xm-wreath\" viewBox=\"0 0 120 124\"><circle cx=\"60\" cy=\"60\" r=\"39\" fill=\"none\" stroke=\"#0F1B3D\" stroke-width=\"18\" class=\"ol\"/><circle cx=\"60\" cy=\"60\" r=\"39\" fill=\"none\" stroke=\"#4B5BFF\" stroke-width=\"11\"/><ellipse rx=\"7\" ry=\"12\" transform=\"rotate(0 60 60) translate(60 21) rotate(-28)\" fill=\"#4B5BFF\" stroke=\"#0F1B3D\" stroke-width=\"3\"/><ellipse rx=\"7\" ry=\"12\" transform=\"rotate(36 60 60) translate(60 21) rotate(28)\" fill=\"#4B5BFF\" stroke=\"#0F1B3D\" stroke-width=\"3\"/><ellipse rx=\"7\" ry=\"12\" transform=\"rotate(72 60 60) translate(60 21) rotate(-28)\" fill=\"#4B5BFF\" stroke=\"#0F1B3D\" stroke-width=\"3\"/><ellipse rx=\"7\" ry=\"12\" transform=\"rotate(108 60 60) translate(60 21) rotate(28)\" fill=\"#4B5BFF\" stroke=\"#0F1B3D\" stroke-width=\"3\"/><ellipse rx=\"7\" ry=\"12\" transform=\"rotate(144 60 60) translate(60 21) rotate(-28)\" fill=\"#4B5BFF\" stroke=\"#0F1B3D\" stroke-width=\"3\"/><ellipse rx=\"7\" ry=\"12\" transform=\"rotate(180 60 60) translate(60 21) rotate(28)\" fill=\"#4B5BFF\" stroke=\"#0F1B3D\" stroke-width=\"3\"/><ellipse rx=\"7\" ry=\"12\" transform=\"rotate(216 60 60) translate(60 21) rotate(-28)\" fill=\"#4B5BFF\" stroke=\"#0F1B3D\" stroke-width=\"3\"/><ellipse rx=\"7\" ry=\"12\" transform=\"rotate(252 60 60) translate(60 21) rotate(28)\" fill=\"#4B5BFF\" stroke=\"#0F1B3D\" stroke-width=\"3\"/><ellipse rx=\"7\" ry=\"12\" transform=\"rotate(288 60 60) translate(60 21) rotate(-28)\" fill=\"#4B5BFF\" stroke=\"#0F1B3D\" stroke-width=\"3\"/><ellipse rx=\"7\" ry=\"12\" transform=\"rotate(324 60 60) translate(60 21) rotate(28)\" fill=\"#4B5BFF\" stroke=\"#0F1B3D\" stroke-width=\"3\"/><circle r=\"4.5\" transform=\"rotate(18 60 60) translate(60 21)\" fill=\"#FF6F91\" stroke=\"#0F1B3D\" stroke-width=\"2.5\"/><circle r=\"4.5\" transform=\"rotate(90 60 60) translate(60 21)\" fill=\"#FF6F91\" stroke=\"#0F1B3D\" stroke-width=\"2.5\"/><circle r=\"4.5\" transform=\"rotate(162 60 60) translate(60 21)\" fill=\"#FF6F91\" stroke=\"#0F1B3D\" stroke-width=\"2.5\"/><circle r=\"4.5\" transform=\"rotate(234 60 60) translate(60 21)\" fill=\"#FF6F91\" stroke=\"#0F1B3D\" stroke-width=\"2.5\"/><circle r=\"4.5\" transform=\"rotate(306 60 60) translate(60 21)\" fill=\"#FF6F91\" stroke=\"#0F1B3D\" stroke-width=\"2.5\"/><g stroke=\"#0F1B3D\" stroke-width=\"3\" stroke-linejoin=\"round\"><path d=\"M60 99 L46 120 L54 118 L60 122 Z\" fill=\"#FF6F91\"/><path d=\"M60 99 L74 120 L66 118 L60 122 Z\" fill=\"#FF6F91\"/><ellipse cx=\"48\" cy=\"97\" rx=\"13\" ry=\"7\" transform=\"rotate(-24 48 97)\" fill=\"#FF6F91\"/><ellipse cx=\"72\" cy=\"97\" rx=\"13\" ry=\"7\" transform=\"rotate(24 72 97)\" fill=\"#FF6F91\"/><circle cx=\"60\" cy=\"99\" r=\"6\" fill=\"#FFD21F\"/></g></symbol><symbol id=\"xm-snowman\" viewBox=\"0 0 120 124\"><g stroke=\"#0F1B3D\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M44 62 L20 46 M16 50 L20 46 L18 40 M76 62 L100 46 M104 50 L100 46 L102 40\" fill=\"none\"/><circle cx=\"60\" cy=\"96\" r=\"26\" fill=\"#FFFFFF\"/><circle cx=\"60\" cy=\"60\" r=\"19\" fill=\"#FFFFFF\"/><circle cx=\"60\" cy=\"33\" r=\"15\" fill=\"#FFFFFF\"/><path d=\"M40 46 H80 V56 H40 Z\" fill=\"#FF6F91\" stroke-width=\"3\"/><path d=\"M72 56 L76 76 L84 74 L80 56 Z\" fill=\"#FF6F91\" stroke-width=\"3\"/><path d=\"M42 22 H78\" fill=\"none\" stroke-width=\"5\"/><rect x=\"48\" y=\"2\" width=\"24\" height=\"20\" rx=\"3\" fill=\"#4B5BFF\" stroke-width=\"3\"/><path d=\"M60 33 L77 36 L60 40 Z\" fill=\"#FFD21F\" stroke-width=\"3\"/></g><g fill=\"#0F1B3D\"><circle cx=\"54\" cy=\"30\" r=\"2.2\"/><circle cx=\"66\" cy=\"30\" r=\"2.2\"/><circle cx=\"60\" cy=\"68\" r=\"2.6\"/><circle cx=\"60\" cy=\"80\" r=\"2.6\"/><circle cx=\"60\" cy=\"98\" r=\"2.6\"/></g></symbol><symbol id=\"xm-reindeer\" viewBox=\"-4 -8 128 108\"><g stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M26 62 L22 90 M44 62 L44 90 M70 62 L74 90 M88 62 L92 90\" fill=\"none\" stroke=\"#0F1B3D\" stroke-width=\"7\"/><path d=\"M80 50 L94 28\" fill=\"none\" stroke=\"#0F1B3D\" stroke-width=\"24\"/><path d=\"M80 50 L94 28\" fill=\"none\" stroke=\"#FFFFFF\" stroke-width=\"16\"/><rect x=\"14\" y=\"40\" width=\"82\" height=\"30\" rx=\"15\" fill=\"#FFFFFF\" stroke=\"#0F1B3D\" stroke-width=\"4\"/><path d=\"M52 41 V69\" fill=\"none\" stroke=\"#4B5BFF\" stroke-width=\"7\"/><circle cx=\"14\" cy=\"48\" r=\"6\" fill=\"#FFFFFF\" stroke=\"#0F1B3D\" stroke-width=\"3.5\"/><path d=\"M92 12 L86 -2 M88 4 L80 0 M100 12 L106 -2 M104 4 L112 2\" fill=\"none\" stroke=\"#0F1B3D\" stroke-width=\"3.5\"/><circle cx=\"98\" cy=\"24\" r=\"13\" fill=\"#FFFFFF\" stroke=\"#0F1B3D\" stroke-width=\"4\"/><circle cx=\"109\" cy=\"29\" r=\"6.5\" fill=\"#FF6F91\" stroke=\"#0F1B3D\" stroke-width=\"3\"/><circle cx=\"99\" cy=\"21\" r=\"2.2\" fill=\"#0F1B3D\" stroke=\"none\"/></g></symbol><symbol id=\"xm-sleigh\" viewBox=\"0 0 160 100\"><g stroke=\"#0F1B3D\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8 86 H138 Q154 86 154 68\" fill=\"none\" stroke-width=\"5\"/><path d=\"M40 78 V86 M110 74 V86\" fill=\"none\" stroke-width=\"5\"/><circle cx=\"42\" cy=\"30\" r=\"15\" fill=\"#FFD21F\" stroke-width=\"4\"/><path d=\"M36 17 L42 10 L48 17\" fill=\"#FF6F91\" stroke-width=\"3.5\"/><path d=\"M60 34 L74 4 L94 30 Z\" fill=\"#FF6F91\" stroke-width=\"4\"/><rect x=\"58\" y=\"28\" width=\"38\" height=\"9\" rx=\"4.5\" fill=\"#FFFFFF\" stroke-width=\"3.5\"/><circle cx=\"74\" cy=\"4\" r=\"5.5\" fill=\"#FFFFFF\" stroke-width=\"3.5\"/><circle cx=\"77\" cy=\"40\" r=\"13\" fill=\"#FFFFFF\" stroke-width=\"4\"/><path d=\"M24 76 L30 44 Q32 36 40 36 H128 Q146 36 146 52 Q146 68 122 78 Z\" fill=\"#4B5BFF\" stroke-width=\"4\"/><path d=\"M33 56 H141\" fill=\"none\" stroke=\"#FFD21F\" stroke-width=\"6\"/><circle cx=\"72\" cy=\"42\" r=\"2\" fill=\"#0F1B3D\" stroke=\"none\"/><circle cx=\"82\" cy=\"42\" r=\"2\" fill=\"#0F1B3D\" stroke=\"none\"/></g></symbol><symbol id=\"xm-scene\" viewBox=\"0 0 450 112\"><path d=\"M146 70 H190 M268 66 H318\" stroke=\"#0F1B3D\" stroke-width=\"3.5\" stroke-linecap=\"round\" fill=\"none\"/><use href=\"#xm-sleigh\" x=\"0\" y=\"8\" width=\"160\" height=\"100\"/><use href=\"#xm-reindeer\" x=\"176\" y=\"2\" width=\"128\" height=\"108\"/><use href=\"#xm-reindeer\" x=\"318\" y=\"0\" width=\"128\" height=\"108\"/></symbol></defs></svg>";
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var dark = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.classList.add('christmas');
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }

  document.body.insertBefore(el(SPRITE), document.body.firstChild);

  /* Message banner above the hero */
  var snowOn = true;
  try { snowOn = localStorage.getItem('xmas-snow') !== 'off'; } catch (e) {}
  function snowLabel() { return snowOn ? 'Turn snow off' : 'Turn snow on'; }
  var hero = document.querySelector('.home-hero'), main = document.querySelector('main');
  var banner = el('<section class="xmas-banner" aria-label="Christmas message">' +
    '<svg viewBox="0 0 120 124" aria-hidden="true"><use href="#xm-wreath"/></svg>' +
    '<div class="xmas-banner__txt"><span class="label">' + esc(MSG.label) + '</span><h2>' + esc(MSG.title) + '</h2><p>' + esc(MSG.body) + '</p>' +
    '<div class="xmas-banner__acts"><a class="xmas-btn xmas-btn--go" href="/products/?category=christmas">See the Christmas launches</a>' +
    (reduce ? '' : '<button class="xmas-btn" type="button">' + snowLabel() + '</button>') + '</div></div>' +
    '<svg viewBox="0 0 120 124" aria-hidden="true"><use href="#xm-snowman"/></svg></section>');
  if (hero && hero.parentNode) hero.parentNode.insertBefore(banner, hero); else if (main) main.insertBefore(banner, main.firstChild);
  if (hero) hero.appendChild(el('<div class="xmas-wreath" aria-hidden="true"><svg viewBox="0 0 120 124"><use href="#xm-wreath"/></svg></div>'));

  /* Lights under the header */
  var nav = document.querySelector('.site-nav');
  var lights = el('<div class="xmas-lights" aria-hidden="true"><svg></svg></div>');
  if (nav && nav.parentNode) nav.parentNode.insertBefore(lights, nav.nextSibling); else document.body.insertBefore(lights, document.body.firstChild);
  function buildLights() {
    var w = document.documentElement.clientWidth, n = Math.max(6, Math.floor(w / 44)), step = (w - 16) / n, cols = ['#FFD21F', '#FF6F91', '#4B5BFF', '#FFFFFF'], d = 'M0 4', b = '';
    for (var i = 0; i <= n; i++) {
      var x = 8 + i * step, y = i % 2 ? 28 : 18;
      if (i > 0) d += ' Q' + (8 + (i - 0.5) * step) + ' ' + 26 + ' ' + x + ' 4';
      b += '<g><line x1="' + x + '" y1="4" x2="' + x + '" y2="' + (y - 6) + '" stroke="#0F1B3D" stroke-width="3"/><circle cx="' + x + '" cy="' + y + '" r="7" fill="' + cols[i % 4] + '" stroke="#0F1B3D" stroke-width="3" style="animation-delay:' + ((i % 5) * 0.35) + 's"/></g>';
    }
    var s = lights.firstElementChild; s.setAttribute('viewBox', '0 0 ' + w + ' 46'); s.innerHTML = '<path d="' + d + '" fill="none" stroke="#0F1B3D" stroke-width="3"/>' + b;
  }
  buildLights();

  /* Snow */
  var cv = el('<canvas class="xmas-snow" aria-hidden="true"></canvas>'), ctx = cv.getContext('2d'), flakes = [], raf = 0, W = 0, H = 0;
  document.body.appendChild(cv);
  function size() {
    W = window.innerWidth; H = window.innerHeight; var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.min(110, Math.round(W * H / 14000)); flakes = [];
    for (var i = 0; i < n; i++) { var s = 1.6 + Math.random() * 3; flakes.push({ x: Math.random() * W, y: Math.random() * H, r: s, v: 0.35 + s * 0.22, p: Math.random() * 6.28, a: 0.25 + Math.random() * 0.4 }); }
    buildLights();
  }
  function draw(t) {
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = dark ? '#F2F5FA' : '#FFFFFF'; ctx.strokeStyle = dark ? '#F2F5FA' : '#0F1B3D'; ctx.lineWidth = 1.5;
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      if (!reduce) { f.y += f.v; f.x += Math.sin(t / 1100 + f.p) * f.a; if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; } if (f.x < -6) f.x = W + 6; if (f.x > W + 6) f.x = -6; }
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill(); ctx.stroke();
    }
  }
  function loop(t) { draw(t); raf = requestAnimationFrame(loop); }
  function start() { cancelAnimationFrame(raf); if (reduce) draw(0); else raf = requestAnimationFrame(loop); }
  function stop() { cancelAnimationFrame(raf); ctx.clearRect(0, 0, W, H); }
  size(); if (snowOn) start();
  window.addEventListener('resize', function () { size(); if (snowOn) start(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) cancelAnimationFrame(raf); else if (snowOn) start(); });
  var btn = banner.querySelector('button.xmas-btn');
  if (btn) btn.addEventListener('click', function () {
    snowOn = !snowOn; btn.textContent = snowLabel();
    try { localStorage.setItem('xmas-snow', snowOn ? 'on' : 'off'); } catch (e) {}
    snowOn ? start() : stop();
  });

  /* Santa's sleigh flies across once per visit */
  if (!reduce) {
    var sl = el('<svg class="xmas-sleigh" viewBox="0 0 450 112" role="img" aria-label="Santa and two reindeer pulling a sleigh"><use href="#xm-scene"/></svg>');
    document.body.appendChild(sl);
    sl.addEventListener('animationend', function () { sl.remove(); });
  }
})();
