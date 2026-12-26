/* Fixed-seed screenshots for before/after comparisons of the look.
   Math.random is seeded, so the same build gives the same pictures.
   Usage: node tools/tests/shots.js <dir with node_modules/three@0.128.0> <outdir> [index.html] */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const S = process.argv[2], OUT = process.argv[3] || '.';
const FILE = 'file://' + (process.argv[4] || path.resolve(__dirname, '../../index.html'));
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_|Fetch API/.test(m.text())) errs.push(m.text().slice(0, 400)); });
  await p.addInitScript(() => {
    let s = 20261226;
    Math.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  });
  await p.route(/three\.min\.js/, r => r.fulfill({ path: S + '/node_modules/three/build/three.min.js', contentType: 'application/javascript' }));
  await p.route(/leaderboard/, r => r.fulfill({ status: 404, body: '' }));
  await p.goto(FILE);
  await p.waitForFunction(() => document.querySelector('#menu-list button')?.offsetParent, null, { timeout: 60000 });
  await p.waitForTimeout(800);
  await p.click('#menu-list button');
  const sg = await p.waitForSelector('#seasons-grid button', { state: 'visible', timeout: 5000 }).catch(() => null);
  if (sg) await sg.click();
  await p.waitForFunction(() => state.screen === 'playing', null, { timeout: 60000 });
  await p.waitForTimeout(1500);

  // The same island and the same pieces every time.
  const placed = await p.evaluate(() => {
    newIsland(0);
    state.seed = 424242;
    LANDFORMS = generateLandforms(state.seed);
    buildBaseCache(); edits = {}; paths = {}; fields = {};
    state.buildings = []; buildTerrain(); rebuildWorld();
    addCharm(40000);
    let s = 99; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const plan = [
      ['cottage', 10, 'village'], ['cottage_tall', 4, 'village'], ['bungalow', 3, 'village'], ['stall', 2, 'village'], ['well', 1, 'village'],
      ['lamp', 6, 'village'], ['pine', 14, 'wood'], ['tree_round', 8, 'wood'], ['bush', 6, 'wood'], ['rock', 5, 'wood'],
      ['flowers', 6, 'village'], ['windmill', 1, 'farm'], ['farm', 4, 'farm'], ['haystack', 2, 'farm'], ['pumpkin', 2, 'farm'],
      ['palm', 5, 'shore'], ['raft', 2, 'shore'], ['lighthouse', 1, 'shore'], ['coral_branch', 3, 'shore'], ['giant_clam', 1, 'shore'],
      ['sakura', 3, 'zen'], ['stone_lantern', 3, 'zen'], ['tea_house', 1, 'zen'], ['koi_pond', 1, 'zen'],
      ['crystal', 2, 'star'], ['moon_lamp', 2, 'star'], ['glow_shrooms', 2, 'star'],
    ];
    const centres = { village: [0, 0], wood: [-8, -6], farm: [7, -6], shore: [9, 7], zen: [-7, 6], star: [0, 9] };
    let n = 0;
    for (const [id, count, area] of plan) {
      if (!BY_ID[id]) continue;
      for (let k = 0, t = 0; k < count && t < 300; t++) {
        const [cx, cz] = centres[area], a = rnd() * 6.283, d = 1 + rnd() * 5;
        const r = resolvePlacement(id, cx + Math.cos(a) * d, cz + Math.sin(a) * d);
        if (!r || r.reason) continue;
        state.selected = id; hover = r; placeAtHover({ altKey: true }); k++; n++;
      }
    }
    state.selected = null; selectTool(null);
    state.settings.dayNight = false;
    // Find noon, golden hour and night from the sun itself.
    let noon = 0, best = -99, night = 0, low = 99, gold = 0, gd = 99;
    for (let i = 0; i < 400; i++) {
      const ph = i / 400, e = sunElevation(ph);
      if (e > best) { best = e; noon = ph; }
      if (e < low) { low = e; night = ph; }
    }
    for (let i = 0; i < 400; i++) {
      const ph = (noon + i / 800) % 1, e = sunElevation(ph);
      if (Math.abs(e - 9) < gd) { gd = Math.abs(e - 9); gold = ph; }
    }
    window.__phases = { noon, gold, night };
    return n;
  });
  console.log('placed', placed);
  await p.evaluate(() => document.body.classList.add('is-photo'));
  // Optional: code to run before shooting, e.g. SHOTS_JS="state.settings.reflections = false"
  if (process.env.SHOTS_JS) await p.evaluate(process.env.SHOTS_JS);
  const only = process.env.SHOTS_ONLY ? process.env.SHOTS_ONLY.split(',') : null;

  const shot = async (name, phase, cam) => {
    if (only && !only.includes(name)) return;
    await p.evaluate(([phase, cam]) => {
      dayPhase = window.__phases[phase]; state.settings.timeOfDay = dayPhase;
      rig.want.set(cam.x, 0, cam.z); rig.target.set(cam.x, 0, cam.z);
      rig.wantYaw = rig.yaw = cam.yaw; rig.wantDist = rig.dist = cam.dist;
    }, [phase, cam]);
    await p.waitForTimeout(2500);
    await p.screenshot({ path: path.join(OUT, name + '.png') });
    // Optional: SHOTS_AFTER="<js returning a data URL>" saves <name>-extra.png
    if (process.env.SHOTS_AFTER) {
      const url = await p.evaluate(process.env.SHOTS_AFTER);
      if (url) fs.writeFileSync(path.join(OUT, name + '-extra.png'), Buffer.from(url.split(',')[1], 'base64'));
    }
  };
  const wide = { x: 0, z: 1, yaw: 0.6, dist: 44 };
  await shot('wide-noon', 'noon', wide);
  await shot('wide-gold', 'gold', wide);
  await shot('wide-night', 'night', wide);
  await shot('close-village', 'noon', { x: 0, z: 0, yaw: 0.9, dist: 16 });
  await shot('close-shore', 'gold', { x: 8, z: 7, yaw: 0.2, dist: 15 });
  await shot('close-night', 'night', { x: -2, z: 4, yaw: 1.4, dist: 17 });
  // The waterline: caustics in the shallows and the island mirrored in the sea.
  await shot('close-water', 'noon', { x: -15, z: -4, yaw: 0.6, dist: 18 });
  await shot('close-water-gold', 'gold', { x: -15, z: -4, yaw: 0.6, dist: 18 });
  console.log('errors', errs);
  await b.close();
})();
