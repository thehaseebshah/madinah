# Builder brief v2 — Sirah in Light and Sound: big worlds, entrance films, a different game in every station

Repository: /home/user/madinah (plain HTML/JS, no build step, Three.js r128 global `THREE`). 24 walkable stations exist already.
The user's verdict on the current version, in their words:
- "The environments are not detailed enough and it's not as immersive... the environments [should have] more detail and be more expansive. There [should be] much more to do."
- "The entrance should be like a short film where ... the camera would pass through different scenes. And there should be a story to the entrance as well. It would be like a scene that comes up in a 3D video game."
- "The mechanics of each of the games is really really similar. You have to be drastically different in each mechanic. One needs to be a 2D platformer maybe. One needs to be a first person shooter... combine mechanics from popular games."

- And: "it should be a **photoreal simulation** in each of these."

You will **rebuild** your assigned stations around four things: (0) photoreal rendering with photo-scanned assets, (1) a large, dense, beautiful environment, (2) a cut-scene entrance film with a story, (3) a game in a genre no other station uses. You may rewrite a station file from scratch; reuse whatever of the old code is good.

## Hard rules (unchanged — read carefully)
- Edit ONLY your assigned station files, plus `audio/narration/drafts/<id>.json` and `audio/narration/drafts/<id>.claims.json`. Do NOT edit shared files (js/core/*, js/data/*, index.html, css/style.css, js/main.js, README.md, docs/*, other stations). Need a helper? Define it inside your file. Found a bug in a core file? Work around it locally and report it.
- Do NOT git commit or push. The lead merges and commits.
- **No person is depicted, ever** — not the Prophet ﷺ, not companions, not enemies, not anyone, not even as silhouettes or mannequins. People are implied through lights (lanterns, torches, glowing motes), banners, tents, footprints, doors opening, sound (wordless murmurs via `SND.sing`) and quoted words. The player is a witness, a helper, a light, a breeze, a hand — never the Prophet ﷺ or a named companion. Animals are fine (camels, horses, doves, goats) kept simple and dignified; no animal is harmed.
- Games about battles (Uhud, the Trench, the conquest) never show fighting, wounds or death. Opponents are never targets. The game verbs are building, defending by digging, restraint, guiding, observing, clearing idols (stone objects).
- Facts: every factual line (film subtitles, cards, discoveries, story text) must be supported by a claim in `js/data/sources.verified.json` for your station, OR by a new claim you verify yourself (WebSearch/WebFetch: sunnah.com mirrors, quran.com, Ibn Ishaq/Ibn Hisham, Ibn Sa'd, reputable histories). Put every NEW claim in `audio/narration/drafts/<id>.claims.json` as an array in exactly the format of sources.verified.json entries (`claim, grade, ref, url, note`; grades: quran, sahih, hasan, sirah, weak, history). Quotations name their source in parentheses. Weak reports are presented as "tradition says…". Never invent hadith, numbers, names or dialogue. When unsure, leave it out.
- Respectful tone: the subject is sacred. No score, no "win/lose", no health bars, no explosions, no jokes, no failure screens. Mistakes are answered gently by the world (you slide back to a checkpoint, a lamp dims, a stone slips back). Completion feels like a quiet, earned moment.
- No music instruments: all melody is sung (`SND.sing`, `SND.glow`, `SND.bell` = a sung note). Nature sounds from `SND.noise` etc.

## 0. Photoreal (hard requirement)
The project now ships a library of photo-scanned CC0 assets from Poly Haven in `assets/` and a module `js/core/photo.js` (read it fully). Use them for everything they can cover; procedural canvas textures are only a fallback (they stay active automatically when the page is opened from file://, where browsers block local images in WebGL).
- **Sky and light**: every outdoor scene uses a photographed HDRI sky with `PHOTO.sky(w, id, { sun: yourDirectionalLight, intensity, rotation, haze, horizon, ground, bounce })`. It sets the image-based lighting (`scene.environment`), shows the photographed sky as background and turns your sun light to where the sky's sun (or moon) actually is. Skies (all "puresky", i.e. sky only): `qwantani_dawn_puresky, qwantani_sunrise_puresky, qwantani_morning_puresky, qwantani_noon_puresky, qwantani_late_afternoon_puresky, qwantani_sunset_puresky, qwantani_dusk_2_puresky, qwantani_moonrise_puresky, qwantani_night_puresky` (a real starry sky), `kloofendal_43d_clear_puresky` (clear high sun), `syferfontein_6d_clear_puresky` (low golden sun). Use `rotation` to put the sun where your composition needs it. Interiors use a sky too (for reflections and window light).
- **Lighting balance with a photo sky**: no HemisphereLight (or ≤ 0.15), the sun DirectionalLight about 1.2–2.2 by day (0.15–0.4 for moonlight), `intensity` (environment) 0.5–1.0, WORLD.create `exposure` 0.75–1.0. Check every screenshot for blown-out sand and crushed black shadows.
- **Materials**: `PHOTO.mat(w, id, { rep: [u, v], color, normal, triplanar: scale, fallback: proceduralTexture })` gives a full PBR material (albedo + normal + roughness). Texture sets: ground `dense_sand, gravelly_sand, coast_sand_01, dry_ground_rocks, mud_cracked_dry_03, dirt`; rock `rock_face, rock_face_03, rock_boulder_dry, dark_rock (basalt of the harrah), dry_riverbed_rock, quarry_wall`; building `clay_plaster, brown_mud_dry, clay_block_wall (mud brick), patterned_clay_plaster, old_stone_wall (rubble stone), plastered_stone_wall, marble_01 (pale stone tiles)`; wood and cloth `palm_tree_bark, medieval_wood (rough logs — palm trunks, beams), old_planks_02, rough_linen (tint it), brown_leather`. Walls of houses, the Ka'bah's courses, mosque floors, roofs, doors: all photo materials.
- **Terrain**: `SCAPE.terrain(w, { ..., photo: { ground: 'dense_sand', rock: 'rock_face_03', normal: 1 }, rep, rockRep })` puts scanned ground and rock (with normal maps) on the terrain.
- **Scanned models**: `SCAPE.scatter(w, { kind: 'model', model: id, n, area, scale, collide, fallback: 'boulder' })` instances a scanned model by the hundred (light LOD versions are used automatically; scanned "sets" are split into their variants). `PHOTO.place(w, id, { pos: [x, y?, z], s, ry, collide })` places one detailed piece (y defaults to the ground). Models (real-world metres): rocks `namaqualand_boulder_02 (2.5 m), namaqualand_boulder_04 (2.5 m), namaqualand_boulder_05 (1.4 m), boulder_01, namaqualand_rocks_01 (set of 4 small), namaqualand_stones_01 (set of 5 pebbles), rock_07, sand_rocks_small_01 (flat rock patch 4.6 m), namaqualand_cliff_01 (8 m cliff piece)`; plants `shrub_01, shrub_03 (sets), wild_rooibos_bush (set), grass_medium_01 (set of grass tufts), dry_branches_medium_01, dead_tree_trunk`; props `stone_fire_pit, wicker_basket_01, ceramic_vase_01, jug_01, brass_pot_01, wooden_bowl_01, food_pomegranate_01, brass_diya_lantern (small oil lamp), vintage_oil_lamp (glass lantern — later eras only, e.g. 1908 railway)`. Combine: scanned boulders/rocks/plants near the player and along paths; procedural `SCAPE.scatter` kinds (grass, shrub, thorn, acacia, palm, house) for the far field and mass.
- **Not in the library** (build these yourself, but make them read as real): date palms (KIT.palm / SCAPE palm with `PHOTO.mat(w,'palm_tree_bark')` trunks), acacias, tents (rough_linen tinted, brown_leather), mud-brick houses with real form — parapets, protruding roof beams (medieval_wood), doors (old_planks_02), small windows, steps, uneven tops; the Ka'bah; mosques; camels/horses (simple, dignified, distant or partial). Never leave a plain untextured box in view.
- Performance with photo assets is fine on real GPUs; keep < ~800k triangles in view and < ~130 draw calls. Software rendering in your tests is slow (0.5–2 s per frame): give screenshots `timeout: 180000` and wait several seconds after state changes for assets to load (they load asynchronously; `PHOTO.mat(...).ready`, `scatterResult.ready` are promises).

## Your deliverables per station

### 1. A big, detailed world (the user's main complaint)
- Scale: the visible world reaches the horizon (1–2 km with `SCAPE.horizon`), and the playable area is large — at least ~250 × 250 m, or a long route of 400 m+ — with **three or more distinct zones** (e.g. the valley floor, the old quarter, the mountain path, the summit) that the film and the game both travel through.
- Density: use the new `js/core/scape.js` (read it fully). Terrain via `SCAPE.terrain` (ridged, rock on slopes, real texture detail), `SCAPE.scatter` with thousands of instances (pebbles 1000–3000, grass 800–2000, rocks 300–800, boulders 100–300, shrubs/thorn 100–300, acacias, palm groves with dozens–hundreds of palms, houses by the dozen), `SCAPE.horizon` rings, clouds in `w.sky({ clouds, haze })`, life (`SCAPE.birds`, `SCAPE.smoke` from hearths, `SCAPE.motes` for dust/fireflies/embers), and set dressing that tells the story (tents, ropes, water skins, camel saddles, banners, cooking fires, wells, walls, doors, lamps).
- A finish: `w.post({...})` — bloom, sun/moon rays, grade, vignette, grain — tuned to the station's colour script (docs/DESIGN.md rule 3). Night scenes: moon rays, cool lift, warm lamps that bloom. Day: warm gain, rays from the sun.
- Light: a key light with `w.followShadow`, hemisphere fill, a few point lights for lamps (≤ 6). Exposure tuned so sand is not blown white (check your screenshots!). Colours in `SCAPE.terrain` are sRGB hex.
- Sound: a layered soundscape (wind by zone, distant murmurs, animals, water, fire), positional via `w.spatial`, plus sung swells at key moments.
- Performance: < ~130 draw calls (`w.renderer.info.render.calls` with post disabled: `window.NOPOST=1`), scatter counts scale automatically with `w.quality` (0.55 on phones), no more than one shadow-casting light, textures ≤ 1024².

### 2. The entrance film — a short cut-scene with a story (30–50 s)
Use `w.film(shots, opts)` (in js/core/world.js) by giving the stage a `film(env, w)` method returning shots; the wrapper calls it automatically, with the station title/Arabic/era for the title card. 4–8 shots:
```js
film(env, w) { return [
  { dur: 6, fade: 'dip', title: true, path: [[[x,y,z],[lx,ly,lz]], [[...],[...]]], ease: 'glide', fov: [50, 42] },          // establishing, title card
  { dur: 6, fade: 'dip', line: 'Makkah, some five years before the revelation.', ar: '…', path: [...], start: w => {...} },
  { dur: 5, fade: 'cut', lines: [[0.4, 'First line', 'Arabic'], [3, 'Second line', '']], path: [...], during: (w, k, dt) => {...}, shake: 0.05 },
  …
  { dur: 6, fade: 'dip', line: '…', path: [[[...],[...]]] },   // the last shot ends at the player's eyes automatically
]; },
filmOpts: { end(w, skipped) { /* put the world in the state play begins in */ } },
```
- Each shot is a camera path (Catmull-Rom through `[position, lookAt]` keys) in a DIFFERENT part of the world — the film passes through scenes: e.g. the sleeping city → the lane where a lamp is lit → the mountain path → the summit where play starts. Use cuts and dips to black (`fade: 'dip'`), white dips for revelation (`'white'`), slow push-ins, crane moves, low tracking shots, a lens change via `fov`.
- **Tell a story**: setting → what is at stake → a turn → arriving at the moment the player takes over. Subtitles (`line`/`lines` with `ar`) are short (≤ 14 words each), factual and sourced. Make things happen on screen with `start`/`during` (lamps light up, a door opens, banners rise, camels kneel, the sun breaks over the ridge, lights gather) and sound (sung swells, footsteps, wind).
- Skippable after 1 s by any key/click; `filmOpts.end(w, skipped)` must leave the world correct either way.
- The engine waits for the film to end before narration and hints start.

### 3. A game in its own genre (drastically different from every other station)
Your assignments below name a genre and the popular games to borrow from. Make it a real game with that genre's feel — its controls, camera, rhythm and progression — not a re-skin of "walk to a glowing thing and press E". Requirements:
- 3–6 minutes, in 2–4 escalating phases or levels (`w.activity(title, total, step)` + `w.progress(n, step)`; call `w.finish(msg)` once at the end). The tracker title can show the phase ("Part 2 of 3 · …").
- Teach by doing: the first phase is easy and teaches the verb; later phases combine it with a twist.
- Juice: every input answers instantly with motion + sound + a lasting change (DESIGN.md rule 6).
- Gentle failure: checkpoints, retries, a slipping-back — never a fail screen.
- Works with keyboard+mouse AND touch. For genres that need extra buttons on touch (jump, fire, rotate, lane-left/right) add your own buttons inside `w.ui.layer` (absolutely positioned, class names prefixed with your station id; style them inline). Desktop hint text in `hint`, touch hint in `hintTouch`.
- Plus **5–8 discoveries** across the world with `w.discover({ pos, title, text, ar, label })` — optional places with a short sourced fact; they are what makes the larger world worth exploring. Plus `w.goal(pos)` to point at the current objective when it is far away (set `w.goal(null)` when not needed).
- New core tools for genres: `o.jump: true` in WORLD.create (Space to jump, gravity, `w.addPlatform(x0,z0,x1,z1,top)` for ledges/roofs, `w.floorAt`), `w.mode = (dt, w) => {...}` to take over camera and movement completely (side-scroller, rail flight, top-down, isometric, train cab — read `w.keys`, `w.joy`, `w.yaw/pitch` and set `w.camera` yourself; set `w.mode = null` to give first-person back), `w.onPointer = (e, p, phase) => true|false` for aiming/clicking/drawing/dragging (`phase` is 'down' or 'up'; return true to stop the default pointer-lock/look). Pointer movement still updates `w.yaw/pitch` (locked or dragging). 2D canvas overlays are allowed for 2D genres (`env.canvas2d({alpha:true})`), but prefer playing inside the 3D world with a constrained camera (2.5D) so the art stays one piece.

## Genre assignments (one station = one genre; never reuse another station's)
| Station (file) | Genre and models | Shape of the game |
|---|---|---|
| kabah (01-kabah.js) | **falling-block stacking (Tetris) + balance (Super Monkey Ball tilt)** | top-down/isometric crane view: stones and timber beams fall into each course of the wall; rotate and place to complete courses (Ibn Ishaq: courses of stone and timber); then the Black Stone on a cloak: tilt to keep it level while the four corners rise together |
| safa (03-safa.js) | **2.5D side-scrolling platformer (Limbo / Inside / Journey)** | you are a small flame of dawn; run and jump through the rooftops, arches and alleys of Makkah toward the rock of as-Safa, side-view camera, parallax depth; at the top raise the call, then the clans' lights gather |
| quba (06-quba.js) | **Sokoban push-block puzzles (Sokoban / Baba Is You layout)** | push the foundation stones onto their places in 3 grid levels of rising difficulty; undo/reset; the mosque rises as each level clears |
| lanes (15-lanes.js) | **maze chase/collect (Pac-Man) + oil management** | the lanes of old Madinah as a maze; light every lamp before your lamp oil runs out; refill at doorways; wandering stray cats block lanes (they just sit and purr, you go around); a minimap |
| hira (02-hira.js) | **first-person parkour platformer (Mirror's Edge / Celeste checkpoints)** | jump ledge to ledge up Jabal an-Nur by night, with lantern checkpoints, gathering provisions; then the revelation in light |
| isra (03c-isra.js) | **rail flyer (Star Fox / Rez / Sky)** | on-rails flight through seven heavens; steer to pass through rings and gather light; each heaven a different palette and pattern; abstract, no figures |
| aqiq (14-aqiq.js) | **"be the wind" (Flower by thatgamecompany)** | you are a breeze carrying petals down Wadi al-'Aqiq; brush over closed flowers to bloom them, the trail of petals grows, water and lights follow; keep a short stone-skipping prelude if you like |
| railway (16-railway.js) | **train-driving sim (Train Sim World) + gauge management** | drive the steam train on the last stretch into Madinah: regulator, brake, steam pressure (feed the firebox), obey signals, stop at the platform mark; arrival ceremony |
| boycott (03b-boycott.js) | **stealth (Metal Gear Solid / Mark of the Ninja)** | deepen it: vision cones, shadows that hide you, throwing a pebble to distract a patrol torch, multiple routes, a larger ravine, carrying food to several shelters; the termite-eaten document moment |
| thawr (04-thawr.js) | **survival-horror hide (Alien: Isolation) + breath control** | inside the cave: when footsteps near, hold your breath (meter) and keep the view still; peek, watch the mouth, the spider web and dove nest (weak report, label as tradition); three passes of the search |
| aqabah (03d-aqabah.js) | **follower commands (Pikmin / Lemmings)** | gather the waiting lanterns of Yathrib's people into a following group, command them to wait/follow/hide, route them through the ravine away from the camp lights, reach the meeting place by the rock |
| uhud (10-uhud.js) | **viewpoint/photo alignment (Viewfinder / Superliminal / Pokémon Snap)** | walk the field of Uhud today; find the exact spots where old hand-drawn sketches line up with the landscape (archers' hill, the mountain, the martyrs' resting place); aligning them reveals the past as lights; the "mountain that loves us" moment |
| hijrah (05-hijrah.js) | **endless runner (Temple Run / Alto's Adventure)** | riding through the night desert behind the guide's lamp: switch lanes, jump gullies, duck under acacias, follow the stars; Suraqah's pursuit event (dust and hoofbeats behind; his horse's legs sink — Sahih al-Bukhari 3906); dawn at the end |
| conquest (05b-conquest.js) | **first-person shooter aiming (shooting gallery / Duck Hunt / Doom feel)** | crosshair, the staff in view, click to strike; idols (stone objects only) around the Ka'bah and on high ledges, some moving into view; recoil, impact dust, topple; "Truth has come and falsehood has vanished" (Qur'an 17:81, Sahih al-Bukhari 4287); never any figure of a person |
| badr (07-badr.js) | **rhythm highway (Guitar Hero / Beat Saber)** | the welcome as a 3D note highway along the rooftops/lane toward the rising moon; notes are lamps; hit them in time to the sung welcome (weak report — present as a loved tradition) |
| trench (11-trench.js) | **maze tower defence (Kingdom Rush / Plants vs Zombies)** | on a grid of the northern plain, dig trench segments and place lamp-watch posts before each wave of approaching riders' torches; torches halt at the trench and turn back (no fighting); then the rock that would not break — a timing strike |
| arafat (05c-arafat.js) | **call-and-response memory (Simon / Patapon)** | relay the sermon's lines across the vast plain: listen to a sung phrase pattern, repeat it to pass it to the next relay point; patterns lengthen; the plain of tent lights answers |
| palm-mosque (08-palm-mosque.js) | **construction builder (Townscaper / Minecraft creative)** | build the mosque from a plan: place palm-trunk columns on the grid, walls of mud brick, the frond roof, the Suffah, the minbar; snapping, free placement, a moment of standing inside what you built |
| qiblatayn (09-qiblatayn.js) | **perspective-rotation puzzle (Fez / Monument Valley)** | an isometric hall where rotating the world connects impossible paths; three puzzles; the last is the 180° turn of the qibla from Jerusalem to the Ka'bah |
| well (12-well.js) | **flow puzzle (Pipe Mania / water routing)** | rotate and lay channel pieces to route the well's water to gardens, troughs and the town before the bucket runs dry; levels grow; finally the well is given freely to all |
| palms (13-palms.js) | **farming sim (Stardew Valley / Harvest Moon)** | a compressed season in the grove: pollinate palms (Sahih Muslim 2363, the pollination hadith), open irrigation channels, protect bunches, harvest at the right ripeness; seven Ajwa dates (Sahih al-Bukhari 5445) |
| domes (17-domes.js) | **light/mirror reflection puzzle (The Witness / Portal lasers)** | roll the domes open and turn brass mirrors to carry sunbeams through the hall to targets; multi-bounce puzzles; complete the star |
| rawdah (18-rawdah.js) | **brush-stroke drawing (Okami celestial brush)** | keep the arabesque-tracing idea but make it Okami: pause the world to a canvas, draw strokes that act (a circle blooms flowers, a line lights a lamp row, a loop opens a door); six named columns |
| city (19-city.js) | **time-management sim (Overcooked / Diner Dash)** | an accelerated day in the courtyard: open/close umbrellas as the sun moves to keep the pilgrims' lights in shade, refill water coolers, open the doors at prayer times, light the lamps at dusk |

## Assignments by builder
- **b1**: kabah, safa, quba, lanes
- **b2**: hira, isra, aqiq, railway
- **b3**: boycott, thawr, aqabah, uhud
- **b4**: hijrah, conquest, badr, trench
- **b5**: arafat, palm-mosque, qiblatayn, well
- **b6**: palms, domes, rawdah, city
Work one station at a time to completion (build → test → screenshot → fix), then the next.

## Read first
- `js/core/world.js` (the whole file: film, discoveries, goal, mode, onPointer, platforms/jump, post hook, ticks), `js/core/scape.js` (whole file), `js/core/kit3d.js`, `js/core/audio.js`.
- `docs/DESIGN.md` (art direction; still valid except that the mechanics table is superseded by the table above).
- Your stations' current files and their claims in `js/data/sources.verified.json`.
- `js/core/photo.js` and the asset list in `tools/assets/fetch-polyhaven.py`.
- A minimal example using every new tool (photo sky, photo terrain, scanned models, houses with photo plaster, film, discoveries, goal): `/tmp/claude-0/-home-user-madinah/3b486141-45f3-512f-a3b8-728c15d5ac03/scratchpad/scape/test-stage.js` and its Playwright runner `run.js` in the same folder (shows how to step through the film deterministically).

## Narration
Rewrite `audio/narration/drafts/<id>.json` → `{ "en": "...", "ar": "..." }`: 50–80 words, calm documentary voice, present tense, sets the scene and invites the game (name the verb). Arabic is fluent MSA, with صلى الله عليه وسلم after the Prophet's name where natural. Facts only from verified claims.

## Test before you report
1. Server on YOUR port (b1 8801 … b6 8806): `cd /home/user/madinah && (python3 -m http.server <PORT> >/dev/null 2>&1 &)`.
2. Playwright (`require('playwright')`), chromium args `['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']`, viewport 960×600. Open `http://localhost:<PORT>/index.html#<id>` and click `#begin`, or open index.html, click `#begin`, then `ENGINE.busy=false; ENGINE.go(ENGINE.indexOf('<id>'), true)`. Set `window.FIXEDRES = 1` before entering so adaptive resolution does not blur screenshots. Software rendering runs at a few fps: step the film and the game with `page.evaluate` (see run.js) and screenshot: 3+ film shots, the start of play, each phase of the game, a discovery, and after `w.finish`.
3. Look at every screenshot (Read tool on the PNG) and fix what looks wrong: blown-out or murky exposure, empty-looking areas, floating or sunken objects, camera inside geometry, unreadable text, UI overlapping. Compare against the test scene for density.
4. `node -e "new Function(require('fs').readFileSync('<file>','utf8'))"` passes, zero console errors (ignore "GPU stall due to ReadPixels" warnings).
5. Also test with `?q=low` (quality 0.55) that it still looks full, report draw calls with `window.NOPOST=1`, and check the procedural fallback once with `?photo=0` (it must still look decent and have zero errors).
Write screenshots under /tmp/claude-0/-home-user-madinah/3b486141-45f3-512f-a3b8-728c15d5ac03/scratchpad/agents/<your-name>/.

## Report back (final message, per station)
The film shot by shot (one line each), the game (genre, controls desktop/touch, phases, how it completes, ~minutes), the zones of the world, discoveries (fact + source), new claims added (file path), narration draft path, draw calls, known limitations, paths of 4 representative screenshots (one film shot, play, a later phase, completion). Also list any core bugs you hit.
