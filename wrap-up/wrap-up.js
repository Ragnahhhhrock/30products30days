// /wrap-up/: the page draws itself as you scroll, charts grow, numbers count up, clips play only while on screen, and there is confetti on load.
(function () {
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches, D = document;
  function all(s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); }
  D.querySelector(".wu-hero").classList.add("on");
  // clips
  var vio = new IntersectionObserver(function (L) { L.forEach(function (e) { var v = e.target;
    if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; if (!reduce) { var p = v.play(); if (p) p.catch(function () {}); } else v.controls = true; } else if (v.src) v.pause(); }); }, { rootMargin: "120px 0px" });
  all("video[data-src]").forEach(function (v) { vio.observe(v); });
  var film = D.querySelector(".wu-video video");
  if (film) { film.addEventListener("ended", function () { if (window.l30Confetti) l30Confetti(); }); film.addEventListener("play", function f() { film.removeEventListener("play", f); if (window.track) track("wrap_video_play"); }); }
  if (reduce) return;
  var s = D.createElement("script"); s.src = "/wrap-up/confetti.js?v=1"; s.onload = function () { setTimeout(l30Confetti, 650); }; D.head.appendChild(s);
  function count(b) { if (b.dataset.done) return; b.dataset.done = 1; var n = +b.dataset.count, t0 = performance.now(), T = 500 + Math.min(900, n * 14);
    (function f(t) { var p = Math.max(0, Math.min(1, (t - t0) / T)); b.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); else b.textContent = n; })(t0); }
  function ink(el) { var r = el.getBoundingClientRect(), cs = getComputedStyle(el), rad = parseFloat(cs.borderTopLeftRadius) || 20, NS = "http://www.w3.org/2000/svg", g = D.createElementNS(NS, "svg"), q = D.createElementNS(NS, "rect");
    g.setAttribute("class", "wu-ink"); g.setAttribute("aria-hidden", "true"); q.setAttribute("x", 0); q.setAttribute("y", 0); q.setAttribute("width", el.clientWidth); q.setAttribute("height", el.clientHeight); q.setAttribute("rx", rad); q.setAttribute("pathLength", 1);
    var dl = Math.min(6, +(cs.getPropertyValue("--i") || 0)) * 90; q.style.animationDelay = dl + "ms"; g.appendChild(q); el.appendChild(g);
    setTimeout(function () { el.classList.add("drawn"); all("[data-count]", el).forEach(count); setTimeout(function () { g.remove(); }, 260); }, dl + 560); }
  var io = new IntersectionObserver(function (L) { L.forEach(function (e) { if (!e.isIntersecting) return; var t = e.target; io.unobserve(t);
    if (t.classList.contains("draw")) return ink(t);
    t.classList.add("in"); if (t.classList.contains("wu-chart")) all("[data-count]", t).forEach(count); }); }, { rootMargin: "0px 0px -8% 0px", threshold: 0.04 });
  all(".draw,.wu-sec,.wu-chart,.pop").forEach(function (n) { io.observe(n); });
  setTimeout(function () { all(".wu-hero [data-count]").forEach(count); }, 1000);
})();
