# Cozy Island: gameplay, performance and polish audit

December 2026, on commit `9d94de3` (five theme packs and the live co-op relay).

## How this was measured

- **Browser:** headless Chromium with a software GPU (SwiftShader).
  - Frame times from that setup don't predict a real phone, so they aren't used as evidence.
  - Counts don't depend on the device: draw calls, triangles, meshes, shader programs, heap size, layout boxes.
- **Screen sizes:**
  - Desktop at 1280×800.
  - Pixel 5 emulation in portrait (393×727 CSS px) and landscape (802×293).
- **Economy:** a bot plays honestly.
  - It only uses what its rank has opened.
  - It builds clusters around one centre per theme and picks the best-scoring of 24 candidate spots each turn.
  - It keeps going until the island is full: 400 failed turns in a row.
  - Three runs used the current rules. Two runs each tried one variant.
  - Villager requests and secrets run on real-time timers, so the bot never earns them. They add up to about 1,500 one-off points at most.
- **Not available:** no playtest notes, telemetry, crash logs or reviews exist yet. Section 1 ranks measured problems instead, and labels each one a confirmed bug or a design opinion.
- **Combat:** the game has none, so prompt 3 (combat and encounters) doesn't apply.

---

## 1. Evidence-backed backlog: top 5 fixes

Ranked by how many players hit the problem, then how much it hurts.

| # | Fix | Kind | Who hits it | Evidence |
|---|---|---|---|---|
| 1 | Phone layout: controls cover the island and each other | **Confirmed bug** | Every phone player | Landscape (293 px tall): the tab bar and toolbar cover about 60% of the screen, and the Undo/Redo buttons sit under the tab bar. Portrait: the Undo/Redo circle is hidden under the tab bar, the ▾ button overlaps the hint, and the logo sits on top of the first toolbar chip. |
| 2 | Draw calls grow with every piece | **Confirmed performance bug** | Anyone with a big island, worst on phones | 200 pieces cost 4,711 draw calls per frame on desktop and 3,624 on a phone, against 26 and 16 with an empty island. That is about 23 calls per piece (6.5 meshes per piece, drawn more than once). The island holds 1,200 to 1,400 pieces. |
| 3 | Late ranks stall, and Starfall may never come | **Confirmed design defect** | Long-term players | Only 1 of 3 runs reached Starfall, after 1,364 placements. The other two filled the island at 1,235 and 1,329 pieces with 15,477 and 15,816 points, short of 17,000. Late placements earn 6.4 points each, against 32 in the first hundred. |
| 4 | Phone touch targets too small | **Confirmed accessibility bug** | Every phone player | Menu, Photo and Pause are 28 px tall, and the bar-hide button is 38×38. The minimum is 44. |
| 5 | Refused placements are silent | **Confirmed bug (small)** | Every player, often | A `refuse` sound is defined in `SOUNDS` but never played. A refused placement only shows a toast. |

Design opinions, not bugs:

- **Hidden next goal on phones:** the rank bar shows no target there ("450 to Clearing" is hidden by CSS).
- **Portrait start view:** the island opens cropped on the right.
- **Repeated jingle:** a new rank and a new island title play the same `discover` sound.

---

## 2. Core loop and feel

**The loop:**
1. Pick a piece.
2. Place it: it pops in with a bounce and a leaf puff, and the knock rises in pitch during a quick run.
3. A score pop shows its points.
4. Three alike merge, six of a theme name a cluster, and ranks open new packs.

There is no losing, by design. The "win" states are new ranks and an island title.

| Check | Finding |
|---|---|
| **Input delay** | None added. A placement commits on pointer-up when the pointer moved less than 6 px, and the pop starts in the same frame. Dragging shows a preview and commits where the preview ends. |
| **Getting into play** | Two clicks from the menu: Play, then a season. |
| **Dead air** | <ul><li>The first villager request comes after 90 s, then one every 4–5 minutes (`REQUEST_GAP_MIN` 240 s, `REQUEST_GAP_VAR` 60 s).</li><li>Late in the game, ranks are 240–400 placements apart with nothing new opening.</li></ul> |
| **Unclear states** | On phones, the rank pill hides both the next target and "things built", so the bar fills toward nothing stated. |

