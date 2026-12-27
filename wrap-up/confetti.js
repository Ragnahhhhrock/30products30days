// Confetti in the design-system colours. window.l30Confetti(): two side cannons, then it clears itself. Nothing under reduced motion.
window.l30Confetti = function (o) {
  o = o || {};
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var c = document.createElement("canvas"), x = c.getContext("2d"), W = innerWidth, H = innerHeight, d = Math.min(devicePixelRatio || 1, 2), P = [], C = ["#FFD21F", "#FF6F91", "#4B5BFF", "#FFFFFF"], last = 0, t0 = 0;
  c.className = "wu-confetti"; c.setAttribute("aria-hidden", "true"); c.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:50";
  c.width = W * d; c.height = H * d; x.scale(d, d); document.body.appendChild(c);
  var n = o.count || Math.min(260, Math.round(W / 5)), k = Math.max(.7, Math.min(1.25, H / 850));
  for (var i = 0; i < n; i++) { var L = i % 2, a = (L ? -1 : 1) * (.25 + Math.random() * .75), v = (900 + Math.random() * 900) * k;
    P.push({ x: L ? W + 10 : -10, y: H * (.75 + Math.random() * .2), vx: Math.sin(a) * v, vy: -Math.cos(a) * v, s: 7 + Math.random() * 9, r: Math.random() * 6, w: (Math.random() - .5) * 14, c: C[i % 4], o: i % 5 === 0, t: Math.random() * .7 }); }
  (function f(t) {
    if (!t0) t0 = last = t; var e = (t - t0) / 1000, dt = Math.min(.04, (t - last) / 1000), live = 0; last = t; x.clearRect(0, 0, W, H);
    P.forEach(function (p) { if (e < p.t) { live = 1; return; } if (p.y > H + 30 && p.vy > 0) return; live = 1;
      p.vy += 1150 * dt; p.vx *= 1 - .9 * dt; p.vy = Math.min(p.vy, 420); p.x += (p.vx + Math.sin(e * 3 + p.r) * 40) * dt; p.y += p.vy * dt; p.r += p.w * dt;
      x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.strokeStyle = "#0F1B3D"; x.lineWidth = 1.5; x.beginPath();
      if (p.o) x.arc(0, 0, p.s / 2, 0, 7); else { var h = p.s * .6 * Math.abs(Math.cos(p.r * 1.7)) + 1.5; x.rect(-p.s / 2, -h / 2, p.s, h); } x.fill(); x.stroke(); x.restore(); });
    if (live && e < 9) requestAnimationFrame(f); else c.remove();
  })(performance.now());
};
