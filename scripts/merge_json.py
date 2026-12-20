#!/usr/bin/env python3
"""merge_json.py BASE_SHA PATH OURS_FILE -> writes PATH (20 Dec 2026)

Three-way merge of a flat JSON object (data/launch-clips.json, launch-icons.json, ...): start from the current
file (another run's saved version), then apply this run's changes relative to BASE_SHA: keys it added or changed
take its value, keys it removed are removed. Lets two overlapping workflow runs both save their clips."""
import json, subprocess, sys
base_sha, path, ours_file = sys.argv[1:4]
def show(ref):
    r = subprocess.run(["git", "show", f"{ref}:{path}"], capture_output=True, text=True)
    return json.loads(r.stdout) if r.returncode == 0 and r.stdout.strip() else {}
base, ours = show(base_sha), json.load(open(ours_file))
try:
    theirs = json.load(open(path))
except FileNotFoundError:
    theirs = {}
out = dict(theirs)
for k, v in ours.items():
    if base.get(k) != v:
        out[k] = v
for k in base:
    if k not in ours:
        out.pop(k, None)
open(path, "w").write(json.dumps(out, indent=2 if path.endswith("launch-clips.json") else 1, ensure_ascii=False) + "\n")
