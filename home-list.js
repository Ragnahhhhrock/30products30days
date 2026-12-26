// Home page launch list: every published launch from every participant, newest first, grouped by day.
// Each launch shows a square icon from /data/launch-icons.json, or an initials tile if it has none.
// Tags come from /data/launch-tags.json (assigned at launch); launches without an entry get automatic tags.
(function () {
  var API = 'https://30p30d-participants.malgordonperth.workers.dev';
  var box = document.getElementById('launches');
  var MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var DOW = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  // Keyword rules for launches that have no assigned tags. Order = display priority.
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

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function get(path) { return fetch(API + path).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function autoTags(e) {
    var text = [e.product_name, e.pitch].join(' ');
    var hits = RULES.filter(function (r) { return r[1].test(text); }).map(function (r) { return r[0]; });
    return hits.slice(0, 3);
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
  function dayLabel(day, today) {
    var d = new Date(Date.UTC(2026, 10, 27 + day));   // Day 1 = 28 Nov 2026
    var date = DOW[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()];
    if (day === today) return 'Today · ' + date;
    if (day === today - 1) return 'Yesterday · ' + date;
    return date;
  }
  var TILES = ['#FF6F91', '#FFD21F', '#4B5BFF'];
  function initials(name) {
    var w = String(name || '?').replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/).filter(Boolean);
    return ((w[0] || '?').charAt(0) + (w.length > 1 ? w[1].charAt(0) : '')).toUpperCase();
  }
  function icon(e, icons, href) {
    var src = icons[e.username + '/' + (e.key || e.day)];
    var open = href ? '<a class="launch__icon-link" href="' + esc(href) + '" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">' : '<span class="launch__icon-link">';
    var close = href ? '</a>' : '</span>';
    if (src) return open + '<div class="launch__icon"><img src="' + esc(src) + '" alt="" width="104" height="104" loading="lazy"></div>' + close;
    var bg = TILES[e.day % 3];
    return open + '<div class="launch__icon launch__icon--tile" style="background:' + bg + (bg === '#4B5BFF' ? ';color:#FFFFFF' : '') + '">' + esc(initials(e.product_name)) + '</div>' + close;
  }
  // Two versions of each clip (20 Dec 2026): a portrait phone recording for mobile screens and a wide desktop
  // recording for desktop. Entry: {src, poster} = portrait (or the wide one when "wide": true), desktop = {src, poster}.
  var MOBILE = !!(window.matchMedia && matchMedia('(max-width: 760px)').matches);
  function pickClip(c) {
    if (!c || !c.src) return null;
    var p = c.wide ? null : { src: c.src, poster: c.poster, wide: false };
    var d = c.desktop ? { src: c.desktop.src, poster: c.desktop.poster, wide: true } : (c.wide ? { src: c.src, poster: c.poster, wide: true } : null);
    var v = MOBILE ? (p || d) : (d || p);
    v.alt = c.alt || '';
    return v;
  }
  // Gameplay clip (19 Dec 2026): a short muted loop recorded from the real game, for launches listed in /data/launch-clips.json.
  function clip(e, clips, href) {
    var c = pickClip(clips[e.username + '/' + (e.key || e.day)]);
    if (!c) return '';
    var v = '<video class="launch__video" muted loop playsinline preload="none" width="' + (c.wide ? 320 : 180) + '" height="' + (c.wide ? 180 : 320) + '"' + (c.poster ? ' poster="' + esc(c.poster) + '"' : '') +
      ' aria-label="' + esc(c.alt || '') + '"><source src="' + esc(c.src) + '" type="video/mp4"></video>';
    return '<figure class="launch__clip' + (c.wide ? ' launch__clip--wide' : '') + '">' + (href ? '<a href="' + esc(href) + '" target="_blank" rel="noopener" aria-label="Open ' + esc(e.product_name || '') + '">' + v + '</a>' : v) + '</figure>';
  }
  // Play clips only while they are on screen; under reduced motion they stay on the poster frame.
  function bindClips(root) {
    var vids = (root || box).querySelectorAll('.launch__video');
    if (!vids.length || REDUCE || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (items) {
      items.forEach(function (it) {
        var v = it.target;
        if (it.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
      });
    }, { threshold: 0.4 });
    Array.prototype.forEach.call(vids, function (v) { io.observe(v); });
  }
  // Layout B (20 Dec 2026): gallery cards. Desktop: two per row, the wide desktop clip across the top of the card.
  // Phones: one per row, the portrait clip cropped to 4:5. Under the clip: icon badge + title + Day label, the pitch,
  // then category pills with the maker. Without a clip: the launch image, or the icon tile on a yellow field.
  var WIDE = window.HOME_LAYOUT === 'wide';
  var ONE_DAY = +window.HOME_DAY || 0;   // set on /day/NN/ pages
  function wideSrc(u, c) { return c.wide ? u : String(u).replace(/^\/launch-clips\//, '/launch-clips/wide/'); }
  function media(e, clips, icons, href) {
    var c = pickClip(clips[e.username + '/' + (e.key || e.day)]), inner, cls = 'launch__media';
    if (c) {
      var portrait = MOBILE && !c.wide;
      var src = portrait ? c.src : wideSrc(c.src, c), poster = c.poster ? (portrait ? c.poster : wideSrc(c.poster, c)) : '';
      cls += portrait ? ' launch__media--portrait' : '';
      inner = '<video class="launch__video" muted loop playsinline preload="none" width="' + (portrait ? 360 : 640) + '" height="' + (portrait ? 450 : 360) + '"' +
        (poster ? ' poster="' + esc(poster) + '"' : '') + ' aria-label="' + esc(c.alt) + '"><source src="' + esc(src) + '" type="video/mp4"></video>';
    } else if (e.image) {
      inner = '<img class="launch__poster" src="' + esc(/^https?:/i.test(e.image) ? e.image : API + e.image) + '" alt="" width="640" height="360" loading="lazy">';
    } else {
      var t = icons[e.username + '/' + (e.key || e.day)];
      inner = '<span class="launch__poster launch__poster--tile">' + (t ? '<img src="' + esc(t) + '" alt="" width="104" height="104" loading="lazy">' : '<b>' + esc(initials(e.product_name)) + '</b>') + '</span>';
    }
    return '<figure class="' + cls + '">' + (href ? '<a href="' + esc(href) + '" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">' + inner + '</a>' : inner) + '</figure>';
  }
  function badge(e, icons, href) {
    var src = icons[e.username + '/' + (e.key || e.day)], bg = TILES[e.day % 3];
    var b = src ? '<img class="launch__badge" src="' + esc(src) + '" alt="" width="52" height="52" loading="lazy">'
      : '<span class="launch__badge launch__badge--tile" style="background:' + bg + (bg === '#4B5BFF' ? ';color:#FFFFFF' : '') + '" aria-hidden="true">' + esc(initials(e.product_name)) + '</span>';
    return href ? '<a class="launch__badge-link" href="' + esc(href) + '" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">' + b + '</a>' : b;
  }
  function wideCard(e, live, icons, assigned, clips) {
    var t = pad(e.day), name = esc(e.product_name || 'Untitled');
    // Rule (10 Dec 2026): clip, icon and title link to the product itself, never to the launch blog post.
    var href = /^https?:\/\//i.test(e.product_url || '') ? e.product_url : '';
    var av = e.avatar ? '<a class="launch__av-link" href="/u/' + encodeURIComponent(e.username) + '/" tabindex="-1" aria-hidden="true"><img class="launch__av" src="' + esc(API + e.avatar) + '" alt="" width="24" height="24" loading="lazy"></a>' : '';
    var tags = tagsFor(e, assigned).map(function (x) { return '<li><a class="cat tc-' + esc(String(x).toLowerCase().replace(/ /g, '-')) + '" href="/blog/?tag=' + encodeURIComponent(String(x).toLowerCase().replace(/ /g, '-')) + '">' + esc(x) + '</a></li>'; }).join('');
    return '<li><article class="launch launch--b"><div class="launch__mediawrap">' + media(e, clips || {}, icons, href) + '<span class="launch__day">Day ' + t + (e.bonus ? ' bonus' : '') + '</span></div>' +
      '<div class="launch__body"><div class="launch__head">' + badge(e, icons, href) +
      '<h3 class="launch__title">' + (href ? '<a href="' + esc(href) + '" target="_blank" rel="noopener">' + name + '</a>' : name) + '</h3></div>' +
      '<p class="launch__pitch">' + esc(e.pitch || '') + '</p>' +
      '<div class="launch__foot"><ul class="launch__tags" aria-label="Categories">' + tags + '</ul>' +
      '<p class="launch__by">' + av + '<span>by <a href="/u/' + encodeURIComponent(e.username) + '/">' + esc(e.display_name || e.username) + '</a></span></p></div>' +
      (e.day === 28 ? '<img class="launch__xmas" src="/brand/badges/christmas-day.svg" alt="Launched on Christmas Day, 25 December" width="120" height="41" loading="lazy">' : '') +
      '</div></article></li>';
  }
  function card(e, live, icons, assigned, clips) {
    if (WIDE) return wideCard(e, live, icons, assigned, clips);
    var t = pad(e.day), name = esc(e.product_name || 'Untitled');
    // Rule (10 Dec 2026): icon tile and title link to the product itself, never to the launch blog post.
    var href = /^https?:\/\//i.test(e.product_url || '') ? e.product_url : '';
    var img = icon(e, icons, href);
    var av = e.avatar ? '<a class="launch__av-link" href="/u/' + encodeURIComponent(e.username) + '/" tabindex="-1" aria-hidden="true"><img class="launch__av" src="' + esc(API + e.avatar) + '" alt="" width="24" height="24" loading="lazy"></a>' : '';
    var tags = tagsFor(e, assigned).map(function (x) { return '<li><a class="cat tc-' + esc(String(x).toLowerCase().replace(/ /g, '-')) + '" href="/blog/?tag=' + encodeURIComponent(String(x).toLowerCase().replace(/ /g, '-')) + '">' + esc(x) + '</a></li>'; }).join('');
    return '<li><article class="launch">' + img +
      '<div class="launch__main"><h3 class="launch__title">' + (href ? '<a href="' + esc(href) + '" target="_blank" rel="noopener">' + name + '</a>' : name) + '</h3>' +
      '<p class="launch__pitch">' + esc(e.pitch || '') + '</p>' + clip(e, clips || {}, href) +
      '<ul class="launch__tags" aria-label="Categories">' + tags + '</ul>' +
      '<p class="launch__by">' + av + '<span>by <a href="/u/' + encodeURIComponent(e.username) + '/">' + esc(e.display_name || e.username) + '</a></span></p></div>' +
      '<div class="launch__meta"><span class="label">Day ' + t + (e.bonus ? ' bonus' : '') + '</span>' +
      // Christmas Day launch badge: every launch posted for Day 28 (25 Dec 2026).
      (e.day === 28 ? '<img class="launch__xmas" src="/brand/badges/christmas-day.svg" alt="Launched on Christmas Day, 25 December" width="120" height="41" loading="lazy">' : '') + '</div>' +
      '</article></li>';
  }
  // Daily digest signup card: sits between the 2nd and 3rd launch and is built like a launch card.
  var SIGNUP = 'https://30p30d-signup.malgordonperth.workers.dev';
  function digestCard() {
    return '<li class="launches__wide-item"><article class="launch launch--digest' + (WIDE ? ' launch--b' : '') + '">' +
      (WIDE ? '' : '<div class="launch__icon"><img src="/launch-icons/digest.svg" alt="" width="104" height="104" loading="lazy"></div>') +
      '<div class="launch__main"><h3 class="launch__title">Get the daily launch digest</h3>' +
      '<p class="launch__pitch digest__status" id="digest-status" role="status" aria-live="polite">Every launch from the last day, in your inbox each midnight. Unsubscribe any time.</p>' +
      '<form class="digest__form" id="digest-form" novalidate>' +
      '<label class="sr-only" for="digest-name">Your name</label><input class="digest__in" id="digest-name" name="name" type="text" placeholder="Your name" autocomplete="name" maxlength="100" required>' +
      '<label class="sr-only" for="digest-email">Email address</label><input class="digest__in" id="digest-email" name="email" type="email" placeholder="you@example.com" autocomplete="email" maxlength="200" required>' +
      '<div class="hp" aria-hidden="true"><label>Leave blank <input type="text" name="_gotcha" tabindex="-1" autocomplete="off"></label></div>' +
      '<button class="l30-btn l30-btn--primary" type="submit" id="digest-go">Subscribe</button></form></div>' +
      (WIDE ? '<figure class="launch__media launch__media--digest"><span class="launch__poster launch__poster--tile"><img src="/launch-icons/digest.svg" alt="" width="104" height="104" loading="lazy"></span></figure>'
            : '<div class="launch__meta"><span class="label">Midnight Perth</span></div>') +
      '</article></li>';
  }
  // Hover an icon tile: tiny copies of that tile shoot out in all directions.
  function burst(link) {
    var tile = link.matches('.launch__icon, .launch__badge, .launch__poster--tile > img') ? link : link.querySelector('.launch__icon, .launch__badge, .launch__poster--tile > img');
    if (!tile || link._bursting) return;
    link._bursting = true;
    setTimeout(function () { link._bursting = false; }, 500);
    var r = tile.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var COUNT = 12, w = tile.offsetWidth || r.width, size = Math.max(18, Math.round(w * 0.34)), reach = Math.max(w, 80);
    for (var i = 0; i < COUNT; i++) {
      var m = tile.cloneNode(true);
      m.setAttribute('aria-hidden', 'true');
      m.style.cssText += ';position:fixed;left:' + (cx - size / 2) + 'px;top:' + (cy - size / 2) + 'px;width:' + size + 'px;height:' + size +
        'px;margin:0;opacity:1;z-index:50;pointer-events:none;border-width:2px;border-radius:6px;box-shadow:2px 2px 0 0 #0F1B3D;font-size:' + Math.round(size * 0.38) + 'px;animation:none;transition:none';
      document.body.appendChild(m);
      var a = (i / COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      var d = reach * (0.9 + Math.random() * 0.7);
      var dx = Math.cos(a) * d, dy = Math.sin(a) * d, spin = (Math.random() - 0.5) * 540;
      var anim = m.animate([
        { transform: 'translate(0,0) scale(.3) rotate(0deg)', opacity: 1, easing: 'cubic-bezier(.15,.8,.3,1)' },
        { transform: 'translate(' + dx * 0.7 + 'px,' + dy * 0.7 + 'px) scale(1) rotate(' + spin * 0.6 + 'deg)', opacity: 1, offset: 0.5, easing: 'ease-in' },
        { transform: 'translate(' + dx + 'px,' + (dy + 20) + 'px) scale(.6) rotate(' + spin + 'deg)', opacity: 0 }
      ], { duration: 700 + Math.random() * 250 });
      anim.onfinish = (function (el) { return function () { el.remove(); }; })(m);
    }
  }
  function bindBurst() {
    if (REDUCE || box._burstBound || !Element.prototype.animate) return;
    box._burstBound = true;
    box.addEventListener('mouseover', function (ev) {
      var link = ev.target.closest && ev.target.closest('.launch__icon-link, .launch--digest > .launch__icon, .launch__badge-link, .launch__badge, .launch__poster--tile');
      if (!link || (ev.relatedTarget && link.contains(ev.relatedTarget))) return;
      burst(link);
    });
  }
  function bindDigest() {
    var form = document.getElementById('digest-form');
    if (!form) return;
    var status = document.getElementById('digest-status'), go = document.getElementById('digest-go');
    var original = status.textContent;
    function say(t, cls) { status.textContent = t; status.className = 'launch__pitch digest__status' + (cls ? ' ' + cls : ''); }
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var f = new FormData(form);
      if (f.get('_gotcha')) return;
      var name = String(f.get('name') || '').trim(), email = String(f.get('email') || '').trim();
      if (!name) return say('Add your name.', 'err');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return say('Add a valid email address.', 'err');
      go.disabled = true; go.textContent = 'Sending';
      fetch(SIGNUP, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ name: name, email: email, role: 'digest', consent: true, notes: 'Daily launch digest subscription', submittedAt: new Date().toISOString() }) })
        .then(function (r) { if (!r.ok) throw 0; })
        .then(function () {
          if (window.track) track('sign_up', { method: 'digest' });
          form.reset(); say('You’re in. Your first digest arrives at midnight.', '');
        })
        .catch(function () { say('That didn’t send. Try again in a moment.', 'err'); })
        .then(function () { go.disabled = false; go.textContent = 'Subscribe'; });
    });
  }
  var REDUCE = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Split the hero headline into words so each one can animate in on load.
  (function () {
    var h = document.querySelector('.home-hero h1');
    if (!h || REDUCE) return;
    h.setAttribute('aria-label', h.textContent);
    h.innerHTML = h.textContent.split(' ').map(function (w, i) {
      return '<span class="hw" aria-hidden="true" style="--i:' + i + '">' + esc(w) + '</span>';
    }).join(' ');
  })();
  function countUp(el, to, delay) {
    if (!el) return;
    if (REDUCE || to <= 0) { el.textContent = to; return; }
    var dur = 900 + Math.min(to, 30) * 15, start = null;
    el.textContent = 0;
    function step(t) {
      if (start === null) start = t + delay;
      var p = Math.max(0, Math.min((t - start) / dur, 1)), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(to * e);
      if (p < 1) return requestAnimationFrame(step);
      el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    }
    requestAnimationFrame(step);
  }
  function setStats(day, products) {
    var d = Math.max(1, Math.min(day || 1, 30));
    countUp(document.getElementById('sday'), d, 500);
    countUp(document.getElementById('sprod'), products, 650);
    countUp(document.getElementById('sleft'), 30 - d, 800);
    var bar = document.getElementById('sprog'), fill = document.getElementById('sprog-fill'), lab = document.getElementById('sprog-label');
    if (bar && fill) {
      var pct = Math.round(d / 30 * 100);
      bar.setAttribute('aria-valuenow', d);
      bar.setAttribute('aria-valuetext', 'Day ' + d + ' of 30');
      if (lab) lab.textContent = 'Challenge progress \u00b7 ' + pct + '%';
      void fill.offsetWidth;
      requestAnimationFrame(function () { fill.style.width = pct + '%'; });
    }
  }
  function fail() { box.innerHTML = '<p class="muted">Couldn’t load the launches. Refresh to try again.</p>'; }

  var thumbsP = fetch('/data/launch-icons.json').then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
  var tagsP = fetch('/data/launch-tags.json').then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
  var clipsP = fetch('/data/launch-clips.json').then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
  var liveP = fetch('/u/', { method: 'HEAD' }).then(function (r) { return r.ok; }).catch(function () { return false; });

  get('/api/public/participants').then(function (d) {
    var today = d.today_day || 1;
    var people = (d.participants || []).filter(function (p) { return p.shipped > 0; });
    return Promise.all(people.map(function (p) {
      return get('/api/public/u/' + encodeURIComponent(p.username)).then(function (u) {
        return (u.entries || []).map(function (e) {
          e.username = p.username; e.display_name = p.display_name; e.avatar = p.avatar; return e;
        });
      }).catch(function () { return []; });
    })).then(function (lists) {
      return Promise.all([[].concat.apply([], lists), today, liveP, thumbsP, tagsP, clipsP]);
    });
  }).then(function (r) {
    var all = r[0], today = r[1], live = r[2], icons = r[3], assigned = r[4], clips = r[5];
    if (!all.length) { box.innerHTML = '<p class="muted">No launches yet. The first ones land on 28 November.</p>'; setStats(today, 0); return; }
    all.sort(function (a, b) { return (b.day - a.day) || ((b.updated_at || 0) - (a.updated_at || 0)); });
    var days = {}, order = [];
    all.forEach(function (e) { if (!days[e.day]) { days[e.day] = []; order.push(e.day); } days[e.day].push(e); });
    var n = 0, total = all.length;
    if (WIDE) { renderWide(order, days, today, live, icons, assigned, clips); bindBurst(); setStats(today, total); return; }
    box.innerHTML = order.map(function (day) {
      return '<div class="launches__day"><h2>' + esc(dayLabel(day, today)) + '</h2><ul>' +
        days[day].map(function (e) {
          n++;
          return card(e, live, icons, assigned, clips) + ((n === 2 || (total < 2 && n === total)) ? digestCard() : '');
        }).join('') + '</ul></div>';
    }).join('');
    // Play the icon/title entrance when a card scrolls into view, and again each time it re-enters.
    var cards = box.querySelectorAll('.launch');
    if (!REDUCE && 'IntersectionObserver' in window) {
      Array.prototype.forEach.call(cards, function (el, i) { el.style.setProperty('--n', Math.min(i, 10)); });
      var io = new IntersectionObserver(function (items) {
        items.forEach(function (it) {
          var el = it.target;
          if (it.isIntersecting) { el.classList.add('in'); }
          else if (it.boundingClientRect.height && (it.boundingClientRect.bottom < 0 || it.boundingClientRect.top > innerHeight)) {
            el.classList.remove('in'); el.style.setProperty('--n', 0);   // reset; replays without stagger
          }
        });
      }, { threshold: 0.2 });
      Array.prototype.forEach.call(cards, function (el) { io.observe(el); });
    } else {
      Array.prototype.forEach.call(cards, function (el) { el.classList.add('in'); });
    }
    observeDays(box);
    bindDigest();
    bindBurst();
    bindClips();
    setStats(today, total);
  }).catch(fail);

  // Launch dates animate in (20 Dec 2026): each day heading slides in with a yellow bar the first time it scrolls into view.
  var dayIO = null;
  function observeDays(root) {
    var hs = root.querySelectorAll('.launches__day:not(.dated)');
    if (REDUCE || !('IntersectionObserver' in window)) { Array.prototype.forEach.call(hs, function (d) { d.classList.add('dated'); }); return; }
    dayIO = dayIO || new IntersectionObserver(function (items) {
      items.forEach(function (it) { if (it.isIntersecting) { it.target.classList.add('dated'); dayIO.unobserve(it.target); } });
    }, { threshold: 0, rootMargin: '0px 0px -12% 0px' });
    Array.prototype.forEach.call(hs, function (d) { dayIO.observe(d); });
  }
  // Wide layout (preview, 20 Dec 2026): load 20 cards at a time as the reader nears the end of the list, each card
  // fades and rises in as it scrolls into view, and a Day menu jumps straight to any day (loading up to it first).
  function renderWide(order, days, today, live, icons, assigned, clips) {
    // Day page (/day/NN/, 20 Dec 2026): only that day's launches, no jump menu.
    var ONE = ONE_DAY;
    if (ONE) {
      order = order.filter(function (d) { return d === ONE; });
      if (!order.length) {
        box.innerHTML = '<p class="muted day-empty">' + (ONE > today ? 'Day ' + ONE + ' hasn\u2019t started yet. Check back on ' + dayLabel(ONE, 0) + '.' : 'No launches on Day ' + ONE + '.') + ' <a href="/">See every launch</a></p>';
        return;
      }
    }
    var BATCH = 20, gi = 0, n = 0, total = 0;
    order.forEach(function (d) { total += days[d].length; });
    // Jump menu (20 Dec 2026): Latest and Oldest only.
    var jump = document.createElement('nav'); jump.className = 'day-jump'; jump.setAttribute('aria-label', 'Jump to');
    jump.innerHTML = '<span class="day-jump__label">Jump to</span><button type="button" data-jump="latest">Latest</button><button type="button" data-jump="oldest">Oldest</button>';
    var list = document.createElement('div'), more = document.createElement('div');
    list.className = 'launches__list';
    more.className = 'launches__more';
    more.innerHTML = '<button type="button" class="l30-btn l30-btn--secondary">Show more launches</button>';
    box.innerHTML = ''; box.classList.add('layout-b'); if (!ONE) box.appendChild(jump); box.appendChild(list); box.appendChild(more);
    var reveal = ('IntersectionObserver' in window && !REDUCE) ? new IntersectionObserver(function (items) {
      items.forEach(function (it) {
        var el = it.target;
        if (it.isIntersecting) { el.classList.add('seen', 'in'); }
        else if (it.boundingClientRect.bottom < 0 || it.boundingClientRect.top > innerHeight) { el.classList.remove('in'); el.style.setProperty('--n', 0); }
      });
    }, { threshold: 0.15 }) : null;
    function next() {
      if (gi >= order.length) return false;
      var html = '', added = 0, start = n;
      while (gi < order.length && (added < BATCH || added === 0)) {
        var d = order[gi++];
        html += '<div class="launches__day" id="day-' + pad(d) + '"><h2>' + (ONE_DAY ? esc(dayLabel(d, today)) : '<a class="launches__permalink" href="/day/' + pad(d) + '/" title="All launches on Day ' + d + '">' + esc(dayLabel(d, today)) + '</a>') + '</h2><ul>' +
          days[d].map(function (e) { n++; added++; return card(e, live, icons, assigned, clips); }).join('') + '</ul></div>' +
          ((gi === 1 && !ONE) || (ONE && gi === order.length) ? '<div class="launches__digest"><ul>' + digestCard() + '</ul></div>' : '');
      }
      var frag = document.createElement('div'); frag.innerHTML = html;
      var groups = Array.prototype.slice.call(frag.children);
      groups.forEach(function (g) { list.appendChild(g); });
      groups.forEach(function (g) {
        Array.prototype.forEach.call(g.querySelectorAll('.launch'), function (el, i) {
          if (reveal) { el.style.setProperty('--n', Math.min(i, 4)); reveal.observe(el); } else el.classList.add('seen', 'in');
        });
        bindClips(g);
      });
      observeDays(list);
      if (start === 0) bindDigest();
      if (gi >= order.length) more.hidden = true;
      return true;
    }
    next();
    more.querySelector('button').addEventListener('click', next);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (items) { if (items[0].isIntersecting) next(); }, { rootMargin: '800px 0px' }).observe(more);
    }
    Array.prototype.forEach.call(jump.querySelectorAll('button'), function (b) {
      b.addEventListener('click', function () {
        var target = box;
        if (b.getAttribute('data-jump') === 'oldest') {
          while (next()) {}
          var groups = list.querySelectorAll('.launches__day');
          target = groups[groups.length - 1] || box;
        }
        target.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'start' });
      });
    });
  }
})();
