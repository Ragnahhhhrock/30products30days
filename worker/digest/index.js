// Daily launch digest (rules set 4 Dec 2026).
//   01:00 Perth (cron 0 17 * * * UTC): compile every launch from the previous Perth day (all community members, each launch once)
//                                     and store the list in D1 (digest_compiled).
//   08:00 Perth (cron 0 0 * * * UTC):  email that list to everyone who opted in (signups.consent = 1, minus digest_unsub),
//                                     plus the optional MONITOR_EMAIL copy. Nothing is sent when there were no launches.
// Also serves the unsubscribe page. No Gmail drafts: the Worker sends through Cloudflare Email Service.
// Bindings: DB (D1 30p30d-signups), EMAIL (Email Service). Secrets: UNSUB_SECRET, DIGEST_ADMIN_TOKEN, optional MONITOR_EMAIL.
import { sendDuePosts } from "./posts.js";
export const CRON_COMPILE = "0 17 * * *", CRON_SEND = "0 0 * * *", CRON_POSTS = "15 2-9 * * *";   // CRON_POSTS: 10:15 to 17:15 Perth, blog posts sent as email

const SITE = "https://30products30days.com";
const API = "https://30p30d-participants.malgordonperth.workers.dev";
const FROM = "30 Products 30 Days <contact@30products30days.com>";
const START = Date.UTC(2026, 10, 28);   // Day 1 = 28 Nov 2026 (Perth calendar date)
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const EMAIL_RE = /^[^@\s]{1,64}@[^@\s]+\.[^@\s]{2,}$/;

