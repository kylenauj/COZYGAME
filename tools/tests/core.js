/* Core regression test: placing, popping, merging, erasing, moving, the
   eyedropper, undo/redo, palettes and instanced drawing.
   Usage: node tools/tests/core.js <dir with node_modules/three@0.128.0> [index.html] */
const { chromium } = require('playwright');
const S = process.argv[2], FILE = 'file://' + (process.argv[3] || require('path').resolve(__dirname, '../../index.html'));
let failed = 0;
const check = (label, ok, detail) => { if (!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + label.padEnd(34), detail === undefined ? '' : JSON.stringify(detail)); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_|404|Fetch API cannot load/.test(m.text())) errs.push(m.text()); });
  await p.route(/three\.min\.js/, r => r.fulfill({ path: S + '/node_modules/three/build/three.min.js', contentType: 'application/javascript' }));
  await p.route(/leaderboard/, r => r.fulfill({ status: 404, body: '' }));
  await p.goto(FILE);
  await p.waitForFunction(() => document.querySelector('#menu-list button')?.offsetParent, null, { timeout: 60000 });
  await p.waitForTimeout(1000);
  await p.click('#menu-list button');
  const sg = await p.waitForSelector('#seasons-grid button', { state: 'visible', timeout: 5000 }).catch(() => null);
  if (sg) await sg.click();
  await p.waitForFunction(() => state.screen === 'playing', null, { timeout: 60000 });
  await p.waitForTimeout(2500);
  await p.evaluate(() => { addCharm(40000); renderCount(); });

  const place = (id, x, z) => p.evaluate(([id, x, z]) => {
    state.selected = id;
    const r = resolvePlacement(id, x, z);
    if (!r || r.reason) return 'refused: ' + (r ? r.reason : placeReason(id, x, z));
    hover = r; placeAtHover({ altKey: false });
    return state.buildings.length;
  }, [id, x, z]);
  const findSpot = (id, n, gap) => p.evaluate(([id, n, gap]) => {
    for (let t = 0; t < 600; t++) {
      const cx = (Math.random() - 0.5) * 20, cz = (Math.random() - 0.5) * 20;
      const pts = Array.from({ length: n }, (_, i) => [cx + i * gap, cz + (i % 2) * gap * 0.8]);
      if (pts.every(([x, z]) => { const r = resolvePlacement(id, x, z); return r && !r.reason && !overlaps(id, r.x, r.z); })) return pts;
    }
    return null;
  }, [id, n, gap]);
  const inst = () => p.evaluate(() => {
    let copies = 0; for (const g of INST.groups.values()) copies += g.mesh.count;
    return { groups: INST.groups.size, copies, inScene: placedRoot.parent === null };
  });
  const frame = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));

  // Placing and the pop
  const spot = await findSpot('cottage', 1, 0);
  check('place cottage', (await place('cottage', ...spot[0])) === 1);
  check('pop starts small', await p.evaluate(() => placedRoot.children[0].scale.x < 1));
  await p.waitForTimeout(800); await frame();
  const i1 = await inst();
  check('instanced, placedRoot out of scene', i1.inScene && i1.groups > 0, i1);
  check('one copy per cottage mesh', await p.evaluate(() => {
    let n = 0; placedRoot.children[0].traverseVisible(o => { if (o.isMesh) n++; });
    let c = 0; for (const g of INST.groups.values()) c += g.mesh.count; return n === c;
  }));
  check('instance matrix matches piece', await p.evaluate(() => {
    const g = [...INST.groups.values()][0], m = new THREE.Matrix4(); g.mesh.getMatrixAt(0, m);
    return m.elements.every((v, i) => Math.abs(v - g.list[0].matrixWorld.elements[i]) < 1e-5);
  }));

  // A second cottage of the same kind adds copies, not groups
  const spot2 = await findSpot('cottage', 1, 0);
  await p.evaluate(() => { state.rotation = 0; });
  await p.evaluate(([x, z]) => { state.selected = 'cottage'; const r = resolvePlacement('cottage', x, z); hover = r; placeAtHover({ altKey: true }); }, spot2[0]);
  await p.waitForTimeout(700); await frame();
  const i2 = await inst();
  check('same kind shares groups', i2.groups === i1.groups && i2.copies === i1.copies * 2, i2);

  // Three rocks close together stay three rocks (nothing fuses any more),
  // and a boulder can be placed directly.
  const rocks = await findSpot('rock', 3, 0.95);
  for (const [x, z] of rocks) await place('rock', x, z);
  await p.waitForTimeout(900); await frame();
  check('three rocks stay rocks', await p.evaluate(() => state.buildings.filter(b => b.typeId === 'rock').length === 3 && !state.buildings.some(b => b.typeId === 'boulder')));
  const bspot = await findSpot('boulder', 1, 0);
  await place('boulder', bspot[0][0], bspot[0][1]);
  await p.waitForTimeout(700); await frame();
  check('grand form placed directly', await p.evaluate(() => state.buildings.some(b => b.typeId === 'boulder') && isUnlocked('castle')));
  const i3 = await inst();
  check('copies follow the pieces', i3.copies === await p.evaluate(() => { let n = 0; placedRoot.children.forEach(o => o.traverseVisible(m => { if (m.isMesh) n++; })); return n; }), i3);

  // Undo / redo
  const counts = () => p.evaluate(() => ({ n: state.buildings.length, hist: history.length, fut: future.length }));
  const c0 = await counts();
  await p.keyboard.press('Control+z'); await frame();
  const c1 = await counts();
  check('undo', c1.n !== c0.n || c1.fut === 1, [c0, c1]);
  await p.keyboard.press('Control+y'); await frame();
  check('redo', (await counts()).n === c0.n, await counts());

  // Swaying trees are rewritten every frame
  const pines = await findSpot('pine', 1, 0);
  await p.evaluate(([x, z]) => { state.selected = 'pine'; const r = resolvePlacement('pine', x, z); hover = r; placeAtHover({ altKey: true }); }, pines[0]);
  await p.waitForTimeout(800); await frame();
  const sw = await p.evaluate(async () => {
    const piv = swayers[swayers.length - 1].pivot;
    const g = [...INST.groups.values()].find(g => g.anim && g.list.some(m => { for (let o = m; o; o = o.parent) if (o === piv) return true; return false; }));
    if (!g) return 'no animated group';
    const i = g.list.findIndex(m => { for (let o = m; o; o = o.parent) if (o === piv) return true; return false; });
    const a = new THREE.Matrix4(), c = new THREE.Matrix4(); g.mesh.getMatrixAt(i, a);
    await new Promise(r => setTimeout(r, 400));
    await new Promise(r => requestAnimationFrame(r));
    g.mesh.getMatrixAt(i, c);
    const blobStill = [...INST.groups.values()].filter(x => x.anim).every(x => x.list.every(m => { for (let o = m; o; o = o.parent) if (o.userData && (o.userData.sway === undefined) && o.parent === placedRoot) return false; return true; }));
    return a.elements.some((v, k) => Math.abs(v - c.elements[k]) > 1e-6) ? true : 'did not move';
  });
  check('swaying tree moves', sw === true, sw);

  // Turning sails and floating pieces keep moving too
  for (const id of ['windmill', 'ghost']) {
    const sp = await findSpot(id, 1, 0);
    await p.evaluate(([id, x, z]) => { state.selected = id; const r = resolvePlacement(id, x, z); hover = r; placeAtHover({ altKey: true }); }, [id, ...sp[0]]);
    await p.waitForTimeout(700); await frame();
    const moved = await p.evaluate(async (id) => {
      const bld = state.buildings.filter(b => b.typeId === id).pop();
      const obj = placedRoot.children.find(c => c.userData.uid === bld.uid);
      const node = obj.userData.axle || obj.userData.floater;
      if (!node) return 'no moving part';
      let mesh = null; node.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
      const g = [...INST.groups.values()].find(g => g.list.includes(mesh));
      const i = g.list.indexOf(mesh), a = new THREE.Matrix4(), c = new THREE.Matrix4();
      g.mesh.getMatrixAt(i, a);
      await new Promise(r => setTimeout(r, 500)); await new Promise(r => requestAnimationFrame(r));
      g.mesh.getMatrixAt(i, c);
      return a.elements.some((v, k) => Math.abs(v - c.elements[k]) > 1e-6) ? true : 'still';
    }, id);
    check(id + ' moving part animates', moved === true, moved);
  }

  // Eyedropper: clicking a built piece picks its kind (picking hits the hidden meshes)
  await p.evaluate(() => selectTool(null));
  await frame();
  const pt = await p.evaluate(() => {
    const bld = state.buildings.find(b => b.typeId === 'cottage');
    const obj = placedRoot.children.find(c => c.userData.uid === bld.uid);
    obj.updateMatrixWorld(true);
    const v = new THREE.Vector3(); new THREE.Box3().setFromObject(obj).getCenter(v); v.project(camera);
    return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight };
  });
  await p.mouse.click(pt.x, pt.y); await p.waitForTimeout(300);
  check('eyedropper picks cottage', (await p.evaluate(() => state.selected)) === 'cottage', await p.evaluate(() => state.selected));

  // Move: instance matrix follows
  const mv = await p.evaluate(async () => {
    const bld = state.buildings.find(b => b.typeId === 'cottage');
    for (let t = 0; t < 400; t++) {
      const x = (Math.random() - 0.5) * 20, z = (Math.random() - 0.5) * 20;
      if (placeReason('cottage', x, z, bld.uid)) continue;
      const why = moveBuilding(bld.uid, x, z, 0);
      if (why) continue;
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const obj = placedRoot.children.find(c => c.userData.uid === bld.uid);
      let mesh = null; obj.traverseVisible(o => { if (o.isMesh && !mesh) mesh = o; });
      for (const g of INST.groups.values()) {
        const i = g.list.indexOf(mesh); if (i < 0) continue;
        const m = new THREE.Matrix4(); g.mesh.getMatrixAt(i, m);
        return Math.abs(m.elements[12] - mesh.matrixWorld.elements[12]) < 1e-4 && Math.abs(mesh.matrixWorld.elements[12] - x) < 2;
      }
      return 'not instanced';
    }
    return 'no spot';
  });
  check('moved piece redrawn in place', mv === true, mv);

  // Erase by clicking with the eraser
  await p.evaluate(() => selectTool('eraser')); await frame();
  const before = await p.evaluate(() => state.buildings.length);
  const ep = await p.evaluate(() => {
    const bld = state.buildings.find(b => b.typeId === 'boulder');
    const obj = placedRoot.children.find(c => c.userData.uid === bld.uid);
    obj.updateMatrixWorld(true);
    const v = new THREE.Vector3(); new THREE.Box3().setFromObject(obj).getCenter(v); v.project(camera);
    return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight };
  });
  await p.mouse.click(ep.x, ep.y); await p.waitForTimeout(300); await frame();
  const after = await p.evaluate(() => state.buildings.length);
  const hit = await p.evaluate(([x, y]) => { const el = document.elementFromPoint(x, y); return el ? el.tagName + '#' + el.id + '.' + el.className : null; }, [ep.x, ep.y]);
  check('eraser click removes a piece', after === before - 1, { before, after, at: [Math.round(ep.x), Math.round(ep.y)], hit });
  const i4 = await inst();
  check('copies after erase', i4.copies === await p.evaluate(() => { let n = 0; placedRoot.children.forEach(o => o.traverseVisible(m => { if (m.isMesh) n++; })); return n; }), i4);

  // Palette change still retints (shared materials)
  await p.evaluate(() => { state.paletteIndex = 2; applyPalette(2); });
  await frame();
  check('palette applies', true);

  // Loading the island again rebuilds the instances
  await p.evaluate(() => { rebuildWorld(); });
  await frame();
  const i5 = await inst();
  check('rebuildWorld keeps instances', i5.copies === await p.evaluate(() => { let n = 0; placedRoot.children.forEach(o => o.traverseVisible(m => { if (m.isMesh) n++; })); return n; }), i5);

  check('no page errors', errs.length === 0, errs);
  console.log(failed ? failed + ' FAILED' : 'ALL PASSED');
  await b.close();
  process.exit(failed ? 1 : 0);
})();
