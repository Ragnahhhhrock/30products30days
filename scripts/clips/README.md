# Home page clips

Screen-records each launch's real product (desktop 1280x720 since 20 Dec 2026, CLIP_VP=desktop; phone 390x693 otherwise) for its home page card (see LAUNCH_WORKFLOW.md, 2c).

    npm i puppeteer-core            # once
    echo '[["username/day","https://product.url/"]]' > list.json
    CLIP_OUT=rec node scripts/clips/tour.js list.json         # generic first-visit tour
    python3 scripts/clips/sheet.py rec/<username>-<day> 1.2 10 sheet.png   # pick the moment
    CLIP_DEST=launch-clips python3 scripts/clips/cut.py rec/<username>-<day> START END <username>-NN [speed]

Every non-GET request and analytics call is blocked during recording. bauble.js, jingle.js and putt.js are scripted bots for
game key moments; putt.js runs the game clock at quarter speed (pass speed 4 to cut.py).