const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = (n) => (n < 10 ? "0" : "") + n;
const perthDate = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Perth" }).format(now);   // YYYY-MM-DD
const dayFor = (ymd) => { const [y, m, d] = ymd.split("-").map(Number); return Math.floor((Date.UTC(y, m - 1, d) - START) / 864e5) + 1; };
export const yesterdayDay = (now = new Date()) => dayFor(perthDate(now)) - 1;
const dayDate = (day) => { const d = new Date(START + (day - 1) * 864e5); return `${DOW[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; };

// ---------- unsubscribe tokens ----------
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
export async function sign(env, email) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(env.UNSUB_SECRET || "")), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(email.toLowerCase()))).slice(0, 40);
}
function same(a, b) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
export const unsubUrl = async (env, email) => `${SITE}/digest/unsubscribe?e=${encodeURIComponent(email)}&t=${await sign(env, email)}`;

// ---------- data ----------
async function ensure(env) {
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS digest_unsub (email TEXT PRIMARY KEY, at TEXT NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS digest_log (day INTEGER PRIMARY KEY, sent_at TEXT NOT NULL, sent INTEGER NOT NULL, failed INTEGER NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS digest_compiled (day INTEGER PRIMARY KEY, compiled_at TEXT NOT NULL, launches TEXT NOT NULL)"),
  ]);
}
// Launches API. Goes through the PARTICIPANTS service binding: from 18 Dec 2026 the digest crashed on every run because its request to
// the participants Worker's public workers.dev address failed. The public address is only a fallback for when the binding is missing.
const apiGet = (env) => async (path) => {
  const req = new Request(API + path, { headers: { Origin: SITE } });
  const r = env && env.PARTICIPANTS ? await env.PARTICIPANTS.fetch(req) : await fetch(req);
  if (!r.ok) throw new Error("launches API " + path + " " + r.status + " " + (await r.text()).slice(0, 200));
  return r.json();
};

// Icon tile for the email (rule 7 Dec 2026). Email clients do not render SVG, so each tile has a PNG twin at
// /launch-icons/png/<name>.png (made with rsvg-convert, see LAUNCH_WORKFLOW.md). No thumbnails or screenshots in the email.
const iconPng = (p) => (p && /^\/launch-icons\/[\w-]+\.svg$/.test(p) ? SITE + p.replace("/launch-icons/", "/launch-icons/png/").replace(/\.svg$/, ".png") : "");
const initials = (n) => String(n || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";

export async function launchesFor(day, fetcher = apiGet()) {
  const d = await fetcher("/api/public/participants");
  const people = (d.participants || []).filter((p) => p.shipped > 0);
  const tags = await fetch(SITE + "/data/launch-tags.json").then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  const icons = await fetch(SITE + "/data/launch-icons.json").then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  const lists = await Promise.all(people.map((p) => fetcher("/api/public/u/" + encodeURIComponent(p.username)).then((u) =>
    (u.entries || []).filter((e) => e.day === day).map((e) => ({ ...e, username: p.username, by: p.display_name || p.username, tags: tags[p.username + "/" + (e.key || e.day)] || [], icon: iconPng(icons[p.username + "/" + (e.key || e.day)]) }))).catch(() => [])));
  const all = [].concat(...lists).sort((a, b) => (b.updated_at || 0) - (a.updated_at || 0));
  // Each launch appears once: the organiser and the community member Mal Gordon are the same person, so keep one entry per
  // product (newest wins). Key on the launch post URL and on the normalised product name.
  const seen = new Set(), out = [];
  for (const e of all) {
    const keys = [postUrl(e), "name:" + String(e.product_name || "").trim().toLowerCase().replace(/\s+/g, " ")];
    if (keys.some((k) => seen.has(k))) continue;
    keys.forEach((k) => seen.add(k));
    out.push(e);
  }
  return out;
}

// Everyone who opted in (signups.consent = 1: followers, builders and digest subscribers), minus anyone who unsubscribed,
// plus the organiser's monitor copy. One address, one email.
async function subscribers(env) {
  await ensure(env);
  const r = await env.DB.prepare("SELECT s.email, s.name FROM signups s WHERE s.consent = 1 AND lower(s.email) NOT IN (SELECT lower(email) FROM digest_unsub)").all();
  const seen = new Set(), out = [];
  const add = (e) => { const k = String(e || "").trim().toLowerCase(); if (EMAIL_RE.test(k) && !seen.has(k)) { seen.add(k); out.push({ email: k }); } };
  (r.results || []).forEach((x) => add(x.email));
  add(env.MONITOR_EMAIL);
  return out;
}

// 01:00 Perth: compile and store the previous day's launches.
export async function compileDay(env, day, fetcher) {
  await ensure(env);
  if (day < 1 || day > 30) return { skipped: "outside the challenge" };
  const launches = await launchesFor(day, fetcher || apiGet(env));
  await env.DB.prepare("INSERT OR REPLACE INTO digest_compiled (day, compiled_at, launches) VALUES (?,?,?)").bind(day, new Date().toISOString(), JSON.stringify(launches)).run();
  return { day, compiled: launches.length };
}
// 08:00 Perth: use the stored list; compile live only if the 01:00 run did not happen.
async function compiledFor(env, day, fetcher) {
  await ensure(env);
  const row = await env.DB.prepare("SELECT launches FROM digest_compiled WHERE day=?").bind(day).first();
  if (row) { try { return JSON.parse(row.launches); } catch (e) {} }
  await compileDay(env, day, fetcher);
  const again = await env.DB.prepare("SELECT launches FROM digest_compiled WHERE day=?").bind(day).first();
  return again ? JSON.parse(again.launches) : [];
}

// ---------- email ----------
const postUrl = (e) => `${SITE}/u/${encodeURIComponent(e.username)}/day-${e.key || pad(e.day)}/`;   // dedupe key only, never linked
// Rule (10 Dec 2026): entries link to the product, not the launch blog post.
const productUrl = (e) => (/^https?:\/\//i.test(e.product_url || "") ? e.product_url : "");
export function subjectFor(day, n) { return `Day ${pad(day)}: ${n} launch${n === 1 ? "" : "es"} from yesterday`; }

export function renderEmail(day, launches, unsub) {
  const when = dayDate(day);
  const rows = launches.map((e) => {
    // Rule (11 Dec 2026): a community member's name links to their profile page.
    const byHtml = e.by ? `by <a href="${esc(SITE + "/u/" + encodeURIComponent(e.username) + "/")}" style="color:#0F1B3D;text-decoration:underline">${esc(e.by)}</a>` : "";
    const metaHtml = [byHtml, esc((e.tags || []).join(" · "))].filter(Boolean).join("  ·  ");
    return `<tr><td style="padding:0 0 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border:3px solid #0F1B3D;border-radius:20px"><tr><td width="104" valign="top" style="padding:16px 0 16px 20px">` +
      (e.icon ? `${productUrl(e) ? `<a href="${esc(productUrl(e))}">` : "<span>"}<img src="${esc(e.icon)}" alt="" width="104" height="104" style="display:block;width:104px;height:104px;border:3px solid #0F1B3D;border-radius:20px">${productUrl(e) ? "</a>" : "</span>"}`
              : `<div style="width:98px;height:98px;line-height:98px;text-align:center;background:#FFD21F;border:3px solid #0F1B3D;border-radius:20px;font:800 36px/98px 'Arial Black',Arial,sans-serif;color:#0F1B3D">${esc(initials(e.product_name))}</div>`) +
      `</td><td valign="top" style="padding:16px 20px">` +
      (productUrl(e) ? `<a href="${esc(productUrl(e))}" style="font:800 20px/1.2 'Arial Black',Arial,sans-serif;color:#0F1B3D;text-decoration:underline">${esc(e.product_name || "Untitled")}</a>` : `<span style="font:800 20px/1.2 'Arial Black',Arial,sans-serif;color:#0F1B3D">${esc(e.product_name || "Untitled")}</span>`) +
      `<p style="margin:8px 0 0;font:400 16px/1.5 Arial,sans-serif;color:#33415F">${esc(e.pitch || "")}</p>` +
      `<p style="margin:8px 0 0;font:700 13px/1.4 Arial,sans-serif;color:#0F1B3D">${metaHtml}</p>` +
      `</td></tr></table></td></tr>`;
  }).join("");
  const html = `<!doctype html><html lang="en"><body style="margin:0;padding:0;background:#F2F5FA"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F2F5FA"><tr><td align="center" style="padding:24px 12px">` +
    `<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px">` +
    `<tr><td style="padding:0 0 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFD21F;border:3px solid #0F1B3D;border-radius:28px"><tr><td style="padding:24px">` +
    `<p style="margin:0 0 8px;font:700 13px/1.3 Arial,sans-serif;letter-spacing:2px;color:#0F1B3D">DAY ${pad(day)} · ${esc(when.toUpperCase())}</p>` +
    `<h1 style="margin:0;font:800 32px/1.1 'Arial Black',Arial,sans-serif;color:#0F1B3D">Yesterday’s launches</h1>` +
    `<p style="margin:8px 0 0;font:400 16px/1.5 Arial,sans-serif;color:#0F1B3D">${launches.length} new product${launches.length === 1 ? "" : "s"} from the 30 Products 30 Days challenge.</p>` +
    `</td></tr></table></td></tr>${rows}` +
    `<tr><td style="padding:8px 4px 0"><a href="${SITE}/" style="display:inline-block;padding:12px 28px;background:#4B5BFF;color:#FFFFFF;border:3px solid #0F1B3D;border-radius:999px;font:700 15px/1 Arial,sans-serif;text-decoration:none">See every launch</a></td></tr>` +
    `<tr><td style="padding:24px 4px 0;font:400 13px/1.5 Arial,sans-serif;color:#33415F">You get this because you subscribed on 30products30days.com. <a href="${esc(unsub)}" style="color:#3A49E6">Unsubscribe</a>.</td></tr>` +
    `</table></td></tr></table></body></html>`;
  const text = [`Day ${pad(day)} · ${when}`, "Yesterday's launches", ""]
    .concat(launches.map((e) => `${e.product_name || "Untitled"} (${e.by || e.username})\n${e.pitch || ""}\n${productUrl(e)}\n`))
    .concat([`See every launch: ${SITE}/`, "", `Unsubscribe: ${unsub}`]).join("\n");
  return { html, text };
}

