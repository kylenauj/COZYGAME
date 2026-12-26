/* Villager movement check. Builds a fixed island with a village, a wood, a
   farm, a shore and painted paths, then runs the villagers for five minutes of
   game time without drawing and measures how often they get stuck.

   "Stuck" means: out walking (not indoors, not pausing or doing something on
   purpose) yet less than 0.25 units from where it was three seconds ago.
   Also reported: time spent standing inside a model (within 80% of the
   footprint of its parts below head height), and how often a
   walker gives up on where it was going without getting there.

   Usage: node tools/tests/walkers.js <dir with node_modules/three@0.128.0> [index.html] [seconds] */
const { chromium } = require('playwright');
const path = require('path');
const S = process.argv[2];
const FILE = 'file://' + path.resolve(process.argv[3] || path.resolve(__dirname, '../../index.html'));
const SECONDS = +(process.argv[4] || 300);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 700 } });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { let s = 4242; Math.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; });
  await p.route(/three\.min\.js/, r => r.fulfill({ path: S + '/node_modules/three/build/three.min.js', contentType: 'application/javascript' }));
  await p.route(/leaderboard/, r => r.fulfill({ status: 404, body: '' }));
  await p.goto(FILE);
  await p.waitForFunction(() => document.querySelector('#menu-list button')?.offsetParent, null, { timeout: 60000 });
  await p.click('#menu-list button');
  const sg = await p.waitForSelector('#seasons-grid button', { state: 'visible', timeout: 5000 }).catch(() => null);
  if (sg) await sg.click();
  await p.waitForFunction(() => state.screen === 'playing', null, { timeout: 60000 });
  await p.waitForTimeout(1000);
  const out = await p.evaluate((SECONDS) => {
    paused = true;                                  // stop the real loop; we drive time here
    newIsland(0); state.seed = 424242; LANDFORMS = generateLandforms(state.seed);
    buildBaseCache(); edits = {}; paths = {}; fields = {};
    state.buildings = []; buildTerrain(); rebuildWorld();
    let s = 99; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const plan = [
      ['cottage', 9, 'village'], ['cottage_tall', 4, 'village'], ['bungalow', 2, 'village'], ['stall', 2, 'village'], ['well', 1, 'village'],
      ['lamp', 5, 'village'], ['bench', 3, 'village'], ['fence', 4, 'village'], ['pine', 14, 'wood'], ['tree_round', 8, 'wood'], ['rock', 5, 'wood'],
      ['farm', 4, 'farm'], ['windmill', 1, 'farm'], ['haystack', 2, 'farm'], ['palm', 4, 'shore'], ['raft', 1, 'shore'], ['lighthouse', 1, 'shore'],
      ['tea_house', 1, 'zen'], ['koi_pond', 1, 'zen'], ['sakura', 3, 'zen'], ['library', 1, 'village'], ['market_hall', 1, 'village'],
    ];
    const centres = { village: [0, 0], wood: [-8, -6], farm: [7, -6], shore: [9, 7], zen: [-7, 6] };
    for (const [id, count, area] of plan) {
      if (!BY_ID[id]) continue;
      for (let k = 0, t = 0; k < count && t < 300; t++) {
        const [cx, cz] = centres[area], a = rnd() * 6.283, d = 1 + rnd() * 5;
        const r = resolvePlacement(id, cx + Math.cos(a) * d, cz + Math.sin(a) * d);
        if (!r || r.reason) continue;
        state.selected = id; hover = r; placeAtHover({ altKey: true }); k++;
      }
    }
    state.selected = null;
    // Paths: a cross through the village and a spur to each area.
    const line = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.4); for (let i = 0; i <= n; i++) paintPath(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n); };
    line(-9, 0, 9, 0); line(0, -9, 0, 9); line(0, 0, -7, 6); line(0, 0, 7, -6); line(0, 0, 9, 7); line(0, 0, -8, -6);
    buildTerrain(); rebuildWorld();
    // Daylight, so everyone is out.
    state.settings.dayNight = false;
    syncVillagers();
    const dt = 1 / 30, steps = Math.round(SECONDS / dt);
    const isBusy = (v) => v.inside || v.pause > 0 || v.cheer > 0 || v.seated || v.seatingFor || v.seatedOn || v.arrived || !v.obj.visible;
    // Standing inside a model: below-head parts of the model, measured from its
    // geometry (the same measure for the old build and the new).
    const footOf = (typeId) => {
      if (typeof navFootprint === 'function') return navFootprint(typeId);
      const proto = PROTOTYPES[typeId]; if (!proto) return null;
      proto.updateMatrixWorld(true); const bb = new THREE.Box3(); let base = Infinity; const boxes = [];
      proto.traverse(o => { if (o.isMesh && o.visible) { bb.setFromObject(o); boxes.push(bb.clone()); base = Math.min(base, bb.min.y); } });
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (const b of boxes) { if (b.min.y - base > 0.45 || b.max.y - base < 0.04) continue; x0 = Math.min(x0, b.min.x); x1 = Math.max(x1, b.max.x); z0 = Math.min(z0, b.min.z); z1 = Math.max(z1, b.max.z); }
      return x1 - x0 > 0.22 || z1 - z0 > 0.22 ? { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2 } : null;
    };
    const insideWhat = (v) => {
      if (v.inside || v.seatedOn || v.seated || v.seatingFor || !v.obj.visible) return null;
      for (const b of state.buildings) {
        const f = footOf(b.typeId); if (!f) continue;
        const c = Math.cos(b.rot || 0), sn = Math.sin(b.rot || 0), dx = v.x - b.x, dz = v.z - b.z;
        // 80% of the footprint: brushing an edge is not standing inside.
        if (Math.abs(dx * c - dz * sn - f.cx) < f.hx * 0.8 && Math.abs(dx * sn + dz * c - f.cz) < f.hz * 0.8) return b.typeId;
      }
      return null;
    };
    const hist = new Map(), stats = { walkerSeconds: 0, stuckSeconds: 0, insideSolid: 0, giveUps: 0, arrivals: 0, villagers: 0 };
    const lastDest = new Map();
    for (let i = 0; i < steps; i++) {
      const t = i * dt;
      dayPhase = 0.04 + (t / 200) % 0.5;              // morning to dusk, every 200 s
      updateVillagers(dt); easeApart(dt);
      if (typeof updateReader === 'function') updateReader(dt);
      if (i % 15 !== 0) continue;                      // sample twice a second
      for (const v of villagers) {
        if (v.role === 'reader' || v.role === 'librarian') continue;
        const h = hist.get(v) || []; h.push([t, v.x, v.z, isBusy(v)]); if (h.length > 7) h.shift(); hist.set(v, h);
        if (isBusy(v)) continue;
        stats.walkerSeconds += 0.5;
        if (h.length === 7 && !h.some(e => e[3])) {
          const [, x0, z0] = h[0];
          if (Math.hypot(v.x - x0, v.z - z0) < 0.25) stats.stuckSeconds += 0.5;
        }
        { const w = insideWhat(v); if (w) { stats.insideSolid += 0.5; stats.inside = stats.inside || {}; stats.inside[w] = (stats.inside[w] || 0) + 0.5; } }
        const key = v.intent || v.dest; const prev = lastDest.get(v);
        if (prev && key !== prev) {
          // A new errand while the last was unfinished and not ended on purpose.
          const done = prev.x === undefined || Math.hypot(v.x - prev.x, v.z - prev.z) < 1.2;
          if (done) stats.arrivals++; else stats.giveUps++;
        }
        lastDest.set(v, key);
      }
    }
    stats.villagers = villagers.filter(v => v.role !== 'reader' && v.role !== 'librarian').length;
    stats.stuckShare = +(stats.stuckSeconds / Math.max(1, stats.walkerSeconds) * 100).toFixed(1) + '%';
    stats.buildings = state.buildings.length;
    return stats;
  }, SECONDS);
  console.log(JSON.stringify(out));
  console.log('errors', errs);
  await b.close();
})();
