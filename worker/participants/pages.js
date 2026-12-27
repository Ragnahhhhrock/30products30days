// Server-rendered public pages for each participant, so search engines can index them.
//   /u/<username>/             blog: every post that has opened
//   /u/<username>/day-NN/      one post
//   /sitemap-participants.xml  every public page above
// Only published, visible entries whose date has arrived are ever rendered (same rule as the JSON API).

import { BADGES, earnedBadges, badgeById } from "./badges.js";
import { bonusFor, bonusUsers } from "./bonus.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pad = (n) => (n < 10 ? "0" : "") + n;
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ld = (o) => JSON.stringify(o).replace(/</g, "\\u003c");

function inline(s) {
  s = esc(s);
  s = s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  return s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" rel="noopener nofollow ugc">$1</a>');
}
function md(body) {
  const out = []; let para = [], items = [];
  const flush = () => {
    if (para.length) { out.push("<p>" + inline(para.join(" ")) + "</p>"); para = []; }
    if (items.length) { out.push("<ul>" + items.map((i) => "<li>" + inline(i) + "</li>").join("") + "</ul>"); items = []; }
  };
  String(body || "").split(/\r?\n/).forEach((line) => {
    if (!line.trim()) flush();
    else if (line.startsWith("## ")) { flush(); out.push("<h2>" + inline(line.slice(3)) + "</h2>"); }
    else if (line.startsWith("- ")) { if (para.length) flush(); items.push(line.slice(2)); }
    else { if (items.length) flush(); para.push(line.trim()); }
  });
  flush();
  return out.join("\n");
}

function badge(n, size) {
  const t = pad(n);
  return `<svg class="l30-badge" width="${size}" height="${size}" viewBox="0 0 120 120" role="img" aria-label="Day ${t}">` +
    '<circle cx="54" cy="58" r="46" fill="#0F1B3D"/><circle cx="48" cy="52" r="46" fill="#FFD21F" stroke="#0F1B3D" stroke-width="5"/>' +
    `<text x="48" y="68" text-anchor="middle" font-family="var(--font-display)" font-weight="800" font-size="50" letter-spacing="-3" fill="#0F1B3D">${t}</text>` +
    '<path d="M100 6 L104 18 L116 22 L104 26 L100 38 L96 26 L84 22 L96 18 Z" fill="#FF6F91" stroke="#0F1B3D" stroke-width="3" stroke-linejoin="round"/></svg>';
}

const NAV = [["/", "Home"], ["/products/", "Products"], ["/wrap-up/", "Wrap-up"], ["/blog/", "Blog"], ["/community/", "Community"], ["/skills/", "Skills"], ["/account/", "My account"], ["/about/", "About"], ["/contact/", "Contact"]];
const navHtml = (cur) =>
  '<header class="site-nav"><div class="site-nav__in"><a class="site-nav__brand" href="/"><img src="/brand/logos/launch-badge.svg" alt="" width="36" height="36"><span>30 Products 30 Days</span></a><nav aria-label="Main"><ul class="site-nav__list">' +
  NAV.map((i) => `<li><a class="site-nav__link" href="${i[0]}"${i[0] === cur ? ' aria-current="page"' : ""}>${i[1]}</a></li>`).join("") +
  "</ul></nav></div></header>";

