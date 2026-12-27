// Comments on every post: launch posts (/u/<username>/day-NN/) and blog posts (/blog/<slug>/).
//   GET   /api/public/comments?post=<key>   visible comments, oldest first (plus who is signed in, if anyone)
//   POST  /api/comments                     { post, name, body, token }: visitors pass Turnstile; signed-in members post under their profile
//   GET   /api/admin/comments               latest 100, hidden ones included
//   PATCH /api/admin/comments/<id>          { hidden }
// Post keys: "<username>/<day>", "<username>/NN-bonus" "blog/<slug>" or "page/wrap-up" ("blog" and "page" are reserved usernames, so keys never clash).
// A launch has one thread, wherever it is shown. Comments are plain text: escaped on render and never turned into links.
import { bonusFor } from "./bonus.js";

export const MAX_BODY = 2000, MAX_LINKS = 2;

export async function postInfo(env, key, today, site) {
  if (key === "page/wrap-up") return { url: `${site}/wrap-up/`, title: "the wrap-up page" };
  let m = String(key || "").match(/^blog\/(day-[a-z0-9-]{1,100})$/);
  if (m) {
    const url = `${site}/blog/${m[1]}/`;
    const r = await fetch(url, { method: "HEAD", cf: { cacheTtl: 60 } }).catch(() => null);
    return r && r.ok ? { url, title: m[1] } : null;
  }
  m = String(key || "").match(/^([a-z0-9-]{3,24})\/(\d{2}-bonus|[1-9]\d?)$/);
  if (!m) return null;
  if (m[2].endsWith("-bonus")) {
    const b = bonusFor(m[1]).find((x) => x.key === m[2]);
    return b ? { url: `${site}/u/${m[1]}/day-${b.key}/`, title: b.product_name } : null;
  }
  const e = await env.DB.prepare(
    `SELECT e.product_name FROM entries e JOIN participants p ON p.id=e.participant_id
     WHERE p.username=? AND p.status='approved' AND e.day=? AND e.day<=? AND e.status='published' AND e.hidden=0`
  ).bind(m[1], Number(m[2]), today).first();
  return e ? { url: `${site}/u/${m[1]}/day-${m[2].padStart(2, "0")}/`, title: e.product_name } : null;
}

export async function listComments(env, key) {
  const rows = await env.DB.prepare(
    `SELECT c.id, c.name, c.body, c.created_at, p.username, p.display_name FROM comments c
     LEFT JOIN participants p ON p.id=c.participant_id AND p.status='approved' AND p.username IS NOT NULL
     WHERE c.post=? AND c.hidden=0 ORDER BY c.created_at, c.id LIMIT 500`
  ).bind(key).all();
  return rows.results.map((c) => ({ id: c.id, name: c.display_name || c.name, username: c.username || null, body: c.body, created_at: c.created_at }));
}

// Tells the organiser about a new comment. Best effort: a mail problem never loses the comment.
export async function notifyComment(env, to, from, c, info, site) {
  if (!to || !env.EMAIL) return;
  try {
    const text = `${c.name} commented on ${info.title}:\n\n${c.body}\n\nSee it: ${info.url}#comments\nHide it: ${site}/admin/\n`;
    await env.EMAIL.send({ to, from, subject: `New comment on ${info.title}`.slice(0, 150), text });
  } catch (e) { /* ignore */ }
}
