# Repo rules

Read `design-system/README.md` and `design-system/tokens.json` before building anything. Nothing ships that does not conform to them.

## Product launches

For every new product launch, follow `LAUNCH_WORKFLOW.md` (blog post, Instagram post, Facebook post).

## No prices (rule 10 Dec 2026)
Do not mention price (including "free") in product launches, blog posts, social media posts, social images or the digest email.

## Challenge badge (every product)
Every product built for the challenge must carry the "Part of 30 Products 30 Days" badge (source: https://30products30days.com/badge/). Put it on the product's homepage or home screen only (footer or main page area); do not add it, or any 30 Products 30 Days mention, elsewhere in the product's repo, linking to https://30products30days.com/?ref=badge. Paste the snippet as is: no script, no tracking, nothing to host. Do not recolour or redraw it. Use the light snippet on light pages, the dark one on dark pages. If the product has no HTML (physical, service), use a plain link to the same URL on its page or link-in-bio.

Light page:
```html
<a href="https://30products30days.com/?ref=badge" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:10px;min-height:44px;padding:6px 20px 6px 8px;background:#FFD21F;color:#0F1B3D;border:3px solid #0F1B3D;border-radius:999px;box-shadow:4px 4px 0 0 #0F1B3D;font:700 15px/1.2 'DM Sans',Arial,sans-serif;text-decoration:none"><img src="https://30products30days.com/brand/logos/launch-badge.svg" alt="" width="32" height="32" style="display:block"><span>Part of 30 Products 30 Days</span></a>
```
Dark page:
```html
<a href="https://30products30days.com/?ref=badge" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:10px;min-height:44px;padding:6px 20px 6px 8px;background:#16234F;color:#F2F5FA;border:3px solid #F2F5FA;border-radius:999px;box-shadow:4px 4px 0 0 #050A1F;font:700 15px/1.2 'DM Sans',Arial,sans-serif;text-decoration:none"><img src="https://30products30days.com/brand/logos/launch-badge.svg" alt="" width="32" height="32" style="display:block"><span>Part of 30 Products 30 Days</span></a>
```
