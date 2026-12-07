// Called when a launch is published (web form, MCP submit_launch): asks GitHub to make the launch's icon tile.
// Needs Worker secret GITHUB_DISPATCH_TOKEN: a fine-grained token for this one repo with only "Actions: Read and write".
// Never throws and never delays a publish for long: if it fails, the hourly sweep in icon-tile.yml makes the tile instead.
const REPO = "Ragnahhhhrock/30products30days";

export async function requestIconTile(env, username, day, entry) {
  if (!env.GITHUB_DISPATCH_TOKEN) { console.error("icon-tile: GITHUB_DISPATCH_TOKEN is not set on this Worker"); return false; }
  if (!username) return false;
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/icon-tile.yml/dispatches`, {
      method: "POST",
      signal: AbortSignal.timeout(4000),
      headers: {
        Authorization: `Bearer ${String(env.GITHUB_DISPATCH_TOKEN).trim()}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "30p30d-worker",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ref: "main",
        inputs: {
          username: String(username), day: String(day),
          name: String(entry.product_name || "").slice(0, 80), pitch: String(entry.pitch || "").slice(0, 140), type: String(entry.type || "Digital"),
        },
      }),
    });
    if (r.status !== 204) console.error(`icon-tile: GitHub refused the trigger (${r.status}): ${(await r.text()).slice(0, 200)}`);
    return r.status === 204;
  } catch (e) { console.error("icon-tile: trigger failed: " + e); return false; }
}
