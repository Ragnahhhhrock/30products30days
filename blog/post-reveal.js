// Scroll reveal for post body text: each paragraph, heading and list fades up as it scrolls into view.
// Blocks already on screen are left alone; no JavaScript or reduced motion means everything is simply visible.
(function () {
  var io = null;
  function reveal(root) {
    if (!("IntersectionObserver" in window)) return;
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    root = root || document;
    var blocks = Array.prototype.slice.call(root.querySelectorAll(".post > *:not(.rv-in)"));
    if (!blocks.length) return;
    if (!io) io = new IntersectionObserver(function (list) {
      list.forEach(function (c) {
        if (c.isIntersecting) { c.target.classList.add("rv-in"); io.unobserve(c.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.1 });
    blocks.forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return; // already in view
      el.classList.add("rv");
      io.observe(el);
    });
  }
  window.l30PostReveal = reveal;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { reveal(); });
  else reveal();
})();