function shell(c, o) {
  const robots = o.noindex ? "noindex, follow" : "index, follow, max-image-preview:large";
  const url = c.site + o.path;
  const image = o.image || c.site + "/social/og-image.png";
  return `<!DOCTYPE html>
<html lang="en">
<head>
<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-FM1RLPT7RK"></script>
<script>
window.dataLayer=window.dataLayer||[];
function gtag(){dataLayer.push(arguments);}
gtag('js',new Date());
gtag('config','G-FM1RLPT7RK');
</script>
<script src="/analytics.js" defer></script>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.desc)}">
<meta name="robots" content="${robots}">
<meta name="theme-color" content="#FFD21F">
<link rel="canonical" href="${esc(url)}">
<meta property="og:site_name" content="30 Products in 30 Days">
<meta property="og:title" content="${esc(o.ogTitle || o.title)}">
<meta property="og:description" content="${esc(o.desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:type" content="${o.ogType || "website"}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:locale" content="en_AU">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@30days30prods">
<meta name="twitter:title" content="${esc(o.ogTitle || o.title)}">
<meta name="twitter:description" content="${esc(o.desc)}">
<meta name="twitter:image" content="${esc(image)}">
<link rel="stylesheet" href="/design-system/components/bundle.css">
<link rel="stylesheet" href="/site-nav.css">
<link rel="stylesheet" href="/participants/p.css?v=20261203b">
${o.comments ? '<link rel="stylesheet" href="/comments/comments.css?v=1">' : ""}
${o.ld ? `<script type="application/ld+json">${ld(o.ld)}</script>` : ""}
</head>
<body>
${navHtml(o.nav || "/community/")}
${o.body}
<footer><div class="wrap"><img src="/brand/logos/launch-badge.svg" alt="" width="32" height="32"><span>&copy; 2026 30products30days.com</span><a href="/">Home</a><a href="/community/">Community</a><a href="/blog/">Blog</a><span>Another <a href="https://malgordon.com">Mal Gordon</a> creation</span></div></footer>
<script src="/participants/p.js"></script>
${o.comments ? '<script src="/comments/comments.js?v=1" defer></script>' : ""}
${o.script ? `<script>${o.script}</script>` : ""}
</body>
</html>`;
}

// Social share buttons: plain links (no third-party scripts), plus copy-link and native share when the browser supports them.
function shareBar(url, text, heading) {
  const u = encodeURIComponent(url), t = encodeURIComponent(text), both = encodeURIComponent(text + " " + url);
  const links = [
    ["X", `https://twitter.com/intent/tweet?text=${t}&url=${u}`],
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${u}`],
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${u}`],
    ["Reddit", `https://www.reddit.com/submit?url=${u}&title=${t}`],
    ["WhatsApp", `https://wa.me/?text=${both}`],
    ["Email", `mailto:?subject=${t}&body=${both}`],
  ];
  return `<section class="share" aria-labelledby="shareH" data-share-url="${esc(url)}" data-share-text="${esc(text)}"><h2 class="share__title" id="shareH">${esc(heading || "Share this")}</h2><ul class="share__list">` +
    '<li><button type="button" class="l30-btn l30-btn--secondary" data-native-share hidden>Share</button></li>' +
    links.map((l) => `<li><a class="l30-btn l30-btn--secondary" href="${esc(l[1])}"${l[0] === "Email" ? "" : ' target="_blank" rel="noopener noreferrer"'} aria-label="Share on ${l[0]}${l[0] === "Email" ? "" : " (opens in a new tab)"}">${l[0]}</a></li>`).join("") +
    `<li><button type="button" class="l30-btn l30-btn--secondary" data-copy-link hidden>Copy link</button></li></ul><p class="share__msg" role="status" aria-live="polite"></p></section>`;
}

const dayDate = (c, n) => { const d = new Date(c.start + (n - 1) * 864e5); return { iso: d.toISOString().slice(0, 10), label: d.getUTCDate() + " " + MONTHS[d.getUTCMonth()] }; };
const progress = (n) => `<div class="l30-progress" role="progressbar" aria-valuemin="0" aria-valuemax="30" aria-valuenow="${n}" aria-label="${n} of 30 shipped"><div class="l30-progress__label">${n} OF 30 SHIPPED</div><div class="l30-progress__track"><div class="l30-progress__fill" style="width:${(n / 30 * 100).toFixed(1)}%"></div></div></div>`;
const LINKS = [["website", "Website"], ["x_url", "X"], ["instagram_url", "Instagram"], ["linkedin_url", "LinkedIn"]];
const profileLinks = (p) => LINKS.filter(([k]) => p[k] && /^https:\/\//.test(p[k]));
const avatarAbs = (c, p) => (p.avatar_key ? `${c.api}/api/img/${p.avatar_key}` : null);
const linksHtml = (p, name) => {
  const l = profileLinks(p);
  return l.length ? `<ul class="links" aria-label="Links for ${esc(name)}">${l.map(([k, label]) => `<li><a class="l30-btn l30-btn--secondary" href="${esc(p[k])}" target="_blank" rel="me noopener nofollow ugc" aria-label="${esc(name)}'s ${label} (opens in a new tab)">${label}</a></li>`).join("")}</ul>` : "";
};
const badgesHtml = (ids, name) => ids.length
  ? `<section class="streaks" aria-label="Badges earned by ${esc(name)}"><ul class="streaks__list">${ids.map((id) => { const b = badgeById(id); return `<li class="streak"><img src="/brand/badges/${id}.svg" alt="${esc(b.desc)}" width="133" height="45"></li>`; }).join("")}</ul></section>`
  : "";
const imgAbs = (c, e) => e.image || (e.image_key ? `${c.api}/api/img/${e.image_key}` : null);

function html(body, status, extra) {
  return new Response(body, { status: status || 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": status && status !== 200 ? "no-store" : "public, max-age=300, s-maxage=300", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", ...(extra || {}) } });
}

