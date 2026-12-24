# Kestrel Strike design system

Neon grid at night, seen as a toy-sized world (tilt-shift). Everything glows; nothing is flat white.
Build every page, asset and social image to this guide. Extend the guide before adding anything it doesn't cover.

## Brand
- **Name:** Kestrel Strike (never "Kestrel Dodge" or "Neon Grid" in public copy).
- **Logo:** `public/brand/logo.png` (transparent) and `logo-dark.png` (on #05030F). Rounded tile (`brand/tile.png`: three-quarter front render of the Kestrel over the neon canyon, cyan glowing border) left, KESTREL in cyan over S T R I K E in magenta, wide tracking.
- **App icons:** full-bleed render tile. Favicon keeps the line mark (renders cleanly at 16px).
- **Mark:** `public/brand/mark.svg`, the cyan jet outline over a magenta grid. App icons (`public/icons/`) are the mark on the night gradient with 112/512 corner radius.
- Keep clear space of half the mark's height round the logo. Never recolour, outline or put it on a light background.

## Colour tokens
| Token | Hex | Use |
|---|---|---|
| `--sky` | #05030F | Page and canvas background |
| `--night` | #140A3A | Top of icon and page gradients |
| `--card` | rgba(6,8,26,.92) | Panels and cards |
| `--track` | #161C3A | Empty meter tracks, input fill #0B1030 |
| `--cyan` | #00E5FF | Primary: headings, primary buttons, borders, player |
| `--coral` (magenta) | #FF2BD6 | Secondary: section labels, combat zone, focus rings |
| `--amber` | #FFB020 | Bombs, warnings, ground targets |
| `--sun` | #FFD23F | Rare highlight only |
| `--ink` | #E6FCFF | Body text |
| Stripe | #635BFF | Coffee button only |

Glow = `box-shadow:0 0 12-30px` of the same colour at .35-.6 alpha, plus `text-shadow:0 0 8-14px` on display type.

## Type
- **Display:** Orbitron 800 (titles 30-52px, section labels 16px uppercase +.08em tracking, HUD numbers 18-20px).
- **Body/UI:** Inter 400/600/700, 16px body, 13-15px small and keys.
- Sentence case everywhere except HUD/section labels.

## Layout and components
- Radius: chips 10px, cards 16px, buttons 12px, pills 999px. Touch targets 44px minimum.
- **Card:** `--card` fill, 1px cyan border at .7, cyan outer glow. Wide card 860px with two columns at 760px+.
- **Primary button (`.go`):** Orbitron 20px, cyan outline, cyan fill on hover.
- **Secondary button:** magenta outline on magenta 15% fill (Log score).
- **Coffee button:** Stripe purple pill "Buy me a coffee ☕ $5", title screen and game-over only.
- **How-to-play:** animated 16:9 SVG tutorial on the title card (6 slides, 3.6s each, magenta progress dots, key chips light up in time). No instruction paragraphs.
- **Weapons HUD:** hull bar and bomb pips; touch has a cyan Guns button (hold) and an amber Bombs button (tap).
- **Leaderboard:** "Top pilots" magenta label, rows on alternating cyan 6% stripes, your row magenta 20% with a magenta ring.
- **Badge:** 30P30D dark badge, title screen footer only, pasted as-is.
- Focus: 3px magenta outline, 2px offset. Respect `prefers-reduced-motion`.

## Imagery
- Share image 1200x630: three-quarter front render of the Kestrel with the canyon behind (no blur), wordmark and tagline top-left over a dark left-to-right fade.

## Voice
Short, punchy, pilot-flavoured ("Take off", "Kestrel down", "Fly again", "Top pilots"). Plain English, no hype, no prices in launch or social copy.

## Training and stages
Three training missions come first, one section each: 1 Navigation (no enemies), 2 Air to air (guns only, aircraft), 3 Bombing run (bombs only, ground targets). Banner kicker "Training mission N of 3", clear banner "<name> passed". Then:
Each stage is one canyon run plus one combat zone (2.56 km). Tiers: stages 1-2 Easy (cyan), 3-4 Normal (ink), 5-6 Hard (amber), 7+ Expert (coral); difficulty peaks at stage 8. Stage start banner: tier kicker ("Difficulty up: Hard" on a tier change), big "Stage N", subline. Stage clear banner: amber "Stage N clear", +500×N bonus, up to +40 hull. HUD chip: "Stage N · Tier · X to go".

### Difficulty curve
One number drives everything: `CURVE` gives each stage a value from 0 (stage 1, easy) to 1 (last stage, expert), and `rampD` keeps it climbing within a stage. Later laps stay at 1. It sets flying speed, obstacle count, gate size, enemy numbers, wave gaps, fire rate, shot speed, how well enemies lead a moving target, drone and gunship toughness, ambush odds, power-up drops and the shield time after losing a ship. Tune the curve first, then the individual ranges. `CURVE` needs one entry per boss in `BORD`.

## Power-up pickups
Catching a power-up is a left/right job only. The icon rides at the jet's own height (never below the ground under it), slides toward the jet once it is within 50 m ahead and 16 m to the side, and is caught from 8 m away. A line and ground ring in the power-up's colour mark where it is. Anything dropped less than 60 m ahead is thrown to 95 m ahead, no more than 18 m to either side of the jet and clear of walls and buildings, because bombs land right under the jet. Constants: `PUR`, `PUPULL`, `PUNEAR`, `PUFAR`, `PUS`. The Magnet power-up still pulls from anywhere in the canyon.

**Slow-mo is placed, never dropped by a kill.** It lasts 5 seconds, about 70 to 140 m of flying, so it only helps if it starts just before something hard. Stages only (none in training), one at a time:
- **Canyon run and combat zone:** one each per stage at most, `SLA` ahead of the jet, just short of the hardest stretch nearby. `slowSpot` scores the stretch it would cover: obstacles (`SLO`), how far you must swerve between them, and guns bearing on you (`SLG`). Below `SLN` nothing is placed, so an easy run gets none. It sits in line with the way through the first obstacle.
- **Boss:** `SLB` short of the boss, only on a run-in with a weak point open on your side, then again every third pass and on the last pass. For Ironhorse, when a car's weak point is about to come to bombing distance.
- The Magnet lines it up with the jet but never brings it early.

## Bosses
Every stage = canyon run, combat zone, boss. Bosses rotate: Fortress (cannon base; called Bastion before 20 Dec), Hive (missile base, launches homing missiles you can shoot down), Starbreaker (interplanetary laser, pink telegraph line then a white beam down your lane). Weak points = stage number (max 6), alternating near/far side. Weak points take bombs only, and only from their exposed side (glowing ring pulses, boss bar turns amber "bomb now"); the far side needs a pass and an automatic turn (the camera swings 180°). Destroying every weak point blows the whole structure; if a bomb made the final hit, a letterboxed slow-motion "Replay" of that bomb follows it down onto the weak point, then the explosion. Touch: stick bottom right; Guns (hold) and Bombs (tap) buttons bottom left. Keyboard: Space/J guns, B/L/K/Enter bombs. Missiles removed (mal, 18 Dec).

**Pass limit:** a boss must be destroyed within 10 passes (`PASSES`). A pass is one flight over it; Ironhorse paces the jet, so there a pass is one sweep along the train. The tenth pass is announced as "Last pass"; when it ends with the boss alive, the boss escapes (behind smoke; Ironhorse races away), banner "Out of passes · No boss bonus / <name> escaped". The flight goes on to the airfield and the next stage with no boss bonus, no extra ship and no gold medal. Juggernaut, the final boss, must be destroyed: surviving its tenth pass is game over ("Out of passes"). Continuing any flight that ended in a boss fight restarts that fight: boss at full strength, 10 passes, 3 ships, score kept.

## Victory
Destroying Juggernaut, the last boss of a lap, plays a full-screen victory scene (`victory()`, state `win`) before the flight goes on. The bomb replay and the whole collapse play first (3.9 s), then: 2.5 s low beside the burning wreck as the Kestrel and two wingmen fly over it, "VICTORY" slams in over fireworks and a victory roll, score, bosses beaten and enemies destroyed count up, and "Return to base" appears. The game holds behind it, and nothing can skip it before the button shows, so a player still firing doesn't miss it. After it the flight lands as usual: debrief, upgrades, then lap 2. Bosses that escaped earlier in the lap show in "N of 8". No voice. Reduced motion: no flash, roll or camera swing, and fewer fireworks.

## Canyon width
Half-width follows difficulty: training 88 m (reads as open ground), stage 1 80, then 64, 52, 44, 38, 33, 29 and 26 from stage 8. The new width eases in over the first chunks of each stage's canyon run; boss arenas keep the stage width.

## Height cues
A pink ring and dark ground shadow sit directly under the jet on the terrain (or boss deck) with a dashed drop line up to the plane; the ring shrinks and fades as you climb. The see-through silhouette behind obstacles is now faint (12%) so the jet visibly passes behind towers.

## Game over progress bar
Under the score line: "Stage N of 8" left, percent right (Orbitron, cyan), a 14px pill meter on `--track` split into one part per stage, cyan fill, magenta jet marker where the flight ended, then one line with bosses beaten and the next boss. A stage is 70% flight, 30% boss weak points. Training shows its own 3-part bar; after all 8 bosses the bar restarts as "Lap 2".

## HUD icons, targets and pause (18 Dec)
- Pause and sound are round neon icon buttons (42px, cyan stroke, coral when muted), bottom right above the stick on phones.
- Stick sits in the far bottom-right corner; Guns and Bombs in the far bottom-left.
- Keep on-screen text minimal: stage banners are centred and wrap; boss bar shows the boss's name plus one ◆ per weak point left, a "Boss health" label over the bar, and "Pass N of 10"; only key tips show.
- Ground targets get an amber spinning, bobbing diamond with a down arrow; shielded weak points use pink.
- Pause screen offers Resume and Quit to main menu.
- Enemy aircraft (drones, gunships, boss missiles) steer around terrain, spires, pylons, bridges and through gates; anything that still hits terrain or an obstacle crashes and explodes.
- Fourth boss, Juggernaut (giant tank): crawls up and down the canyon and weaves side to side, tracks animate, main turret tracks the player and fires twin heavy shells, 4 deck cannons; weak points on its front and rear plates. Boss rotation is now Bastion, Hive, Starbreaker, Juggernaut.
- Lives replace the hull meter: 3 ships, one hit or collision loses a ship, respawn mid-canyon at a safe height with 2.5 s blinking shield. Extra ship every 10,000 points and per boss kill, max 5. Header shows cyan ship icons.
- High score table shows the level reached (Training N or Stage N) next to each score.
- Stage order (21 Dec): Fortress, Leviathan (sea), Mauler (city), Ironclaw, Ironhorse (rail), Hive, Starbreaker, Juggernaut.
- City stage: the canyon becomes a street lined with neon skyscrapers (instanced boxes, window and edge glow in the shader). Camera-side buildings stay low so they never hide the jet. Towers stand in the street (fly round them), sky bridges, energy gates. Combat zone is "Street fight".
- Trains: in stage combat zones half the destructible bridges are rail bridges with a 3 to 4 car train running across. Every car is a bomb target; dropping the bridge takes the train with it.
- Submarines (sea stages): lurk under water, surface ahead of you, fire, then dive and escape. Only bombable while surfaced.
- Sub carrier: on lap 1 the carrier after the sea stage is a friendly submarine carrier. The fast-forward drops out and the camera pulls back about 175 m before it, its bow breaks the water ahead of the jet, and the deck levels just before touchdown (`SUBON`, `SUBUP`, `updSub`). Timing follows distance, not a clock, so the deck is always up in time. Later laps alternate with the surface carrier.
- Mauler (city boss): crawls the street as a tank; at phase 2 it stands up on two legs as a robot, treads become arm cannons, it walks toward you with stomp shockwaves.
- Ironhorse (rail boss): armoured train of a locomotive and 6 cars on a three-track line; the main line switches tracks. It waits at the start, then races along pacing you, so you bomb the weak points on the car roofs from any direction.

## Special weapons (22 Dec)
- **Cluster bombs** (amber, 3 drops): a crate from destroyed supply targets (trucks, depots, trains, supply barges) from stage 2, one a stage at most, thrown up ahead of the jet so it can be caught. They share the Bombs button, which changes icon and shows the drops left; the reticle gains a wide ring the size of the spread. Bomblets cannot hurt boss weak points or break bridges, so the button drops a normal bomb whenever the reticle is over one.
- **Nuke** (`--sun` yellow trefoil, one at most, X key or its own touch button, shown only when armed): earned from stage 4 by a 30 combo (once a stage) or a gold medal on stage 3 or later. Losing a ship loses it. 1.9 s fuse, then a shock front clears enemies, shots and bridges for half points with no combo. Below the yellow band on the altitude meter you are caught in it and lose a ship. Bosses lose about a fifth of their weak points, never the last one.
- **Supply camps:** a depot ringed with armour, stage 2 onward and more common late, so tight groups exist to use cluster bombs on.
- Tuning constants sit together at the top of the "special weapons" block in `index.html`. Reduced motion softens the nuke flash.

## Gap chevrons (22 Dec)
Every energy gate has runway-light chevrons on its wall face: up to 4 separate chevrons each side of the gap and one or two above it, with nothing drawn between them. They stay fixed in place and alternate colour with cool white, and a flash runs from the outer one in to the gap about once a second, like approach lights. Amber (`--amber`) and white while the jet is off line, green (#00FFA3) and white once it is lined up. Each has a thin dark outline so it reads on every wall colour. No strip or lane behind them, and never the full length of the wall. Reduced motion keeps them steady.

**Gap bonus:** each wall gap flown through pays 100 points (`GAPB`) times the combo, with an amber "BONUS +N · Gap 3" pop that counts the gaps this mission. The airfield tally has a "Wall gaps" row: gaps made out of walls met, and the points they paid. The row is left out when the mission had no walls.

## Enemy missiles (22 Dec)
- **Who fires:** anti-aircraft batteries (`sam`: four coral tubes on a violet hexagonal base, bombs only, 300 points), drones with missiles under their wings, and gunships from stage 3 or so. Stages only, never in training. A battery's red lamp blinks and beeps for 0.7 s before it launches, and nothing launches from off screen.
- **Vapour trail:** soft white puffs, orange at the nozzle, that swell, drift and fade to blue-grey over about two seconds. Every guided missile in the game leaves one, boss and submarine missiles included.
- **Fair by design:** missiles turn slowly and stop steering just before they reach you, guns shoot them down, and a late swerve earns "Missile dodged" (+100). The warning pill reads "Missile!" while one is locked on.
- **Tuning:** `MSN` (most in the air: 1 on stage 1, 4 on stage 8), `MSG` (gap between launches), `MSV` (speed), `MST` (turn rate) and `MSB` (distance where the lock breaks) all follow the difficulty curve.
- **Reuse:** `samTick(e,dt,D,up)` runs the whole battery cycle for any enemy with `pos`, `cool` and `mesh.userData.lamp`; `fireMissile(e,D,x,y,z,vel)` launches one directly (check `canMsl(D)` first).

## Air burst flak (22 Dec)
- **Who fires:** every second flak gun in a stage, boss escorts included. It has one long amber-ringed barrel on a violet base; the twin-barrelled gun still fires its three-shot fan. Stages only, never in training.
- **Shell:** arcs up to a coral ring that shrinks until the shell explodes there, about 9 m in front of where you will be if you hold your course. Later stages fire up to three in a row, the extra ones scattered.
- **Burst:** small fireball, dark violet smoke and amber fragments flying out in all directions for 0.6 s. A fragment, or the heart of the burst, costs a ship. Guns hold fire if a ridge is in the way or you are too close.
- **Fair by design:** keep turning until the fragments fade. In bot runs a dodging pilot was hit by 0 to 14% of bursts depending on the stage, one that ignored the rings by 11 to 32%.
- **Sound (`sfx.flak`):** sharp crack, deep thump, rolling tail and a tinkle of shrapnel, louder the closer it bursts. `sfx.flakShot` is the thud of the gun.
- **Tuning:** `ABN` (shells per salvo), `ABG` (gap between salvos, all guns), `ABF` (fragments), `ABV` (fragment speed) and `ABL` (how long they fly).
- **Smoke:** `puff` with a negative size draws dark flak smoke instead of white vapour.

## Armored trains (22 Dec)
- **Where:** city stage combat zone, on every second chunk's bridge (three a stage), so there is room to line up between them. Each waits until the jet is 230 m away, sounds its horn and crosses as you arrive. Other stages keep the unarmed freight train.
- **Cars (`armorCar`):** magenta locomotive with a ram plough, amber-striped gun cars whose twin barrels track you, a coral missile battery car, and a plated wagon. Violet hull, gunmetal skirts. Five cars at first; a second battery and a third gun car join as difficulty climbs on later laps.
- **Attack:** gun cars fire tank-speed pairs from 130 m. The battery runs the shared `samTick` cycle, so it blinks before launch and counts towards the `MSN` missile cap. Nothing fires from inside the buildings.
- **Kill it:** bomb single cars (250 to 400 points each), or bomb a bridge weak point to drop the whole train. Only gun and missile cars carry target diamonds, at a smaller size, so the train stays readable.
- **Tuning:** `ATS` (car spacing), `ATV` (speed) and `ATGO` (start distance) in `index.html`; `armedAt` picks the bridges.

## Lasers (22 Dec)
- **Who fires:** prism towers (`prism`: a crystal eye between two prongs on a violet hexagonal base, bombs only, 350 points) and halos (`halo`: a hovering drone inside two spinning rings, guns only, 500 points, from stage 3). Stages only, combat zone only, never in training or boss fights. Every stage has at least one tower.
- **Cycle:** light streams into the eye and a faint dashed line in the beam's colour follows you; the line freezes and flickers; then a solid beam burns and swings slowly after you. The warning pill reads "Laser!" throughout.
- **Look:** a thin neon thread about 1.5 m wide, never a thick ray: a fine white core, saturated neon either side and pulses of light running down it, with a small star of rays at the eye and sparks where it lands. Towers fire laser green (#39FF14), halos hot pink (#FF2BD6); set in `LZCOL`. The beam dims what is behind it so the colour holds over the cyan grid. Laser green is yellower than the #00FFA3 used for "lined up". Reduced motion slows the flow and stops the flicker. In any glowing shader, clamp a value before `pow()`: one invalid pixel turns into a black block once the glow blurs it.
- **Fair by design:** leave the line, then keep moving. Terrain, buildings, spires and bridges block the beam, destroying the source cuts it at once, it goes out before you fly over the source, and a close escape earns "Laser dodged" (+100).
- **Shared with missiles:** beams count towards the `MSN` cap, so a laser takes a missile's place instead of adding to it, and new missiles wait while a tower is about to fire (`lzHold`).
- **Tuning:** `LZN` (beams at once: 1, then 2 from about stage 5), `LZG` (gap), `LZC` (charge), `LZF` (frozen time), `LZB` (burn) and `LZT` (swing speed) all follow the difficulty curve. `HALO1` is the first stage with halos.
- **Reuse:** `lzTick(e,dt,D)` runs the whole cycle for any enemy with `pos`, `cool` and `mesh.userData.eye`; the state lives in `e.las` (`e.lz` is a boss part's position).

## Enemy airbase (22 Dec)
- **Where:** one in every stage's combat zone, just before the boss, on its own level plain (an island in sea stages). The city stage has none: its street is too narrow and the armoured trains are its set piece. Never in training. A siren and the "Enemy airbase" banner announce it.
- **Look:** violet and magenta with coral runway edges, so it never reads as the friendly cyan and green base. The canyon widens to at least 52 m each side so the near wall hides nothing.
- **Targets:** hangars (`hangar`, 400 points), control tower (`ctower`, 500) and parked aircraft (`pjet`, 120 each). Parked aircraft never move; bombs or low strafing runs with guns destroy them. Hangars and the tower are solid, so hitting one costs a ship.
- **Defences:** flak guns, missile batteries from stage 2 (sharing the `MSN` missile cap) and patrol drones (`quad`: four rotors and no nose, guns only). Normal drone waves pause over the base.
- **Control tower:** launches more drones while it stands. Bomb it and every drone at the base falls, for points.
- **Bonus:** the tower plus every hangar pays +1,000. They are spaced so one weaving pass can reach them all. Missed hangars, towers and parked aircraft do not count against the Marksman medal.
- **Tuning:** `BSP` (parked aircraft), `BSF` (flak), `BSM` (batteries), `BSH` (hangars), `BSD` (drones at once), `BSL` and `BSG` (tower launches and their gap) all follow the difficulty curve; `BSB` is the bonus and `PJY` the strafing height.
- **Reuse:** `EB` lists the bases and `afAt` treats them as airfields. `addBase` adds a target; give an enemy an `upd(e,dt,dz,D)` function to run its own behaviour.

## Living city (22 Dec)
- **Buildings:** each window has its own switching time, two in three buildings fade to a new palette colour every 6 to 13 s, about half have a neon ring running up and down, and some are floodlit. All of it is in the `bldMat` shader.
- **Signs:** 16 made-up brands (`ADS`), each a neon icon, name and product line, in wide (4:1) and tall (1:4, stacked letters) versions. Never use a real brand. Five animations: letters lighting in turn, colour cycle, scrolling, swapping between two brands, and a tube on its way out.
- **Placement:** street walls, back walls on the camera side, roofs, and all four sides of the towers in the street. Signs sit flat on a surface, so they never hide the jet or change what you can hit.
- **Phones:** one shared texture and one extra draw call per 160 m of city. Queue a sign with `adSign`; `flushSigns` builds them all at the end of the chunk.
- No strobing: only a few faulty tubes flicker, and only partly. Reduced motion holds everything still and lit.

## Field guide (22 Dec)
- **What:** a full-screen animated guide to every enemy, boss and power-up, opened by "Enemies and power-ups" on the title screen (beside Launch) and on the pause screen. Five groups: Aircraft, Ground, Sea and rail, Bosses, Power-ups.
- **Show, don't tell:** each enemy appears, attacks the way it does in the game, then the Kestrel destroys it with the right weapon and the points pop up. Bosses lose their weak points one by one. Power-ups are caught and then used. Text is a name, a weapon chip, the points and one short line.
- **Address:** `/enemies-and-power-ups` opens the game straight on the guide, and each group has its own below it: `/aircraft`, `/ground`, `/sea-and-rail`, `/bosses`, `/power-ups`. The worker serves the game page there with its own title and share image (`og-guide*.jpg`, listed in `GUIDE_PAGES`). The address follows the group on screen. Opening the guide from a button moves to that address, and closing it or pressing Back returns to the game.
- **Colour:** the card takes the weapon's colour: cyan for guns, amber for bombs, magenta for bosses, the power-up's own colour for power-ups.
- **Playing:** it runs through everything by itself, about five seconds each, with progress on the current tile. Picking a tile, swiping or an arrow stops it on that one, which then loops. Reduced motion never moves on by itself.
- **Adding an enemy or power-up:** add one line to `TABS` in the `guide` block, with its model function, points and attack (`shot`, `fan`, `burst`, `msl`, `beam` or `seek`). Bosses come from `BORD` by themselves. When points or rules change in the game, change them here too.
- It draws with the shared `cine` renderer and the main scene stops drawing while it is open. Any scene `cine` was showing comes back on close.

## Games played and totals (24 Dec)
- **What:** shared totals over every flight by every pilot. "Games played" is an odometer top right on the hero: cyan digits in dark cells that roll into place on page load. "All pilots so far" is a row of five tiles under the leaderboard (enemies destroyed, bombs dropped, cannon shells fired, Kestrels lost, time played) that count up when they scroll into view.
- **Counting:** a game is one launch, training included; a continue is the same game. Cluster bombs and the nuke count as one bomb each. Shells are every round from the Kestrel and its wingmen. A Kestrel is lost each time a ship is; a hit the shield takes is not. Time is flying time: pause, menus and the field guide do not count, the airfield debrief does.
- **Reporting:** `stats` in `index.html` sends the flight's totals so far at each airfield debrief, on game over, on quitting and when the page is hidden. The worker adds only the difference and caps it by flight time.
- If the totals can't be loaded, both parts stay hidden. Reduced motion shows the final numbers at once.
