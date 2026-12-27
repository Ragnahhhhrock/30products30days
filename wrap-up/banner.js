// End-of-challenge notification on the home page and day pages (27 Dec 2026; replaces the Christmas banner, snow, lights and sleigh). To retire it, remove the script tag from index.html and run scripts/build_day_pages.py.
(function () {
  var main = document.querySelector("main"); if (!main) return;
  var css = ".wub{position:relative;overflow:hidden;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,420px);gap:var(--space-4);align-items:center;margin:var(--space-4) 0;padding:var(--space-4);background:var(--brand-flamingo);color:#0F1B3D;border:var(--border-w) solid var(--outline);border-radius:var(--radius-lg);box-shadow:var(--shadow-hard-md)}" +
    ".wub__k{display:inline-block;margin:0 0 12px;padding:6px 14px;background:#0F1B3D;color:#fff;border-radius:999px;font:700 13px/1 var(--font-body);letter-spacing:1.5px;text-transform:uppercase}" +
    ".wub h2{margin:0 0 10px;font:800 clamp(40px,6vw,68px)/.95 var(--font-display);letter-spacing:-.04em;color:#0F1B3D}.wub p{margin:0 0 20px;font-size:20px;line-height:1.45;max-width:44ch}" +
    ".wub__pic{display:block;transform:rotate(2deg);border:var(--border-w) solid #0F1B3D;border-radius:var(--radius-md);box-shadow:8px 8px 0 0 #0F1B3D;overflow:hidden}.wub__pic img{display:block;width:100%;height:auto}.wub__pic:focus-visible{outline:3px solid #0F1B3D;outline-offset:3px}" +
    "@media (max-width:760px){.wub{grid-template-columns:1fr}}" +
    "@media (prefers-reduced-motion:no-preference){.wub{animation:wub-in .6s cubic-bezier(.34,1.4,.64,1) both}.wub__pic{animation:wub-pic .7s cubic-bezier(.34,1.56,.64,1) .35s both}@keyframes wub-in{from{opacity:0;transform:translateY(-30px) scale(.97)}to{opacity:1;transform:none}}@keyframes wub-pic{from{opacity:0;transform:rotate(-14deg) scale(.6)}to{opacity:1;transform:rotate(2deg)}}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  var b = document.createElement("section"); b.className = "wub"; b.setAttribute("aria-label", "The challenge is finished");
  b.innerHTML = '<div><span class="wub__k">30 days done</span><h2>That\u2019s a wrap!</h2><p>4 makers, 30 days and a lot of games. Watch every launch in 60 seconds, then see the stats, the highs and the lows.</p><a class="l30-btn l30-btn--primary" href="/wrap-up/">See the wrap-up</a></div><a class="wub__pic" href="/wrap-up/" tabindex="-1" aria-hidden="true"><img src="/wrap-up/media/wrap-up-poster.jpg" alt="" width="1280" height="720"></a>';
  main.insertBefore(b, main.firstChild);
  try { if (sessionStorage.getItem("l30-wrap")) return; sessionStorage.setItem("l30-wrap", "1"); } catch (e) {}
  if (window.l30Confetti) setTimeout(function () { l30Confetti({ count: 150 }); }, 500);
})();
