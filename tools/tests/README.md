# Tests

These tests drive `index.html` in headless Chromium through Playwright. Each one takes a working folder as its first argument. That folder must contain `node_modules/three` at version 0.128.0, which is served in place of the CDN copy.

```bash
mkdir -p /tmp/cozy && cd /tmp/cozy && npm init -y && npm i three@0.128.0
```

| Script | What it checks | Example |
|---|---|---|
| `core.js` | Placing, the pop, three alike staying apart (nothing fuses), placing a grand form directly, undo and redo, swaying and moving parts, the eyedropper, moving, erasing, palettes, and instanced drawing staying in step with the pieces. | `node tools/tests/core.js /tmp/cozy` |
| `walkers.js` | Villager movement. Builds a fixed village with a wood, farm, shore, zen garden and painted paths, runs five minutes of game time from morning to dusk, and reports the share of walking time spent stuck (under 0.25 units moved in three seconds), seconds spent standing inside a model, and errands abandoned. Pass another HTML file as the second argument to measure an older build, and a number of seconds as the third. | `node tools/tests/walkers.js /tmp/cozy` |
| `fireside.js` | A campfire with three benches placed without turning them. Passes when every bench turns to face the fire by itself, nobody sits in a seat someone else is in, people do sit, and the reader's bench faces the fire. `OUT=<dir>` also saves a picture. | `node tools/tests/fireside.js /tmp/cozy` |
| `shots.js` | Eight fixed-seed screenshots (wide by noon, golden hour and night, three close-ups and two of the waterline) for before/after comparisons. Pass another HTML file as the third argument to shoot an older build. | `node tools/tests/shots.js /tmp/cozy /tmp/shots` |

`shots.js` also reads three optional environment variables:
- `SHOTS_ONLY`: a comma-separated list of shot names to take.
- `SHOTS_JS`: code to run in the page before shooting, for example `state.settings.reflections = false`.
- `SHOTS_AFTER`: code that returns an image data URL, saved next to each shot as `<name>-extra.png`.