Smallest changes, with no change to how the game is built:

1. **Next goal on phones:** add a short "Clearing in 450" to the rank pill on touch screens. This is CSS plus one string.
2. **Requests:** after the first one, set the gap to 150 s plus up to 60 s.
3. **Late-game gaps:** retune the ranks (section 4).

---

## 4. Difficulty and progression tuning

**How a placement scores:**
- **Size:** 5, 10 or 20, or 40 for a merged form.
- **× Harmony:** ×1, 1.25, 1.5 or 2, by how many same-theme pieces stand within 6 units.
- **× Variety:** `max(0.4, 1 − 0.1 × copies already on the island)`.
- **Plus clusters:** +50 or +100, once per place.
- **Plus merges:** +50, or +100 the first time.

Ranks read your best-ever points.

**What the current rules do.** Bot runs 1 and 2, points per placement:

| Placements | 1–100 | 100–500 | 500–1,000 | 1,000+ |
|---|---|---|---|---|
| Points per placement | 32 | 17 | 9 | 6.4 |

The variety penalty counts the whole island, and its floor is 40%. So once every kind has been placed a few times, most placements pay 2–8 points.

### Tweak 1: a gentler variety penalty (late-game stall)

```js
// before
const variety = Math.max(0.4, 1 - 0.1 * repeats);
// after
const variety = Math.max(0.6, 1 - 0.05 * repeats);
```

| | Before | After (simulated) |
|---|---|---|
| 5th copy of a medium piece (10 base, alone) | 10 × 0.6 = **6** | 10 × 0.8 = **8** |
| 9th copy and beyond | 10 × 0.4 = **4** | 10 × 0.6 = **6** |
| Points per placement, placements 900–1,100 | 6.4 | 8.5 (+33%) |
| Points when the island is full | 15,477 / 15,816 | 20,033 |
| Starfall reached | 1 of 3 runs, at placement 1,364 | yes, at placement 1,023 |

Placing a new kind still pays more than placing the tenth copy of one, so variety still matters.

A second variant counted copies only within 8 units (`countNear(x, z, 8, …)`). It reached Starfall at placement 1,040 with 18,353 points, nearly the same result with a bigger code change. Tweak 1 is the simpler one.

### Tweak 2: retune the last two ranks (late-game stall)

| Rank | Before | After |
|---|---|---|
| Sugarloaf | 14,500 | **13,900** |
| Starfall | 17,000 | **15,300** |

How far apart the last four ranks are, in placements, with Tweak 1 (interpolated from the simulated curve):

| | Snowfall → Renown | Renown → Sugarloaf | Sugarloaf → Starfall |
|---|---|---|---|
| Tweak 1 alone | 164 | 169 | **323** |
| Tweaks 1 and 2 | 164 | ~117 | ~149 |

Starfall then arrives at about placement 800, on an island that holds about 1,300 pieces. That leaves room to build after the last unlock.

### Tweak 3: spread out the three middle packs (early bunching)

Early ranks don't snowball much: Clearing comes at placement 10 to 14 and Hamlet at 24 to 48. The problem is bunching. Harbour, Harvest and Blossom open at placements 68, 92 and 111, which drops 31 new pieces into the toolbar within about 45 placements. Then nothing new arrives until Village.

| Rank | Before | After |
|---|---|---|
| Harvest | 3,400 | **3,700** |
| Blossom | 4,000 | **4,600** |
| Village | 5,200 | **5,600** |

Gaps between those ranks, in placements, with Tweak 1:

| | Harbour → Harvest | Harvest → Blossom | Blossom → Village |
|---|---|---|---|
| Before | 24 | 19 | 45 |
| After | ~34 | ~32 | ~35 |

**All three together**, estimated placements to reach each rank:

| Rank | Clearing | Hamlet | Harbour | Harvest | Blossom | Village | Tidepool | Wildwood | Snowfall | Renown | Sugarloaf | Starfall |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Placements | 10 | 24 | 68 | ~102 | ~134 | ~169 | 205 | 275 | 367 | 531 | ~648 | ~797 |

Re-run the simulation after changing the code to confirm these. The scoring test expects the old variety numbers ("2nd bonsai variety got 9") and needs updating with Tweak 1.

---

## 5. Frame budget on the weakest device

