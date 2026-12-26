# Tests

These tests drive `index.html` in headless Chromium through Playwright. Each one takes a working folder as its first argument. That folder must contain `node_modules/three` at version 0.128.0, which is served in place of the CDN copy.

```bash
mkdir -p /tmp/cozy && cd /tmp/cozy && npm init -y && npm i three@0.128.0
```

| Script | What it checks | Example |
|---|---|---|
| `core.js` | Placing, the pop, merging, undo and redo, swaying and moving parts, the eyedropper, moving, erasing, palettes, and instanced drawing staying in step with the pieces. | `node tools/tests/core.js /tmp/cozy` |
| `shots.js` | Six fixed-seed screenshots (wide by noon, golden hour and night, plus three close-ups) for before/after comparisons. Pass another HTML file as the third argument to shoot an older build. | `node tools/tests/shots.js /tmp/cozy /tmp/shots` |
