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
    var t = (assigned[e.username + '/' + e.day] || autoTags(e)).slice(0, 3);
    if (e.type && e.type !== 'Digital' && t.indexOf(e.type) < 0) t.unshift(e.type);
    if (!t.length) t = [e.type || 'Digital'];
    return t.slice(0, 3);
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
  function icon(e, icons) {
    var src = icons[e.username + '/' + e.day];
    if (src) return '<div class="launch__icon"><img src="' + esc(src) + '" alt="" width="104" height="104" loading="lazy"></div>';
    var bg = TILES[e.day % 3];
    return '<div class="launch__icon launch__icon--tile" style="background:' + bg + (bg === '#4B5BFF' ? ';color:#FFFFFF' : '') + '" aria-hidden="true">' + esc(initials(e.product_name)) + '</div>';
  }
  function card(e, live, icons, assigned) {
    var t = pad(e.day), name = esc(e.product_name || 'Untitled');
    var href = live ? '/u/' + encodeURIComponent(e.username) + '/day-' + t + '/' : '/calendar/?u=' + encodeURIComponent(e.username);
    var img = icon(e, icons);
    var av = e.avatar ? '<img class="launch__av" src="' + esc(API + e.avatar) + '" alt="" width="24" height="24" loading="lazy">' : '';
    var tags = tagsFor(e, assigned).map(function (x) { return '<li><span class="cat">' + esc(x) + '</span></li>'; }).join('');
    return '<li><article class="launch">' + img +
      '<div class="launch__main"><h3 class="launch__title"><a href="' + href + '">' + name + '</a></h3>' +
      '<p class="launch__pitch">' + esc(e.pitch || '') + '</p>' +
      '<ul class="launch__tags" aria-label="Categories">' + tags + '</ul>' +
      '<p class="launch__by">' + av + '<span>by ' + esc(e.display_name || e.username) + '</span></p></div>' +
      '<div class="launch__meta"><span class="label">Day ' + t + '</span>' + (e.price ? '<b>' + esc(e.price) + '</b>' : '') + '</div>' +
      '</article></li>';
  }
  function setProgress(done) {
    var d = Math.min(done, 30);
    document.getElementById('plabel').textContent = d + ' OF 30 SHIPPED';
    document.getElementById('pfill').style.width = (d / 30 * 100) + '%';
    document.getElementById('ptrack').setAttribute('aria-valuenow', d);
  }
  function fail() { box.innerHTML = '<p class="muted">Couldn’t load the launches. Refresh to try again.</p>'; }

  var thumbsP = fetch('/data/launch-icons.json').then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
  var tagsP = fetch('/data/launch-tags.json').then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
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
      return Promise.all([[].concat.apply([], lists), today, liveP, thumbsP, tagsP]);
    });
  }).then(function (r) {
    var all = r[0], today = r[1], live = r[2], icons = r[3], assigned = r[4];
    if (!all.length) { box.innerHTML = '<p class="muted">No launches yet. The first ones land on 28 November.</p>'; setProgress(0); return; }
    all.sort(function (a, b) { return (b.day - a.day) || ((b.updated_at || 0) - (a.updated_at || 0)); });
    var days = {}, order = [];
    all.forEach(function (e) { if (!days[e.day]) { days[e.day] = []; order.push(e.day); } days[e.day].push(e); });
    box.innerHTML = order.map(function (day) {
      return '<div class="launches__day"><h2>' + esc(dayLabel(day, today)) + '</h2><ul>' +
        days[day].map(function (e) { return card(e, live, icons, assigned); }).join('') + '</ul></div>';
    }).join('');
    setProgress(order.length);
  }).catch(fail);
})();