| Measure | Empty island | 100 pieces | 200 pieces | 300 pieces | 600 pieces |
|---|---|---|---|---|---|
| Draw calls per frame (desktop) | 26 | – | 4,711 | – | – |
| Draw calls per frame (phone) | 16 | – | 3,624 | – | – |
| Triangles per frame (desktop) | 44 k | – | 285 k | – | – |
| Meshes in the scene | 64 | 1,846 | – | 3,930 | 6,392 |
| JS heap | 21 MB | 35 MB | – | 46 MB | 52 MB |
| Shader programs | 11 | 14 | 14 | 14 | 46 in one run |

**Start-up (software GPU):**

| Step | Time |
|---|---|
| Page load | 0.5–1.2 s |
| Menu ready | 0.8–1.5 s |
| Menu → playing, phone emulation | 4.5 s |
| Menu → playing, desktop | 9–12 s |

Menu → playing is limited by rendering, so a real GPU should be faster. That needs checking on a real device.

**Other costs:**
- `preserveDrawingBuffer: true` is always on, for photo mode. That costs memory bandwidth on phone GPUs.
- Touch screens already get a smaller shadow map (1024 instead of 2048), a lower pixel ratio (1.5) and fewer lights (10 instead of 20).

The 46 shader programs in one 600-piece run point at compile hitches. Its worst frames jumped from about 0.4 s to 1.2 s.

**Recommendations, leaving desktop output the same:**

**Done (instancing):** placed pieces are now drawn through one `InstancedMesh` for each geometry and material pair. On a 600-piece island holding all 94 kinds, draw calls per frame fell from 7,410 to 1,538. Placed pieces' share fell from 6,746 to 941, and that share no longer grows with the number of pieces. Most of what's left is villagers (580) and the shadow pass.

1. **Batch placed pieces.** Merge each settled piece's meshes into per-material chunks, rebuilt when a chunk changes, or use one `InstancedMesh` per kind. The goal is under 300 draw calls at 200 pieces, which matters far more than anything else here.
2. **Drop `preserveDrawingBuffer`.** Take the photo in the same tick as a render, then read the canvas.
3. **Warm shaders at boot.** Compile every material once at boot (`renderer.compile`) so a new kind doesn't stall the first time it's placed.
4. **Fewer shadows on phones.** On touch screens only, small props (radius under 0.45) stop casting shadows.

Holding 60 FPS on a three-year-old mid-range Android phone can't be confirmed without that phone. The draw-call count alone says it won't hold today past about 50 pieces.

---

## 6. Mobile and input pass

**What already works:**
- Safe-area insets on the HUD, toolbar and dialogs.
- `touch-action: none` on the canvas.
- Pinch to zoom, one finger to pan, and dragging to preview.
- Coarse-pointer styles.
- No sideways page scroll at 393 px.

**Pause and resume:**
- The frame loop stops when the tab is hidden.
- The frame step is capped at 0.1 s, so coming back doesn't jump the clock.
- The game saves after every action.
- The audio context isn't suspended when the tab is hidden. That's minor, and the ambient notes stop with the frame loop anyway.

**Fix on phones only:**
- **Landscape:** under about 420 px tall, use a compact layout: one row of tabs, a shorter toolbar, and Undo/Redo moved to the top right. Or ask the player to rotate below 360 px.
- **Portrait:** keep Undo/Redo clear of the tab bar, move the logo out of the toolbar, and fit the island's width in the opening camera.
- **Touch targets:** `@media (pointer: coarse){ #hud-menu, #hud-photo, #hud-pause { min-height: 44px; padding-inline: 12px } .barhide { width: 44px; height: 44px } }`
- **Background audio:** suspend the audio context when the tab is hidden and resume it when it returns.

**Desktop checks to re-run after these changes:**
- The scoring, toolbar, merge and co-op tests.
- A screenshot at 1280×800 on the fixed showcase island (seed 424242), day and night, compared side by side.

Those test scripts lived in a temporary folder that has since been lost, so they need to be added to the repo first (see the note at the end).

---

## 7. Minimal bug-fix diffs

**Silent refusal** (item 5 above), in the canvas `pointerup` handler:

```js
-    else if (hover && hover.reason) toast(hover.reason);
+    else if (hover && hover.reason) { toast(hover.reason); sound('refuse'); }
```

