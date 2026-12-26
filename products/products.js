// Products page (was Launches until 23 Dec 2026): every published product as a card with its preview clip, searchable and filterable by category.
// Same data as the home page: participants API, /data/launch-icons.json and /data/launch-tags.json.
(function () {
  var API = 'https://30p30d-participants.malgordonperth.workers.dev';
  var grid = document.getElementById('grid'), pillsEl = document.getElementById('pills'), status = document.getElementById('status');
  var ORDER = ['Games','Puzzles','Christmas','Video','Photos','Creative tools','Productivity','Education','Health','Finance','Writing','Music','Social','Community','AI','Web','Physical','Service','Mobile first'];
  var RULES = [
    ['Games', /\b(game|games|pinball|arcade|shooter|multiplayer|strategy game)\b/i],
    ['Puzzles', /\b(puzzle|puzzles|crossword|scrabble)\b/i],
    ['Christmas', /\b(christmas|xmas|santa|bauble|baubles|advent)\b/i],
    ['Video', /\b(video|videos|film|teleprompter|animation)\b/i],
    ['Photos', /\b(photo|photos|picture|pictures|selfie)\b/i],
    ['Creative tools', /\b(creator|maker|generator|editor|designer)\b/i],
    ['Productivity', /\b(productivity|planner|todo|tracker|organi[sz]er|scheduler)\b/i],
    ['Education', /\b(learn|lesson|course|teach|tutorial|quiz|study)\b/i],
    ['Health', /\b(fitness|workout|health|sleep|meditation|diet)\b/i],
    ['Finance', /\b(budget|money|invoice|finance|tax|savings)\b/i],
    ['Writing', /\b(writing|newsletter|ebook|blog)\b/i],
    ['Music', /\b(music|audio|song|podcast)\b/i],
    ['AI', /\b(ai|chatbot|gpt|llm|agent|agents)\b/i],
    ['Web', /\b(website|web app|browser|wordpress|saas|client|ssh)\b/i]
  ];
  var TILES = ['#FF6F91', '#FFD21F', '#4B5BFF'];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function slug(x) { return String(x).toLowerCase().replace(/ /g, '-'); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function get(path) { return fetch(API + path).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  function autoTags(e) {
    var text = [e.product_name, e.pitch].join(' ');
    return RULES.filter(function (r) { return r[1].test(text); }).map(function (r) { return r[0]; }).slice(0, 3);
  }
  function tagsFor(e, assigned) {
    var raw = assigned[e.username + '/' + (e.key || e.day)] || autoTags(e), mf = raw.indexOf('Mobile first') >= 0; // Mobile first sits outside the 3-tag cap
    var t = raw.filter(function (x) { return x !== 'Mobile first'; }).slice(0, 3);
    if (e.type && e.type !== 'Digital' && t.indexOf(e.type) < 0) t.unshift(e.type);
    if (!t.length) t = [e.type || 'Digital'];
    t = t.slice(0, 3);
    if (mf) t.push('Mobile first');
    return t;
  }
  function initials(name) {
    var w = String(name || '?').replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/).filter(Boolean);
    return ((w[0] || '?').charAt(0) + (w.length > 1 ? w[1].charAt(0) : '')).toUpperCase();
  }
  // Preview clip (20 Dec 2026): the same muted loops as the home page, from /data/launch-clips.json.
  // Tiles always use the wide 16:9 version: the desktop recording if there is one, else /launch-clips/wide/.
  var REDUCE = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function clipFor(c) {
    if (!c || !c.src) return null;
    if (c.desktop && c.desktop.src) return { src: c.desktop.src, poster: c.desktop.poster, alt: c.alt || '' };
    if (c.wide) return { src: c.src, poster: c.poster, alt: c.alt || '' };
    function w(u) { return u ? String(u).replace(/^\/launch-clips\//, '/launch-clips/wide/') : ''; }
    return { src: w(c.src), poster: w(c.poster), alt: c.alt || '' };
  }
  function tile(e, icons, assigned, clips) {
    var href = /^https:\/\//i.test(e.product_url || '') ? e.product_url : '';
    var name = esc(e.product_name || 'Untitled');
    var src = icons[e.username + '/' + (e.key || e.day)];
    var bg = TILES[e.day % 3];
    var art = src
      ? '<span class="tile__art"><img src="' + esc(src) + '" alt="" width="52" height="52" loading="lazy"></span>'
      : '<span class="tile__art" style="background:' + bg + (bg === '#4B5BFF' ? ';color:#FFFFFF' : '') + '">' + esc(initials(e.product_name)) + '</span>';
    var icon = href
      ? '<a class="tile__icon" href="' + esc(href) + '" target="_blank" rel="noopener" aria-label="Open ' + name + '">' + art + '</a>'
      : '<span class="tile__icon">' + art + '</span>';
    var c = clipFor(clips[e.username + '/' + (e.key || e.day)]), vid = '';
    if (c) {
      var v = '<video class="tile__video" muted loop playsinline preload="none" width="640" height="360"' + (c.poster ? ' poster="' + esc(c.poster) + '"' : '') +
        ' aria-label="' + esc(c.alt) + '"><source src="' + esc(c.src) + '" type="video/mp4"></video>';
      vid = '<figure class="tile__clip">' + (href ? '<a href="' + esc(href) + '" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">' + v + '</a>' : v) + '</figure>';
    }
    if (!c) {
      // No clip yet: the icon tile on a yellow field, as on the home page.
      var ph = '<span class="tile__poster">' + (src ? '<img src="' + esc(src) + '" alt="" width="96" height="96" loading="lazy">' : esc(initials(e.product_name))) + '</span>';
      vid = '<figure class="tile__clip">' + (href ? '<a href="' + esc(href) + '" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">' + ph + '</a>' : ph) + '</figure>';
    }
    var tags = tagsFor(e, assigned);
    var tagHtml = tags.map(function (x) { return '<li><span class="cat tc-' + esc(slug(x)) + '">' + esc(x) + '</span></li>'; }).join('');
    var av = e.avatar ? '<img class="tile__av" src="' + esc(API + e.avatar) + '" alt="" width="24" height="24" loading="lazy">' : '';
    var li = document.createElement('li');
    li.className = 'tile';
    li.setAttribute('data-tags', tags.map(slug).join(' '));
    li.setAttribute('data-text', [e.product_name, e.pitch, e.display_name, e.username, tags.join(' ')].join(' ').toLowerCase());
    li.innerHTML = vid + '<p class="tile__day">Day ' + pad(e.day) + (e.bonus ? ' bonus' : '') + '</p>' +
      '<div class="tile__body"><div class="tile__head">' + icon +
      '<h2 class="tile__title">' + (href ? '<a href="' + esc(href) + '" target="_blank" rel="noopener">' + name + '</a>' : name) + '</h2></div>' +
      '<p class="tile__pitch">' + esc(e.pitch || '') + '</p>' +
      '<ul class="tile__tags" aria-label="Categories">' + tagHtml + '</ul>' +
      '<p class="tile__by">' + av + '<span>by <a href="/u/' + encodeURIComponent(e.username) + '/">' + esc(e.display_name || e.username) + '</a></span></p></div>';
    return li;
  }

  var current = 'all', query = '', tiles = [], qEl = document.getElementById('q');
  function apply(cat, push) {
    current = cat;
    var shown = 0, words = query.toLowerCase().split(/\s+/).filter(Boolean);
    tiles.forEach(function (li) {
      var on = cat === 'all' || (' ' + li.getAttribute('data-tags') + ' ').indexOf(' ' + cat + ' ') >= 0;
      var text = li.getAttribute('data-text');
      on = on && words.every(function (w) { return text.indexOf(w) >= 0; });
      li.hidden = !on;
      li.classList.remove('is-revealing');
      if (on) { li.style.setProperty('--i', Math.min(shown, 12)); shown++; }
    });
    // Restart the staggered reveal on the tiles now in view (cap the stagger so long lists don't lag)
    void grid.offsetWidth;
    tiles.forEach(function (li) { if (!li.hidden) li.classList.add('is-revealing'); });
    Array.prototype.forEach.call(pillsEl.querySelectorAll('button'), function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-cat') === cat ? 'true' : 'false');
    });
    var label = cat === 'all' ? '' : ' in ' + (pillsEl.querySelector('[data-cat="' + cat + '"]').getAttribute('data-label'));
    var match = words.length ? ' matching \u201c' + query + '\u201d' : '';
    status.textContent = shown ? 'Showing ' + shown + (shown === 1 ? ' product' : ' products') + label + match
      : 'No products' + label + match + '. Try another word or pick All.';
    if (push) {
      var u = new URL(location.href);
      if (cat === 'all') u.searchParams.delete('category'); else u.searchParams.set('category', cat);
      if (query) u.searchParams.set('q', query); else u.searchParams.delete('q');
      history.replaceState(null, '', u);
    }
  }

  var iconsP = fetch('/data/launch-icons.json').then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
  var clipsP = fetch('/data/launch-clips.json').then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
  // Play clips only while on screen; under reduced motion they stay on the poster frame.
  function bindClips() {
    var vids = grid.querySelectorAll('.tile__video');
    if (!vids.length || REDUCE || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (items) {
      items.forEach(function (it) {
        var v = it.target;
        if (it.isIntersecting && !v.closest('[hidden]')) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
      });
    }, { threshold: 0.4 });
    Array.prototype.forEach.call(vids, function (v) { io.observe(v); });
  }
  var tagsP = fetch('/data/launch-tags.json').then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });

  get('/api/public/participants').then(function (d) {
    var people = (d.participants || []).filter(function (p) { return p.shipped > 0; });
    return Promise.all(people.map(function (p) {
      return get('/api/public/u/' + encodeURIComponent(p.username)).then(function (u) {
        return (u.entries || []).map(function (e) { e.username = p.username; e.display_name = p.display_name; e.avatar = p.avatar; return e; });
      }).catch(function () { return []; });
    })).then(function (lists) { return Promise.all([[].concat.apply([], lists), iconsP, tagsP, clipsP]); });
  }).then(function (r) {
    var all = r[0], icons = r[1], assigned = r[2], clips = r[3] || {};
    if (!all.length) { status.textContent = 'No products yet. The first ones land on 28 November.'; return; }
    all.sort(function (a, b) { return (b.day - a.day) || ((b.updated_at || 0) - (a.updated_at || 0)); });
    var counts = {};
    all.forEach(function (e) {
      var li = tile(e, icons, assigned, clips);
      tiles.push(li); grid.appendChild(li);
      li.getAttribute('data-tags').split(' ').forEach(function (t) { if (t) counts[t] = (counts[t] || 0) + 1; });
    });
    var cats = ORDER.map(slug).filter(function (s) { return counts[s]; });
    Object.keys(counts).forEach(function (s) { if (cats.indexOf(s) < 0) cats.push(s); });
    function label(s) { var m = ORDER.filter(function (x) { return slug(x) === s; })[0]; return m || (s.charAt(0).toUpperCase() + s.slice(1).replace(/-/g, ' ')); }
    var html = '<li><button type="button" class="pill pill--all" data-cat="all" data-label="All" aria-pressed="true">All <small>' + all.length + '</small></button></li>';
    cats.forEach(function (s) {
      html += '<li><button type="button" class="pill tc-' + esc(s) + '" data-cat="' + esc(s) + '" data-label="' + esc(label(s)) + '" aria-pressed="false">' + esc(label(s)) + ' <small>' + counts[s] + '</small></button></li>';
    });
    pillsEl.innerHTML = html;
    pillsEl.addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-cat]');
      if (b) apply(b.getAttribute('data-cat'), true);
    });
    document.getElementById('s-products').textContent = all.length;
    document.getElementById('s-makers').textContent = Object.keys(all.reduce(function (m, e) { m[e.username] = 1; return m; }, {})).length;
    document.getElementById('s-cats').textContent = cats.length;
    var timer;
    qEl.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () { query = qEl.value.trim(); apply(current, true); }, 120);
    });
    grid.hidden = false;
    var want = new URL(location.href).searchParams.get('category');
    query = (qEl.value || new URL(location.href).searchParams.get('q') || '').trim();
    qEl.value = query;
    apply(want && counts[want] ? want : 'all', false);
    bindClips();
  }).catch(function () { status.textContent = 'Couldn’t load the products. Refresh to try again.'; });
})();
