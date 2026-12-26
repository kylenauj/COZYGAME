# Tests

These tests drive `index.html` in headless Chromium through Playwright. Each one takes a working folder as its first argument. That folder must contain `node_modules/three` at version 0.128.0, which is served in place of the CDN copy.

```bash
mkdir -p /tmp/cozy && cd /tmp/cozy && npm init -y && npm i three@0.128.0
```

| Script | What it checks | Example |
|---|---|---|
| `core.js` | Placing, the pop, merging, undo and redo, swaying and moving parts, the eyedropper, moving, erasing, palettes, and instanced drawing staying in step with the pieces. | `node tools/tests/core.js /tmp/cozy` |
| `shots.js` | Eight fixed-seed screenshots (wide by noon, golden hour and night, three close-ups and two of the waterline) for before/after comparisons. Pass another HTML file as the third argument to shoot an older build. | `node tools/tests/shots.js /tmp/cozy /tmp/shots` |

`shots.js` also reads three optional environment variables:
- `SHOTS_ONLY`: a comma-separated list of shot names to take.
- `SHOTS_JS`: code to run in the page before shooting, for example `state.settings.reflections = false`.
- `SHOTS_AFTER`: code that returns an image data URL, saved next to each shot as `<name>-extra.png`.