Any other place that shows a refusal toast should get the same line.

**Touch targets** (item 4): the CSS rule in section 6. It changes nothing on desktop.

---

## 8–10. Visuals: materials, lighting and determinism

**Already in the game:**
- Flat-shaded low-poly models, a deliberate toy look.
- Ambient occlusion baked into the terrain's vertex colours: dips and object contact get darker, at no per-frame cost.
- ACES filmic tone mapping, sky rim light, glow on lit windows at night, distance fog and tilt-shift.
- A fixed random seed for scattered grass and flowers: `rand32` seeded by the island seed.

**Recommendations that suit the style:**
- **Material breakup:** skip procedural normal maps and noise textures. They fight the flat-shaded look and add texture cost on phones. Better:
  - shift each face's colour by 2–4% for variety
  - darken pieces slightly toward their base, where they meet the ground
- **Readability:**
  - On narrow screens the tilt-shift blur covers most of the view (portrait screenshot). Halve its strength when the screen is taller than it is wide.
  - Volumetric fog isn't worth it in WebGL. A low band of height fog at dawn would give the same mood.
- **Determinism:** the showcase script with seed 424242 and fixed camera shots gives exact before/after pairs. Like the tests, it needs to go into the repo.

**Done (rendering v3):** you asked for the full list, so it went in, tuned so the flat toy look survives. Before and after, from `tools/tests/shots.js`: `docs/render-v3-before-after.jpg`.

| Feature | How | Phones |
|---|---|---|
| Procedural noise | World-space value noise breaks up the colour of every model face by about ±6% | Off |
| Roughness map | The same noise varies roughness by ±22%, so highlights break up | Off |
| Normal mapping | A procedural bump built from screen-space slopes of two noise octaves: a couple of centimetres on the ground, millimetres on models, fading out with distance | Off (needs WebGL 2) |
| Ambient occlusion | Models darken toward their base (to 60% at the ground), computed in model space so every instanced copy gets it; added on top of the terrain's baked AO | On |
| Soft directional shadows | A 12-tap Poisson disc, rotated per pixel, replaces three's fixed 3×3 filter; `sun.shadow.radius` = 4 texels | Built-in filter |
| Subsurface scattering | Wrap lighting plus sun-behind transmission on leaves, petals, paper, sails, ice, crystal, wax, candy and coral, set per material in `LOOK_THROUGH` | On |
| Caustics | Two drifting noise layers crossed into bright lines, lit by the sun, on anything up to about 3 m under the sea surface | On |
| Volumetric fog | Height mist that hugs the water and takes the sun's colour toward the sun; thickest at dawn and dusk and in bad weather (`cozyMist`) | On |
| Planar reflections | A half-resolution mirrored render of the island (no sky, no shadow pass) sampled by the sea through the waves, weighted by Fresnel. About 780 extra draw calls on a 200-piece island. Settings → Reflections turns it off | Off |
| Fresnel rim light | Already present (`cozyRim`); unchanged | On |

## 11. Juice pass (presentation only)

**Already in the game:** pop and bounce on placement, leaf puffs, rising pitch through a run, score pops, a merge puff, villagers cheering at a finished request.

**Gaps:**
- **Missing sounds:**
  - a refused placement
  - every ground tool: raise, lower, level, path, field, clear
  - switching tabs
- **Repeated sound:** a new rank reuses the island-title jingle.
- **No screen shake or hitstop.** That's right for a cozy game. At most, add a 2 px settle for merges and big buildings, turned off under `prefers-reduced-motion`.

**Blind before/after check:** record three moments on the fixed seed: placing a cottage, a merge, and a new rank. Use the same camera, show the clips in random order, and have someone pick the better one.

---

## Note: tests aren't in the repo

The test scripts used so far lived in a temporary folder and are gone:
- scoring, toolbar, Zen, harmony and co-op tests
- the showcase gallery
- the contact sheets
- the balance bot

This audit's own scripts are now in `tools/audit/`:
- `econ.js`: the balance bot
- `perf.js` and `perf2.js`: draw calls, heap, start-up times and the phone layout check

Before any change above, the rest should be rebuilt there too, so every later change can be checked against the same baseline.