function notFound(c) {
  return html(shell(c, { path: "/community/", title: "Not found | 30 Products in 30 Days", desc: "We couldn't find that page.", noindex: true,
    body: '<header class="hero"><div class="wrap"><div class="hero__text"><p class="label">404</p><h1>We couldn\'t find <mark>that page</mark></h1><p class="lead">Pick someone from the community instead.</p></div></div></header><main class="wrap"><div class="actions"><a class="l30-btn l30-btn--primary" href="/community/">See the community</a></div></main>' }), 404);
}

// Launch clip (rule 20 Dec 2026): every launch post shows the screen recording of the real product from
// /data/launch-clips.json (the same clip as the home page card). Cached at the edge for 5 minutes.
async function loadClips(c) {
  try {
    const r = await fetch(`${c.site}/data/launch-clips.json`, { cf: { cacheTtl: 300, cacheEverything: true } });
    return r.ok ? await r.json() : {};
  } catch (e) { return {}; }
}
function clipHtml(c, clip, name, href) {
  // Two versions (20 Dec 2026): wide desktop recording by default (most visitors), portrait phone recording on
  // screens up to 760px wide, swapped in by the inline script before the video starts loading.
  if (!clip || !clip.src) return "";
  const ok = (u) => (u && /^\/launch-clips\/[a-z0-9._/-]+$/i.test(u) ? c.site + u : "");
  const portrait = clip.wide ? null : { src: ok(clip.src), poster: ok(clip.poster) };
  const wide = clip.desktop ? { src: ok(clip.desktop.src), poster: ok(clip.desktop.poster) } : (clip.wide ? { src: ok(clip.src), poster: ok(clip.poster) } : null);
  const first = wide || portrait;
  if (!first || !first.src) return "";
  const id = "lc" + Math.random().toString(36).slice(2, 8);
  const vstyle = (w) => `display:block;width:100%;max-width:${w ? "100%" : "300px"};height:auto;aspect-ratio:${w ? "16/9" : "9/16"};margin:0 auto;border:var(--border-w,3px) solid var(--outline,#0F1B3D);border-radius:var(--radius-sm,12px);box-shadow:var(--shadow-hard-sm,4px 4px 0 0 #0F1B3D);background:#0F1B3D`;
  const v = `<video id="${id}" src="${esc(first.src)}"${first.poster ? ` poster="${esc(first.poster)}"` : ""} autoplay muted loop playsinline preload="metadata" aria-label="${esc(clip.alt || name + " in use")}" style="${vstyle(!!wide)}"></video>`;
  const swap = wide && portrait && portrait.src
    ? `<script>(function(){var v=document.getElementById(${JSON.stringify(id)});if(v&&window.matchMedia&&matchMedia("(max-width: 760px)").matches){v.setAttribute("style",${JSON.stringify(vstyle(false))});v.poster=${JSON.stringify(portrait.poster)};v.src=${JSON.stringify(portrait.src)};}})();</script>`
    : "";
  return `<figure class="launch-clip" style="margin:var(--space-3) 0 var(--space-4);padding:var(--space-4) var(--space-3);background:var(--brand-launch,#FFD21F);border:var(--border-w,3px) solid var(--outline,#0F1B3D);border-radius:var(--radius-md,20px);box-shadow:var(--shadow-hard-sm,4px 4px 0 0 #0F1B3D)">${href ? `<a href="${esc(href)}" rel="noopener nofollow ugc" style="display:block">${v}</a>` : v}${swap}<figcaption style="margin-top:var(--space-2);text-align:center;font:700 14px/1.3 var(--font-body,sans-serif);color:#0F1B3D">${esc(name)} in action</figcaption></figure>`;
}

