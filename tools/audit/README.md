# Audit scripts

These scripts drive `index.html` in headless Chromium through Playwright. They are used by `docs/AUDIT.md`.

Each script takes a working folder as its first argument. That folder must contain `node_modules/three` at version 0.128.0, which is served in place of the CDN copy.

```bash
mkdir -p /tmp/audit && cd /tmp/audit && npm init -y && npm i three@0.128.0
```

| Script | What it does | Example |
|---|---|---|
| `econ.js` | A bot plays honestly until the island is full and logs points and ranks. Optional arguments: seed, then another HTML file to test. | `node tools/audit/econ.js /tmp/audit 1` |
| `perf.js` | Measures start-up time, renderer counts, heap and frame times at 0, 100, 300 and 600 pieces, then checks phone touch targets in portrait and landscape and takes screenshots. | `node tools/audit/perf.js /tmp/audit` |
| `perf2.js` | Counts true draw calls per frame with an empty island and with 200 pieces, and lists shader programs. | `node tools/audit/perf2.js /tmp/audit` |
