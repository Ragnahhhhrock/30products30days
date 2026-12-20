// Kestrel Strike: static game (ASSETS) plus a persistent global high score table (D1).
// Anti-cheat is light by design: a server-issued run token, a one-submit-per-run rule,
// per-IP rate limits and a plausibility check of score against flight time.

const ORIGINS = ["https://kestrelstrike.30products30days.com"];
const TOP = 10;
const MAX_MPS = 75;        // top speed is 72 m/s
// Ceiling on non-distance points (kills, combos, bridges, bosses, medals). Late stages pay far
// more per second than early ones (boss weak points x combo, lap multipliers), so the allowance
// grows with time and with the level reached; a strong Stage 4 run already scores ~400 pts/s.
const MAX_PTS_PS = 900;
const PTS_PER_LEVEL = 25000;
const BAD = /(fuck|shit|cunt|nigg|fag|bitch|dick|cock|pussy|rape|nazi|hitler|whore|slut|twat|wank)/i;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });

async function hashIp(req) {
  const ip = req.headers.get("cf-connecting-ip") || "unknown";
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("kestrelstrike:" + ip));
  return [...new Uint8Array(buf)].slice(0, 10).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function cleanName(v) {
  if (typeof v !== "string") return null;
  const n = v.normalize("NFKC").replace(/[^\p{L}\p{N} _.-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 12);
  if (!n || BAD.test(n.replace(/[ _.-]/g, ""))) return null;
  return n;
}

async function top(db, n) {
  const { results } = await db
    .prepare("SELECT name, score, km, level, kills, created FROM scores ORDER BY score DESC, created ASC LIMIT ?")
    .bind(n)
    .all();
  return results.map((r, i) => ({ rank: i + 1, ...r }));
}

function sameOrigin(req, url) {
  const o = req.headers.get("origin");
  if (!o) return false;
  return ORIGINS.includes(o) || o === url.origin || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);
}

async function api(req, env, url) {
  const now = Date.now();
  if (req.method === "GET" && url.pathname === "/api/scores") {
    const n = Math.min(50, Math.max(1, parseInt(url.searchParams.get("n") || TOP, 10) || TOP));
    return json({ scores: await top(env.DB, n) });
  }
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!sameOrigin(req, url)) return json({ error: "Forbidden" }, 403);
  const ip = await hashIp(req);

  if (url.pathname === "/api/start") {
    const c = await env.DB.prepare("SELECT COUNT(*) AS c FROM sessions WHERE ip = ? AND started > ?").bind(ip, now - 36e5).first();
    if (c.c >= 150) return json({ error: "Too many flights. Try again later." }, 429);
    const token = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO sessions (id, started, ip) VALUES (?, ?, ?)").bind(token, now, ip).run();
    await env.DB.prepare("DELETE FROM sessions WHERE started < ?").bind(now - 864e5).run();
    return json({ token });
  }

  if (url.pathname === "/api/scores") {
    let b;
    try {
      const t = await req.text();
      if (t.length > 2000) throw 0;
      b = JSON.parse(t);
    } catch {
      return json({ error: "Bad request" }, 400);
    }
    const name = cleanName(b.name);
    if (!name) return json({ error: "Pick a different name (1 to 12 letters or numbers)." }, 400);
    const { score, metres, level, kills, token } = b;
    if (typeof token !== "string" || ![score, metres, level, kills].every(Number.isInteger)) return json({ error: "Bad request" }, 400);
    if (score < 1 || score > 1e8 || metres < 0 || metres > score || level < 1 || level > 999 || kills < 0 || kills > 1e5)
      return json({ error: "Bad request" }, 400);

    const used = await env.DB.prepare("SELECT COUNT(*) AS c FROM sessions WHERE ip = ? AND started > ? AND used = 1").bind(ip, now - 36e5).first();
    if (used.c >= 40) return json({ error: "Too many submissions. Try again later." }, 429);
    const s = await env.DB.prepare("SELECT started, used, ip FROM sessions WHERE id = ?").bind(token).first();
    if (!s || s.used || s.ip !== ip) return json({ error: "That flight has already been logged." }, 409);
    const secs = (now - s.started) / 1000;
    if (metres > secs * MAX_MPS + 50 || level > secs / 30 + 4 || score - metres > secs * MAX_PTS_PS + level * PTS_PER_LEVEL + 5000) return json({ error: "Score rejected." }, 422);
    const upd = await env.DB.prepare("UPDATE sessions SET used = 1 WHERE id = ? AND used = 0").bind(token).run();
    if (!upd.meta.changes) return json({ error: "That flight has already been logged." }, 409);

    const km = Math.round(metres / 100) / 10;
    await env.DB.prepare("INSERT INTO scores (name, score, km, level, kills, created, ip) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind(name, score, km, level, kills, now, ip)
      .run();
    const r = await env.DB.prepare("SELECT COUNT(*) AS c FROM scores WHERE score > ? OR (score = ? AND created < ?)").bind(score, score, now).first();
    return json({ ok: true, name, rank: r.c + 1, scores: await top(env.DB, TOP) });
  }
  return json({ error: "Not found" }, 404);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.hostname === "www.kestrelstrike.30products30days.com") {
      url.hostname = "kestrelstrike.30products30days.com";
      return Response.redirect(url.toString(), 301);
    }
    if (url.pathname.startsWith("/api/")) {
      try {
        return await api(req, env, url);
      } catch {
        return json({ error: "Scoreboard unavailable" }, 503);
      }
    }
    const res = await env.ASSETS.fetch(req);
    const h = new Headers(res.headers);
    h.set("x-content-type-options", "nosniff");
    h.set("referrer-policy", "strict-origin-when-cross-origin");
    h.set("permissions-policy", "camera=(), microphone=(), geolocation=()");
    h.set("strict-transport-security", "max-age=31536000");
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
  },
};