async function loadPerson(c, env, user) {
  const p = await env.DB.prepare("SELECT id, username, display_name, bio, avatar_key, website, x_url, instagram_url, linkedin_url FROM participants WHERE username=? AND status='approved'").bind(user).first();
  if (!p) return null;
  const rows = await env.DB.prepare("SELECT * FROM entries WHERE participant_id=? AND status='published' AND hidden=0 AND day<=? ORDER BY day").bind(p.id, c.today).all();
  return { p, entries: rows.results };
}

export async function handlePublic(request, env, c) {
  const url = new URL(request.url);
  const path = url.pathname;
  if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });

  if (path === "/sitemap-participants.xml") return sitemap(env, c);
  if (path === "/u" || path === "/u/") return Response.redirect(c.site + "/community/", 302);

  const m = path.match(/^\/u\/([a-z0-9-]{3,24})(?:\/(day-(\d{2}(?:-bonus)?)))?(\/?)$/);
  if (!m) return notFound(c);
  const [, user, sub, dayStr, slash] = m;
  if (!slash) return Response.redirect(`${c.site}${path}/`, 301);

  const person = await loadPerson(c, env, user);
  if (!person) return notFound(c);
  const { p, entries } = person;
  const name = p.display_name || p.username;
  const byDay = {}; entries.forEach((e) => { byDay[e.day] = e; });
  const bonus = bonusFor(user);   // extra launches: listed, but not counted in "N of 30 shipped"
  const shipped = entries.length;
  const base = `/u/${user}/`;
  const bio = p.bio || "One product a day for thirty days.";
  const avatar = avatarAbs(c, p);
  const authorLd = { "@type": "Person", name, url: c.site + base, ...(avatar ? { image: avatar } : {}), ...(profileLinks(p).length ? { sameAs: profileLinks(p).map(([k]) => p[k]) } : {}) };

  if (sub && sub.startsWith("day-")) {
    const day = parseInt(dayStr, 10), e = dayStr.endsWith("-bonus") ? bonus.find((b) => b.key === dayStr) : byDay[day];
    if (!e) return notFound(c);
    const d = dayDate(c, day), t = pad(day) + (e.bonus ? " bonus" : ""), path2 = `${base}day-${dayStr}/`, pageUrl = c.site + path2, img = imgAbs(c, e);
    const clips = await loadClips(c);
    const clip = clipHtml(c, clips[`${user}/${e.key || day}`], e.product_name || "This product", /^https?:\/\//i.test(e.product_url || "") ? e.product_url : "");
    const body = `<header class="hero"><div class="wrap"><div class="hero__text"><p class="label">Day ${t} &middot; ${d.label} 2026 &middot; ${esc(e.type)}</p><h1>${esc(e.product_name)}</h1><p class="lead">${esc(e.pitch)}</p></div>${badge(day, 120)}</div></header>
<main class="wrap" style="padding-bottom:var(--space-6)">
<p class="help">By <a href="${base}">${esc(name)}</a></p>
${img ? `<img class="cover" src="${esc(img)}" alt="${esc(e.product_name)}" style="margin:var(--space-3) 0 var(--space-4)">` : ""}
${clip}
<div class="post">${md(e.body)}</div>
<article class="l30-card" style="margin-top:var(--space-5)"><header class="l30-card__head"><span class="l30-card__day">Day ${t}</span><span class="l30-card__type">${esc(e.type)}</span></header><div class="l30-card__body"><h2 class="l30-card__title">${esc(e.product_name)}</h2><p class="l30-card__text">${esc(e.pitch)}</p><div class="l30-card__foot"><a class="l30-btn l30-btn--primary" href="${esc(e.product_url)}" rel="noopener nofollow ugc">Grab it</a></div></div></article>
${shareBar(pageUrl, `Day ${t}: ${e.product_name} by ${name} #30products30days`, "Share this post")}
<section class="cm" id="comments" data-post="${esc(`${user}/${e.key || day}`)}" aria-labelledby="cm-h"><h2 id="cm-h">Comments</h2><noscript><p>Turn on JavaScript to read and add comments.</p></noscript></section>
<div class="actions"><a class="l30-btn l30-btn--secondary" href="${base}">More from ${esc(name)}</a></div>
</main>`;
    return html(shell(c, {
      path: path2, nav: "/community/", comments: true, ogType: "article", image: img, body,
      title: `Day ${t}: ${e.product_name} by ${name} | 30 Products in 30 Days`, ogTitle: `Day ${t}: ${e.product_name}`, desc: e.pitch,
      ld: { "@context": "https://schema.org", "@type": "BlogPosting", headline: `Day ${t}: ${e.product_name}`, description: e.pitch, datePublished: d.iso, dateModified: new Date(e.updated_at * 1000).toISOString(),
        url: pageUrl, mainEntityOfPage: pageUrl, image: img || c.site + "/social/og-image.png", author: authorLd,
        isPartOf: { "@type": "Blog", name: `${name}: 30 Products in 30 Days`, url: c.site + base }, publisher: { "@type": "Organization", name: "30 Products in 30 Days", url: c.site } },
    }));
  }

  const hero = (label, h1) => `<header class="hero hero--advent"><div class="wrap"><div class="who">${avatar ? `<img class="avatar" src="${esc(avatar)}" alt="${esc(name)}" width="384" height="384">` : ""}<div class="who__text"><p class="label">${label}</p><h1>${h1}</h1><p class="lead">${esc(bio)}</p></div></div>${linksHtml(p, name)}${badgesHtml(earnedBadges(entries.map((e) => e.day)), name)}${progress(shipped)}</div></header>`;
  const noindex = shipped === 0;   // thin pages stay out of search until the first post opens

  // blog index
  const pageUrl = c.site + base;
  const list = bonus.concat(entries.slice().reverse()).map((e) => {
    const t = e.key || pad(e.day);
    return `<li><a class="item" href="${base}day-${t}/">${badge(e.day, 64)}<div><h2>${esc(e.product_name)}${e.bonus ? " (bonus)" : ""}</h2><p>${esc(e.pitch)}</p></div></a></li>`;
  }).join("");
  const body = `${hero("Participant blog", `${esc(name)}<br><mark>blog</mark>`)}
<main class="wrap" style="padding-top:var(--space-5);padding-bottom:var(--space-6)">
${list ? `<ul class="list">${list}</ul>` : '<div class="nodata"><strong>No posts yet.</strong> Each day\'s post appears here as its door opens.</div>'}
${shareBar(pageUrl, `${name}'s 30 Products in 30 Days blog #30products30days`, "Share this blog")}
</main>`;
  return html(shell(c, {
    path: base, noindex, body,
    title: `${name}'s blog | 30 Products in 30 Days`, ogTitle: `${name}'s 30 Products in 30 Days blog`,
    desc: p.bio ? `${p.bio} ${shipped} of 30 products shipped.` : `${shipped} of 30 products shipped. Follow ${name} through the 30 Products in 30 Days challenge.`,
    ld: { "@context": "https://schema.org", "@type": "Blog", name: `${name}: 30 Products in 30 Days`, description: bio, url: pageUrl, author: authorLd,
      blogPost: entries.concat(bonus).map((e) => ({ "@type": "BlogPosting", headline: `Day ${pad(e.day)}${e.bonus ? " bonus" : ""}: ${e.product_name}`, url: `${c.site}${base}day-${e.key || pad(e.day)}/`, datePublished: dayDate(c, e.day).iso })) },
  }));
}

async function sitemap(env, c) {
  const rows = await env.DB.prepare(
    `SELECT p.username, e.day, e.updated_at FROM entries e JOIN participants p ON p.id=e.participant_id
     WHERE p.status='approved' AND p.username IS NOT NULL AND e.status='published' AND e.hidden=0 AND e.day<=? ORDER BY p.username, e.day LIMIT 20000`
  ).bind(c.today).all();
  const iso = (s) => new Date(s * 1000).toISOString().slice(0, 10);
  const users = new Map();
  for (const r of rows.results) {
    const u = users.get(r.username) || { last: 0, days: [] };
    u.last = Math.max(u.last, r.updated_at); u.days.push(r); users.set(r.username, u);
  }
  for (const name of bonusUsers()) {
    const u = users.get(name);
    if (u) for (const b of bonusFor(name)) { u.last = Math.max(u.last, b.updated_at); u.days.push(b); }
  }
  const url = (loc, last) => `<url><loc>${c.site}${loc}</loc><lastmod>${iso(last)}</lastmod></url>`;
  let out = "";
  for (const [user, u] of users) {
    out += url(`/u/${user}/`, u.last);
    for (const r of u.days) out += url(`/u/${user}/day-${r.key || pad(r.day)}/`, r.updated_at);
  }
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${out}</urlset>`,
    { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600, s-maxage=3600" } });
}