async function sendOne(env, to, day, launches) {
  const unsub = await unsubUrl(env, to);
  const { html, text } = renderEmail(day, launches, unsub);
  await deliver(env, { to, subject: subjectFor(day, launches.length), text, html }, unsub);
}
async function deliver(env, m, unsub) {
  const msg = { from: FROM, ...m };
  try { await env.EMAIL.send({ ...msg, headers: { "List-Unsubscribe": `<${unsub}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } }); }
  catch (e) { await env.EMAIL.send(msg); }   // retry without headers in case the binding rejects them
}

export async function runDigest(env, day, { force = false, only = null, fetcher } = {}) {
  await ensure(env);
  if (day < 1 || day > 30) return { skipped: "outside the challenge" };
  if (!only && !force && await env.DB.prepare("SELECT 1 FROM digest_log WHERE day=?").bind(day).first()) return { skipped: "already sent" };
  const launches = await compiledFor(env, day, fetcher);
  if (!launches.length) return { skipped: "no launches" };
  // Claim the day before sending so two overlapping runs can never both email the digest.
  if (!only && !force) {
    const claim = await env.DB.prepare("INSERT OR IGNORE INTO digest_log (day, sent_at, sent, failed) VALUES (?,?,0,0)").bind(day, new Date().toISOString()).run();
    if (!claim.meta || claim.meta.changes === 0) return { skipped: "already sent" };
  }
  const list = only ? [{ email: only }] : await subscribers(env);
  let sent = 0, failed = 0;
  const errors = [];
  for (let i = 0; i < list.length; i += 10) {
    await Promise.all(list.slice(i, i + 10).map((s) => sendOne(env, s.email, day, launches).then(() => { sent++; }, (e) => { failed++; if (errors.length < 3) errors.push(String((e && e.message) || e)); console.error("digest send failed", s.email, String((e && e.message) || e)); })));
  }
  if (!only) {
    if (sent === 0 && failed > 0) await env.DB.prepare("DELETE FROM digest_log WHERE day=?").bind(day).run();
    else await env.DB.prepare("INSERT OR REPLACE INTO digest_log (day, sent_at, sent, failed) VALUES (?,?,?,?)").bind(day, new Date().toISOString(), sent, failed).run();
  }
  return { day, launches: launches.length, subscribers: list.length, sent, failed, errors };
}

// ---------- unsubscribe pages ----------
const page = (title, body, status = 200) => new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title>` +
  `<style>@font-face{font-family:"Bricolage Grotesque";font-weight:800;src:url(/design-system/fonts/BricolageGrotesque-ExtraBold.ttf)}body{margin:0;background:#F2F5FA;color:#0F1B3D;font:400 17px/1.55 "DM Sans",Arial,sans-serif;display:grid;place-items:center;min-height:100vh;padding:16px}` +
  `main{max-width:480px;background:#FFFFFF;border:3px solid #0F1B3D;border-radius:28px;box-shadow:8px 8px 0 0 #0F1B3D;padding:32px}h1{margin:0 0 12px;font:800 32px/1.1 "Bricolage Grotesque","Arial Black",Arial,sans-serif;letter-spacing:-1px}p{margin:0 0 16px}` +
  `button,a.b{display:inline-flex;align-items:center;min-height:44px;padding:12px 28px;background:#4B5BFF;color:#FFFFFF;border:3px solid #0F1B3D;border-radius:999px;box-shadow:4px 4px 0 0 #0F1B3D;font:700 15px/1 "DM Sans",Arial,sans-serif;text-decoration:none;cursor:pointer}</style></head><body><main>${body}</main></body></html>`,
  { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });

async function unsubscribe(request, env, url) {
  let email = url.searchParams.get("e") || "", token = url.searchParams.get("t") || "";
  if (request.method === "POST") { try { const f = await request.formData(); email = String(f.get("e") || email); token = String(f.get("t") || token); } catch (e) {} }
  email = email.trim().toLowerCase();
  if (!EMAIL_RE.test(email) || !same(await sign(env, email), token)) return page("Link not valid", `<h1>That link didn’t work</h1><p>The unsubscribe link looks incomplete. Use the link from the latest digest email.</p><a class="b" href="${SITE}/">Back to the site</a>`, 400);
  if (request.method === "POST") {
    await ensure(env);
    await env.DB.prepare("INSERT OR REPLACE INTO digest_unsub (email, at) VALUES (?,?)").bind(email, new Date().toISOString()).run();
    return page("Unsubscribed", `<h1>You’re unsubscribed</h1><p>No more digest or update emails to ${esc(email)}.</p><a class="b" href="${SITE}/">Back to the site</a>`);
  }
  return page("Unsubscribe", `<h1>Stop these emails?</h1><p>This stops the daily launch digest and challenge updates going to ${esc(email)}.</p><form method="post" action="/digest/unsubscribe"><input type="hidden" name="e" value="${esc(email)}"><input type="hidden" name="t" value="${esc(token)}"><button type="submit">Unsubscribe</button></form>`);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/digest/unsubscribe" && (request.method === "GET" || request.method === "POST")) return unsubscribe(request, env, url);
    if (url.pathname.startsWith("/digest/admin/")) {
      const ok = env.DIGEST_ADMIN_TOKEN && same(request.headers.get("Authorization") || "", "Bearer " + env.DIGEST_ADMIN_TOKEN);
      if (!ok) return new Response("Forbidden", { status: 403 });
      const day = parseInt(url.searchParams.get("day"), 10) || yesterdayDay();
      if (url.pathname === "/digest/admin/preview") {
        const launches = await compiledFor(env, day);
        return new Response(renderEmail(day, launches, SITE + "/digest/unsubscribe?e=preview&t=preview").html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
      }
      if (url.pathname === "/digest/admin/test" && request.method === "POST") {   // sends one copy to ?to=
        const to = (url.searchParams.get("to") || "").toLowerCase();
        if (!EMAIL_RE.test(to)) return new Response("Add ?to=address", { status: 400 });
        return Response.json(await runDigest(env, day, { only: to }));
      }
      if (url.pathname === "/digest/admin/compile" && request.method === "POST") return Response.json(await compileDay(env, day));
      if (url.pathname === "/digest/admin/run" && request.method === "POST") return Response.json(await runDigest(env, day, { force: url.searchParams.get("force") === "1" }));
    }
    return new Response("Not found", { status: 404 });
  },
  async scheduled(event, env, ctx) {
    if (event.cron === CRON_POSTS) {
      const run = sendDuePosts(env, perthDate(new Date(event.scheduledTime)), async () => (await subscribers(env)).map((s) => s.email), deliver, unsubUrl);
      ctx.waitUntil(run.then((r) => console.log("post email", JSON.stringify(r)), (e) => { console.error("post email failed", String((e && e.stack) || e)); throw e; }));
      return;
    }
    const day = yesterdayDay(new Date(event.scheduledTime));   // both runs fall on the Perth morning after the launch day
    const send = event.cron === CRON_SEND;   // only the 08:00 run ever emails; any other schedule just compiles
    const job = send ? runDigest(env, day) : compileDay(env, day);
    ctx.waitUntil(job.then((r) => console.log(send ? "digest" : "compile", JSON.stringify(r)), (e) => { console.error((send ? "digest" : "compile") + " failed, day " + day, String((e && e.stack) || e)); throw e; }));
  },
};
