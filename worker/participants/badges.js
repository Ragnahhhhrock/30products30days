// Badges: First launch (first post), the Made it half way badge (every day from 1 to 15 posted), then streaks of 3, 10, 20 and 30 posts in consecutive days. Shared by the participants and MCP Workers.
// A streak counts days (1 to 30) that have a published, visible post whose date has arrived (Perth time).
export const SITE_URL = "https://30products30days.com";
export const BADGES = [
  { id: "first-launch", n: 1, name: "First launch", desc: "Posted their first launch" },   // n = longest run needed; 1 = any post
  { id: "streak-3", n: 3, name: "3 in a row", desc: "3 posts in 3 consecutive days" },
  { id: "streak-10", n: 10, name: "10 in a row", desc: "10 posts in 10 consecutive days" },
  { id: "halfway", n: 15, name: "Made it half way", desc: "Posted all of days 1 to 15", firstDays: 15 },   // firstDays: needs every day from 1 to that number
  { id: "streak-20", n: 20, name: "20 in a row", desc: "20 posts in 20 consecutive days" },
  { id: "streak-30", n: 30, name: "30 in a row", desc: "30 posts in 30 consecutive days" },
];
export const badgeById = (id) => BADGES.find((b) => b.id === id);
export const badgeImg = (id) => `${SITE_URL}/brand/badges/${id}.svg`;

// Longest run of consecutive day numbers.
export function longestRun(days) {
  const s = [...new Set((days || []).map(Number).filter((d) => Number.isInteger(d) && d >= 1 && d <= 30))].sort((a, b) => a - b);
  let best = 0, run = 0, prev = -1;
  for (const d of s) { run = d === prev + 1 ? run + 1 : 1; prev = d; if (run > best) best = run; }
  return best;
}
// Badge ids earned for a list of opened post days, lowest first.
export const earnedBadges = (days) => {
  const r = longestRun(days);
  const have = new Set((days || []).map(Number));
  const hasFirst = (k) => { for (let d = 1; d <= k; d++) if (!have.has(d)) return false; return true; };
  return BADGES.filter((b) => (b.firstDays ? hasFirst(b.firstDays) : r >= b.n)).map((b) => b.id);
};

// Checks a participant's opened posts, records any newly earned badge and returns the new ones (empty when nothing new).
// Safe to call as often as you like: a badge is only ever awarded once.
export async function awardBadges(env, participantId, today) {
  const rows = await env.DB.prepare("SELECT day FROM entries WHERE participant_id=? AND status='published' AND hidden=0 AND day<=?").bind(participantId, today).all();
  const fresh = [];
  for (const id of earnedBadges(rows.results.map((r) => r.day))) {
    const r = await env.DB.prepare("INSERT OR IGNORE INTO badges (participant_id, badge, awarded_at, seen) VALUES (?, ?, ?, 0)").bind(participantId, id, Math.floor(Date.now() / 1000)).run();
    if (r.meta && r.meta.changes) fresh.push(badgeById(id));
  }
  return fresh;
}

export const awardMessage = (fresh) => fresh.length
  ? `Badge awarded: ${fresh.map((b) => `${b.name} (${b.desc})`).join(", ")}. It now shows on your profile and the community page.`
  : "";

// Best-effort email so the participant hears about it even if they posted through an agent. Never throws.
export async function emailBadges(env, me, fresh) {
  if (!fresh.length || !env.EMAIL || !me.email) return;
  try {
    const list = fresh.map((b) => `${b.name}: ${b.desc}`).join("\n");
    const text = `Nice one! You've been awarded:\n\n${list}\n\nIt now shows on your profile and the community page: ${SITE_URL}/community/\n`;
    const html = `<p>Nice one! You've been awarded:</p><ul>${fresh.map((b) => `<li><img src="${badgeImg(b.id)}" alt="" width="133" height="45"><br>${b.desc}</li>`).join("")}</ul><p>It now shows on your profile and the <a href="${SITE_URL}/community/">community page</a>.</p>`;
    await env.EMAIL.send({ to: me.email, from: "30 Products 30 Days <contact@30products30days.com>", subject: fresh.length > 1 ? "You earned new badges" : `You earned a badge: ${fresh[0].name}`, text, html });
  } catch (e) { /* ignore: the in-app notice still shows */ }
}
