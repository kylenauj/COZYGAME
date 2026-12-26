const { chromium, devices } = require('playwright');
const S = process.argv[2], FILE = 'file:///home/user/COZYGAME/index.html';
const route = async (ctx) => {
  await ctx.route(/three\.min\.js/, r => r.fulfill({path: S+'/node_modules/three/build/three.min.js', contentType:'application/javascript'}));
  await ctx.route(/leaderboard/, r => r.fulfill({status:404, body:''}));
};
async function boot(p) {
  const t0 = Date.now();
  await p.goto(FILE, { waitUntil: 'load' });
  const tLoad = Date.now() - t0;
  await p.waitForFunction(() => document.querySelector('#menu-list button') && document.querySelector('#menu-list button').offsetParent, null, { timeout: 60000 });
  const tMenu = Date.now() - t0;
  await p.waitForTimeout(2000);
  await p.click('#menu-list button');
  const t1 = Date.now();
  await p.waitForFunction(() => state.screen === 'playing' || document.querySelector('#seasons-grid button')?.offsetParent, null, { timeout: 60000 });
  const sg = await p.$('#seasons-grid button'); if (sg && await sg.isVisible()) { await sg.click(); }
  await p.waitForFunction(() => state.screen === 'playing', null, { timeout: 60000 });
  return { tLoad, tMenu, tPlay: Date.now() - t1 };
}
const frameStats = (p) => p.evaluate(() => new Promise(res => {
  const ts = []; let n = 0;
  const f = (t) => { ts.push(t); if (++n < 90) requestAnimationFrame(f); else {
    const d = ts.slice(1).map((t, i) => t - ts[i]).sort((a, b) => a - b);
    res({ median: +d[d.length >> 1].toFixed(1), p95: +d[Math.floor(d.length * .95)].toFixed(1) }); } };
  requestAnimationFrame(f);
}));
const info = (p) => p.evaluate(() => {
  const i = renderer.info;
  let meshes = 0, lights = 0; scene.traverse(o => { if (o.isMesh) meshes++; if (o.isLight) lights++; });
  return { calls: i.render.calls, tris: i.render.triangles, geos: i.memory.geometries, tex: i.memory.textures,
    programs: i.programs ? i.programs.length : null, meshes, lights, pieces: state.buildings.length,
    heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(0) : null,
    pr: renderer.getPixelRatio() };
});
const fill = (p, n) => p.evaluate((n) => {
  addCharm(40000);
  const ids = CATALOGUE.map(c => c.id).filter(id => !['path','field','clear','raise','lower','level','mover','eraser'].includes(id) && PROTOTYPES[id]);
  let k = 0, tries = 0;
  while (state.buildings.length < n && tries < n * 40) {
    tries++;
    const id = ids[k++ % ids.length]; const r = resolvePlacement(id, (Math.random() - .5) * 26, (Math.random() - .5) * 26);
    if (!r || r.reason) continue;
    state.selected = id; hover = r; placeAtHover({ altKey: true });
  }
  return state.buildings.length;
}, n);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
  const res = {};
  // desktop
  { const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }); await route(ctx);
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    res.desktopBoot = await boot(p); await p.waitForTimeout(3000);
    for (const n of [0, 100, 300, 600]) { if (n) { await fill(p, n); await p.waitForTimeout(1500); }
      res['desktop@' + n] = { ...(await info(p)), frame: await frameStats(p) }; }
    res.desktopErrs = errs; await ctx.close(); }
  // phone portrait
  for (const [name, dev] of [['phone', devices['Pixel 5']], ['phoneLand', devices['Pixel 5 landscape']]]) {
    const ctx = await b.newContext({ ...dev }); await route(ctx);
    const p = await ctx.newPage();
    res[name + 'Boot'] = await boot(p); await p.waitForTimeout(3000);
    res[name] = { ...(await info(p)), frame: await frameStats(p) };
    res[name + 'Small'] = await p.evaluate(() => {
      const bad = [];
      for (const el of document.querySelectorAll('button, a, [role=button], input, .chip, .grouptab')) {
        if (!el.offsetParent) continue;
        const r = el.getBoundingClientRect(); if (r.width === 0) continue;
        if (r.width < 44 || r.height < 44) bad.push([(el.id || el.className || el.tagName).toString().slice(0, 28), Math.round(r.width) + 'x' + Math.round(r.height), (el.textContent || '').trim().slice(0, 14)]);
      }
      return { overflowX: document.documentElement.scrollWidth > innerWidth, vw: innerWidth, vh: innerHeight, bad };
    });
    await p.screenshot({ path: S + '/' + name + '.png' });
    await ctx.close();
  }
  console.log(JSON.stringify(res, null, 1));
  await b.close();
})();
