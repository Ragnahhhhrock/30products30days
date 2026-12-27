// Blog list: every post in full, newest first by time of post, 10 per page.
// Merges this blog's posts (/blog/posts.json) with every community launch (participants API), then applies the
// category pill (?tag=), the post-type sub-menu (?type=launch|non-launch) and the page (?page=).
(function () {
  var root = document.getElementById("blog-list");
  if (!root) return;
  var PER = parseInt(root.getAttribute("data-per-page"), 10) || 10;
  var OWNER = root.getAttribute("data-owner");
  var menuEl = document.getElementById("blog-menu"), statusEl = document.getElementById("blog-status");
  var entriesEl = document.getElementById("blog-entries"), pagerEl = document.getElementById("blog-pager");
  var KINDS = [["all", "All posts"], ["launch", "Launch posts"], ["non-launch", "Non-launch posts"]];
  var PERTH = 8 * 36e5, MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var RULES = [ // same keyword rules as the home page (home-list.js) for launches with no assigned tags
    ["Games", /\b(game|games|pinball|arcade|shooter|multiplayer|strategy game)\b/i], ["Puzzles", /\b(puzzle|puzzles|crossword|scrabble)\b/i],
    ["Christmas", /\b(christmas|xmas|santa|bauble|baubles|advent)\b/i], ["Video", /\b(video|videos|film|teleprompter|animation)\b/i],
    ["Photos", /\b(photo|photos|picture|pictures|selfie)\b/i], ["Creative tools", /\b(creator|maker|generator|editor|designer)\b/i],
    ["Productivity", /\b(productivity|planner|todo|tracker|organi[sz]er|scheduler)\b/i], ["Education", /\b(learn|lesson|course|teach|tutorial|quiz|study)\b/i],
    ["Health", /\b(fitness|workout|health|sleep|meditation|diet)\b/i], ["Finance", /\b(budget|money|invoice|finance|tax|savings)\b/i],
    ["Writing", /\b(writing|newsletter|ebook|blog)\b/i], ["Music", /\b(music|audio|song|podcast)\b/i],
    ["AI", /\b(ai|chatbot|gpt|llm|agent|agents)\b/i], ["Web", /\b(website|web app|browser|wordpress|saas|client|ssh)\b/i]
  ];
  var items = [], tagOrder = [], loadState = "loading", st = readState();

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function slug(t) { return String(t).toLowerCase().replace(/ /g, "-"); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }

  function readState() {
    var q = new URLSearchParams(location.search), type = q.get("type") || q.get("category") || "all"; // ?category= is the old link format
    if (type !== "launch" && type !== "non-launch") type = "all";
    var page = parseInt(q.get("page") || root.getAttribute("data-page"), 10);
    return { tag: q.get("tag") || "", type: type, page: page > 0 ? page : 1 };
  }
  function href(s) {
    var q = [];
    if (s.tag) q.push("tag=" + encodeURIComponent(s.tag));
    if (s.type !== "all") q.push("type=" + s.type);
    if (s.page > 1) q.push("page=" + s.page);
    return "/blog/" + (q.length ? "?" + q.join("&") : "");
  }
  function match(it, tag, type) { return (!tag || it.tags.map(slug).indexOf(tag) >= 0) && (type === "all" || it.kind === type); }

  function badge(n) {
    var t = pad(n);
    return '<svg class="l30-badge" width="64" height="64" viewBox="0 0 120 120" role="img" aria-label="Day ' + t + '"><circle cx="54" cy="58" r="46" fill="#0F1B3D"/><circle cx="48" cy="52" r="46" fill="#FFD21F" stroke="#0F1B3D" stroke-width="5"/><text x="48" y="68" text-anchor="middle" font-family="var(--font-display)" font-weight="800" font-size="50" letter-spacing="-3" fill="#0F1B3D">' + t + '</text><path d="M100 6 L104 18 L116 22 L104 26 L100 38 L96 26 L84 22 L96 18 Z" fill="#FF6F91" stroke="#0F1B3D" stroke-width="3" stroke-linejoin="round"/></svg>';
  }
  function niceWhen(ms) {
    var d = new Date(ms + PERTH), h = d.getUTCHours() % 12 || 12;
    return d.getUTCDate() + " " + MONTHS[d.getUTCMonth()] + " " + d.getUTCFullYear() + ", " + h + ":" + pad(d.getUTCMinutes()) + " " + (d.getUTCHours() < 12 ? "am" : "pm") + " AWST";
  }
  function tagsFor(e, assigned) {
    var text = [e.product_name, e.pitch].join(" ");
    var raw = assigned[e.username + "/" + (e.key || e.day)] || RULES.filter(function (r) { return r[1].test(text); }).map(function (r) { return r[0]; }), mf = raw.indexOf("Mobile first") >= 0; // Mobile first sits outside the 3-tag cap
    var t = raw.filter(function (x) { return x !== "Mobile first"; }).slice(0, 3);
    if (e.type && e.type !== "Digital" && t.indexOf(e.type) < 0) t.unshift(e.type);
    if (!t.length) t = [e.type || "Digital"];
    t = t.slice(0, 3);
    if (mf) t.push("Mobile first");
    return t;
  }
  function communityHtml(x, e, tags, ms) {
    var t = pad(e.day) + (e.bonus ? " bonus" : ""), slot = e.key || pad(e.day), url = "/u/" + encodeURIComponent(x.username) + "/day-" + slot + "/", title = "Day " + t + ": " + (e.product_name || "Untitled");
    var link = /^https:\/\//.test(e.product_url || "") ? e.product_url : "";
    var shot = e.image ? '<figure class="shot"><img src="' + esc(L30.img(e.image)) + '" alt="' + esc(e.product_name) + '" width="1600" height="1000" loading="lazy"></figure>' : "";
    return '<article class="panel entry" id="' + esc(x.username + "-day-" + slot) + '"><header class="entry__head">' + badge(e.day) + "<div>" +
      '<div class="meta"><span class="pill">Launch</span><span class="pill">By ' + esc(x.display_name) + "</span>" +
      tags.map(function (g) { return '<a class="pill tc-' + esc(slug(g)) + '" href="/blog/?tag=' + esc(slug(g)) + '">' + esc(g) + "</a>"; }).join("") +
      '<time datetime="' + new Date(ms).toISOString() + '">' + niceWhen(ms) + "</time></div>" +
      '<h2 class="entry__title"><a href="' + esc(url) + '">' + esc(title) + "</a></h2></div></header>" + shot +
      '<div class="post">' + String(L30.md(e.body)).replace(/<(\/?)h2>/g, "<$1h3>") + "</div>" +
      '<article class="l30-card"><header class="l30-card__head"><span class="l30-card__day">Day ' + t + '</span><span class="l30-card__type">' + esc(e.type || "Digital") + "</span></header>" +
      '<div class="l30-card__body"><h3 class="l30-card__title">' + esc(e.product_name) + '</h3><p class="l30-card__text">' + esc(e.pitch) + "</p>" +
      '<div class="l30-card__foot">' + (link ? '<a class="l30-btn l30-btn--primary" href="' + esc(link) + '" rel="noopener nofollow ugc">Grab it</a>' : "") + "</div></div></article>" +
      '<p class="entry__link"><a href="' + esc(url) + '#comments">Leave a comment</a> &middot; <a href="' + esc(url) + '">Permalink and share options</a></p></article>';
  }

  // Scroll reveal: each entry below the fold rises and fades in as it enters the viewport. Skipped for reduced motion.
  // Typewriter title: one character at a time, whole title in about a second. The link keeps the full text for screen readers.
  function typeTitle(entry, startMs) {
    var a = entry.querySelector(".entry__title a");
    if (!a) return;
    var text = a.textContent, step = Math.min(40, 1100 / Math.max(text.length, 1));
    a.setAttribute("aria-label", text);
    a.textContent = "";
    Array.prototype.forEach.call(text, function (c, i) {
      var sp = document.createElement("span");
      sp.className = "ch"; sp.setAttribute("aria-hidden", "true");
      sp.style.transitionDelay = Math.round(startMs + i * step) + "ms";
      sp.textContent = c;
      a.appendChild(sp);
    });
    entry.classList.add("typed");
  }

  var revealIO = null;
  function revealOnScroll() {
    if (revealIO) { revealIO.disconnect(); revealIO = null; }
    if (!("IntersectionObserver" in window) || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    var els = Array.prototype.slice.call(entriesEl.querySelectorAll(".entry"));
    revealIO = new IntersectionObserver(function (list) {
      list.forEach(function (c) { if (c.isIntersecting) { c.target.classList.add("is-in"); revealIO.unobserve(c.target); } });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.05 });
    els.forEach(function (el) {
      var onScreen = el.getBoundingClientRect().top < window.innerHeight * 0.88;
      typeTitle(el, onScreen ? 150 : 350);
      if (onScreen) { setTimeout(function () { el.classList.add("is-in"); }, 60); return; } // already on screen: type the title only
      el.classList.add("reveal");
      revealIO.observe(el);
    });
  }

  function render() {
    var s = st, tag = s.tag;
    var tagCounts = {}, names = {};
    items.forEach(function (it) { it.tags.forEach(function (g) { names[slug(g)] = g; }); });
    var order = tagOrder.map(slug).filter(function (k) { return names[k]; });
    Object.keys(names).sort().forEach(function (k) { if (order.indexOf(k) < 0) order.push(k); });
    function pill(label, count, h, current, tc) {
      if (!count && !current) return '<li><span class="l30-btn l30-btn--off" aria-disabled="true">' + esc(label) + " (0)</span></li>";
      return '<li><a class="l30-btn' + (tc ? " tc-" + esc(tc) : "") + '" href="' + h + '"' + (current ? ' aria-current="page"' : "") + ">" + esc(label) + " (" + count + ")</a></li>";
    }
    var tp = pill("All", items.filter(function (i) { return match(i, "", s.type); }).length, href({ tag: "", type: s.type, page: 1 }), !tag);
    order.forEach(function (k) { tp += pill(names[k], items.filter(function (i) { return match(i, k, s.type); }).length, href({ tag: k, type: s.type, page: 1 }), tag === k, k); });
    var kp = KINDS.map(function (k) { return pill(k[1], items.filter(function (i) { return match(i, tag, k[0]); }).length, href({ tag: tag, type: k[0], page: 1 }), s.type === k[0]); }).join("");
    menuEl.innerHTML = '<p class="label" id="menu-t">Category</p><ul class="pills pills--topics" aria-labelledby="menu-t">' + tp + '</ul><p class="label" id="menu-k">Post type</p><ul class="pills pills--kinds" aria-labelledby="menu-k">' + kp + "</ul>";

    var sel = items.filter(function (i) { return match(i, tag, s.type); }).sort(function (a, b) { return (b.ms - a.ms) || (b.day - a.day); });
    var total = Math.max(1, Math.ceil(sel.length / PER)), page = Math.min(s.page, total);
    var chunk = sel.slice((page - 1) * PER, page * PER);
    entriesEl.innerHTML = chunk.length ? chunk.map(function (i) { return i.html; }).join("") : '<div class="panel"><p style="margin:0">No posts here yet.</p></div>';
    revealOnScroll();
    if (window.l30PostReveal) window.l30PostReveal(entriesEl);
    var msg = "Showing " + chunk.length + " of " + sel.length + " post" + (sel.length === 1 ? "" : "s") + ", newest first." + (total > 1 ? " Page " + page + " of " + total + "." : "");
    if (loadState === "loading") msg += " Loading community launches…";
    if (loadState === "failed") msg += " Community launches could not be loaded, so only this blog’s posts are shown.";
    statusEl.textContent = msg;

    var pg = "";
    if (total > 1) {
      var u = function (n) { return href({ tag: tag, type: s.type, page: n }); };
      pg = '<nav class="pager" aria-label="Pagination"><ul class="pager__list">' +
        (page > 1 ? '<li><a class="l30-btn" href="' + u(page - 1) + '" rel="prev">Newer posts</a></li>' : '<li><span class="l30-btn l30-btn--off" aria-disabled="true">Newer posts</span></li>');
      for (var n = 1; n <= total; n++) pg += '<li><a class="l30-btn" href="' + u(n) + '" aria-label="Page ' + n + '"' + (n === page ? ' aria-current="page"' : "") + ">" + n + "</a></li>";
      pg += (page < total ? '<li><a class="l30-btn" href="' + u(page + 1) + '" rel="next">Older posts</a></li>' : '<li><span class="l30-btn l30-btn--off" aria-disabled="true">Older posts</span></li>') + "</ul></nav>";
    }
    pagerEl.innerHTML = pg;
  }

  function go(h, push) {
    if (push) { try { history.pushState(null, "", h); } catch (e) { location.href = h; return; } }
    st = readState(); render();
    if (push) { var top = document.querySelector("main"); if (top && top.scrollIntoView) top.scrollIntoView(); }
  }
  root.addEventListener("click", function (ev) {
    var a = ev.target.closest && ev.target.closest("a[href]");
    if (!a || ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    var u = new URL(a.href, location.href);
    if (u.origin !== location.origin || u.pathname !== "/blog/") return;
    ev.preventDefault(); go(u.pathname + u.search, true);
  });
  window.addEventListener("popstate", function () { go(location.pathname + location.search, false); });

  function getJson(url) { return fetch(url).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  var ownP = getJson("/blog/posts.json").then(function (d) {
    tagOrder = d.tags || [];
    items = d.posts.map(function (p) { return { kind: p.category === "Launch" ? "launch" : "non-launch", tags: p.tags, ms: p.ms, day: p.day, html: p.html, own: true }; });
    items.have = {}; d.posts.forEach(function (p) { if (p.category === "Launch") items.have[p.day] = 1; });
    render();
  });
  ownP.then(function () {
    if (!window.L30) { loadState = "failed"; render(); return; }
    var assignedP = getJson("/data/launch-tags.json").catch(function () { return {}; });
    return Promise.all([L30.api("/api/public/participants"), assignedP]).then(function (r) {
      var res = r[0], assigned = r[1];
      if (!res.ok) throw 0;
      var people = res.data.participants.filter(function (p) { return p.shipped > 0; });
      return Promise.all(people.map(function (p) {
        return L30.api("/api/public/u/" + encodeURIComponent(p.username)).then(function (x) { return x.ok ? { p: p, entries: x.data.entries } : null; });
      })).then(function (all) {
        var have = items.have;
        all.forEach(function (x) {
          if (!x) return;
          x.entries.forEach(function (e) {
            if (x.p.username === OWNER && have[e.day] && !e.bonus) return; // already here as a full blog post
            var midnight = Date.UTC(2026, 10, 27 + e.day) - PERTH; // Day 1 = 28 Nov 2026, Perth midnight
            var tod = e.updated_at ? ((e.updated_at * 1000 + PERTH) % 864e5) : 10 * 36e5; // time of day of last save; 10:00 if the API does not say
            var tags = tagsFor({ username: x.p.username, day: e.day, key: e.key, product_name: e.product_name, pitch: e.pitch, type: e.type }, assigned), ms = midnight + tod;
            items.push({ kind: "launch", tags: tags, ms: ms, day: e.day, html: communityHtml(x.p, e, tags, ms) });
          });
        });
        loadState = "done"; render();
      });
    });
  }).catch(function () { loadState = "failed"; render(); });
})();
