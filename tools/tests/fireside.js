/* Fireside check. A campfire with three benches put down without turning
   them, six cottages, and five minutes of afternoon and evening. Passes when
   every bench turned to face the fire by itself, nobody ever sat in someone
   else's seat, people did sit down, and the reader's bench faces the fire.
   Set OUT=<dir> to also save fireside.png.

   Usage: node tools/tests/fireside.js <dir with node_modules/three@0.128.0> [index.html] [seconds] */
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
    const put = (id, x, z, rot) => { state.rotation = rot || 0; const r = resolvePlacement(id, x, z); if (!r || r.reason) return false; state.selected = id; hover = r; placeAtHover({ altKey: true }); return true; };
    // A fairly flat, dry spot for the fire.
    let cx = 0, cz = 0;
    for (let t = 0; t < 400; t++) { const x = (rnd() - 0.5) * 14, z = (rnd() - 0.5) * 14; if (slopeAt(x, z) < 0.15 && terrainHeight(x, z) > 0.8) { cx = x; cz = z; break; } }
    put('campfire', cx, cz, 0);
    // three benches round it: two facing the fire, one with its back to it
    put('bench', cx, cz - 1.6, 0);
    put('bench', cx - 1.6, cz, 0);
    put('bench', cx + 1.6, cz, 0);
    for (let k = 0; k < 6; k++) put('cottage', cx + (k - 2.5) * 2.4, cz + 4.5, Math.PI);
    window.__fire = [cx, cz];
    state.selected = null;
    // Paths: a cross through the village and a spur to each area.
    const line = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.4); for (let i = 0; i <= n; i++) paintPath(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n); };
    line(-9, 0, 9, 0); line(0, -9, 0, 9); line(0, 0, -7, 6); line(0, 0, 7, -6); line(0, 0, 9, 7); line(0, 0, -8, -6);
    buildTerrain(); rebuildWorld();
    // Daylight, so everyone is out.
    state.settings.dayNight = false;
    syncVillagers();
    const dt = 1 / 30, stats = { overlaps: 0, samples: 0, sits: 0, readerSeated: 0, fireSits: 0 };
    for (let i = 0; i < SECONDS * 30; i++) {
      dayPhase = 0.25 + (i * dt / 300) * 0.25;
      updateVillagers(dt); easeApart(dt); updateReader(dt);
      if (i % 15) continue;
      stats.samples++;
      const sitting = villagers.filter(v => v.obj.visible && (v.seatedOn || v.seated));
      for (let a = 0; a < sitting.length; a++) for (let b = a + 1; b < sitting.length; b++) if (sitting[a].obj.position.distanceTo(sitting[b].obj.position) < 0.2) stats.overlaps++;
      stats.sits += sitting.filter(v => v.seatedOn).length;
      stats.fireSits += sitting.filter(v => v.seatedOn && v.intent && v.intent.kind === 'fire').length;
      if (reader && reader.seated) { stats.readerSeated++; }
    }
    stats.facing = state.buildings.filter(b => b.typeId === 'bench').map(b => +benchFacing(b, window.__fire[0], window.__fire[1]).toFixed(2)); stats.readerBench = reader && reader.seatClaim && benchFacing(state.buildings.find(b => b.uid === reader.seatClaim.uid), window.__fire[0], window.__fire[1]).toFixed(2);
    return stats;
  }, SECONDS);
  console.log(JSON.stringify(out));
  const ok = out.overlaps === 0 && out.facing.every(f => f > 0.95) && +out.readerBench > 0.95 && out.sits > 0;
  console.log(ok ? 'ALL PASSED' : 'FAILED');
  const url = await p.evaluate(() => {
    const [x, z] = window.__fire; const y = terrainHeight(x, z);
    for (const v of villagers) v.obj.updateMatrixWorld(true);
    const cam = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.05, 200);
    cam.position.set(x + 2.6, y + 3.2, z + 3.6); cam.lookAt(x, y + 0.2, z);
    renderer.setRenderTarget(null); renderer.render(scene, cam);
    return renderer.domElement.toDataURL('image/png');
  });
  if (process.env.OUT) require('fs').writeFileSync(path.join(process.env.OUT, 'fireside.png'), Buffer.from(url.split(',')[1], 'base64'));
  console.log('errors', errs);
  await b.close();
})();
