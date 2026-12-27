// Blog posts sent as an email (27 Dec 2026). A post with "email: yes" in its front matter is listed in /blog/email.json by blog/build.py.
// The hourly check (10:15 to 17:15 Perth) emails it on the day of its date, once, to every subscriber and every approved participant.
const SITE = "https://30products30days.com";
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const abs = (u) => (u.startsWith("/") ? SITE + u : u);
const LINK = /\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)/g;
const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(LINK, (m, t, u) => `<a href="${abs(u)}" style="color:#3A49E6">${t}</a>`);

export function mdEmail(body) {
  const out = []; let para = [], items = [];
  const P = "margin:0 0 16px;font:400 17px/1.6 Arial,sans-serif;color:#0F1B3D";
  const flush = () => {
    if (para.length) { out.push(`<p style="${P}">${inline(para.join(" "))}</p>`); para = []; }
    if (items.length) { out.push(`<ul style="margin:0 0 16px;padding:0 0 0 22px;font:400 17px/1.6 Arial,sans-serif;color:#0F1B3D">${items.map((i) => `<li>${inline(i)}</li>`).join("")}</ul>`); items = []; }
  };
  String(body || "").split(/\r?\n/).forEach((l) => {
    if (!l.trim()) flush();
    else if (l.startsWith("## ")) { flush(); out.push(`<h2 style="margin:28px 0 12px;font:800 22px/1.2 'Arial Black',Arial,sans-serif;color:#0F1B3D">${inline(l.slice(3))}</h2>`); }
    else if (l.startsWith("- ")) { if (para.length) flush(); items.push(l.slice(2)); }
    else { if (items.length) flush(); para.push(l.trim()); }
  });
  flush();
  return out.join("");
}
const mdText = (b) => String(b || "").replace(/\*\*(.+?)\*\*/g, "$1").replace(LINK, (m, t, u) => `${t} (${abs(u)})`).replace(/^## /gm, "");

export function renderPost(p, unsub) {
  const url = p.url && p.url.startsWith("/") ? SITE + p.url : `${SITE}/blog/${p.slug}/`;
  const btn = p.button || "Leave a comment", go = p.button ? url : url + "#comments";
  const pic = p.image && p.image.startsWith("/") ? `<a href="${esc(url)}"><img src="${esc(SITE + p.image)}" alt="${esc(p.title)}" width="546" style="display:block;width:100%;height:auto;border:3px solid #0F1B3D;border-radius:16px;margin:0 0 20px"></a>` : "";
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;background:#F2F5FA"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F2F5FA"><tr><td align="center" style="padding:24px 12px">` +
    `<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px">` +
    `<tr><td style="padding:0 0 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFD21F;border:3px solid #0F1B3D;border-radius:28px"><tr><td style="padding:24px">` +
    `<p style="margin:0 0 8px;font:700 13px/1.3 Arial,sans-serif;letter-spacing:2px;color:#0F1B3D">30 PRODUCTS 30 DAYS</p>` +
    `<h1 style="margin:0;font:800 32px/1.1 'Arial Black',Arial,sans-serif;color:#0F1B3D">${esc(p.title)}</h1>` +
    `<p style="margin:12px 0 0;font:400 17px/1.5 Arial,sans-serif;color:#0F1B3D">${esc(p.summary)}</p></td></tr></table></td></tr>` +
    `<tr><td><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border:3px solid #0F1B3D;border-radius:20px"><tr><td style="padding:24px 24px 28px">${pic}${mdEmail(p.body)}` +
    `<p style="margin:24px 0 0"><a href="${esc(go)}" style="display:inline-block;padding:14px 28px;background:#4B5BFF;color:#FFFFFF;border:3px solid #0F1B3D;border-radius:999px;font:700 15px/1 Arial,sans-serif;text-decoration:none">${esc(btn)}</a></p>` +
    `</td></tr></table></td></tr>` +
    `<tr><td style="padding:24px 4px 0;font:400 13px/1.5 Arial,sans-serif;color:#33415F">You get this because you subscribed or signed up to take part at 30products30days.com. <a href="${esc(url)}" style="color:#3A49E6">Read it on the site</a> or <a href="${esc(unsub)}" style="color:#3A49E6">unsubscribe</a>.</td></tr>` +
    `</table></td></tr></table></body></html>`;
  const text = [p.title, "", p.summary, "", mdText(p.body), "", `${btn}: ${go}`, "", `Unsubscribe: ${unsub}`].join("\n");
  return { subject: p.title, html, text };
}

// Subscribers (already minus unsubscribes) plus approved participants, one email per address.
export async function audience(env, subs) {
  const un = await env.DB.prepare("SELECT lower(email) AS e FROM digest_unsub").all();
  const skip = new Set((un.results || []).map((r) => r.e));
  const people = await env.PDB.prepare("SELECT lower(email) AS e FROM participants WHERE status='approved'").all();
  return [...new Set([...subs, ...(people.results || []).map((r) => String(r.e).trim())])].filter((e) => !skip.has(e));
}

export async function sendDuePosts(env, today, subs, deliver, unsubUrl) {
  const r = await fetch(`${SITE}/blog/email.json?t=${Date.now()}`);
  if (r.status === 404) return { skipped: "no email posts" };
  if (!r.ok) throw new Error("email.json " + r.status);
  const due = (await r.json()).filter((p) => p.date === today), out = [];
  if (!due.length) return { skipped: "nothing due" };
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS post_email_log (slug TEXT PRIMARY KEY, sent_at TEXT NOT NULL, sent INTEGER NOT NULL, failed INTEGER NOT NULL)").run();
  for (const p of due) {
    // Claim the post before sending, so it can never go out twice.
    const c = await env.DB.prepare("INSERT OR IGNORE INTO post_email_log (slug, sent_at, sent, failed) VALUES (?,?,0,0)").bind(p.slug, new Date().toISOString()).run();
    if (!c.meta.changes) { out.push({ slug: p.slug, skipped: "already sent" }); continue; }
    let sent = 0, failed = 0;
    for (const to of await audience(env, await subs())) {
      const unsub = await unsubUrl(env, to);
      try { await deliver(env, { to, ...renderPost(p, unsub) }, unsub); sent++; }
      catch (e) { failed++; console.error("post email failed", to, String((e && e.message) || e)); }
    }
    if (!sent) await env.DB.prepare("DELETE FROM post_email_log WHERE slug=?").bind(p.slug).run();   // nobody got it: the next hourly check tries again
    else await env.DB.prepare("UPDATE post_email_log SET sent=?, failed=? WHERE slug=?").bind(sent, failed, p.slug).run();
    out.push({ slug: p.slug, sent, failed });
  }
  return out;
}
