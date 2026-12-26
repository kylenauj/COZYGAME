const { chromium, devices } = require('playwright');
const S = process.argv[2], FILE = 'file:///home/user/COZYGAME/index.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const run = async (opts, tag) => {
    const ctx = await b.newContext(opts);
    await ctx.route(/three\.min\.js/, r => r.fulfill({path: S+'/node_modules/three/build/three.min.js', contentType:'application/javascript'}));
    await ctx.route(/leaderboard/, r => r.fulfill({status:404, body:''}));
    const p = await ctx.newPage();
    await p.addInitScript(() => { window.__marks = []; const o = performance.now.bind(performance); window.__t0 = o(); });
    await p.goto(FILE); await p.waitForFunction(() => document.querySelector('#menu-list button')?.offsetParent, null, {timeout: 60000});
    await p.waitForTimeout(1500);
    const t1 = Date.now(); await p.click('#menu-list button');
    const sg = await p.waitForSelector('#seasons-grid button', { state: 'visible', timeout: 5000 }).catch(() => null);
    const tSeason = Date.now() - t1; if (sg) await sg.click();
    await p.waitForFunction(() => state.screen === 'playing', null, {timeout: 60000});
    const tPlay = Date.now() - t1;
    await p.waitForTimeout(9000);
    await p.screenshot({ path: S + '/' + tag + '-settled.png' });
    const r = await p.evaluate(() => {
      const cnt = () => { renderer.info.autoReset = false; renderer.info.reset(); return new Promise(res => requestAnimationFrame(() => requestAnimationFrame(() => {
        const i = renderer.info.render; const o = { callsPerFrame: Math.round(i.calls / 2), trisPerFrame: Math.round(i.triangles / 2) };
        renderer.info.autoReset = true; res(o); }))); };
      return (async () => {
        const out = { empty: await cnt(), programsEmpty: renderer.info.programs.length, dist: +rig.dist.toFixed(1) };
        addCharm(40000);
        const ids = CATALOGUE.map(c => c.id).filter(id => PROTOTYPES[id] && !['path','field','clear','raise','lower','level','mover','eraser'].includes(id));
        let k = 0, t = 0; const ph = [];
        while (state.buildings.length < 200 && t++ < 8000) { const id = ids[k++ % ids.length]; const rr = resolvePlacement(id, (Math.random()-.5)*26, (Math.random()-.5)*26);
          if (!rr || rr.reason) continue; state.selected = id; hover = rr; placeAtHover({ altKey: true }); }
        await new Promise(r => setTimeout(r, 1500));
        out.at200 = await cnt(); out.programs200 = renderer.info.programs.length;
        out.kinds = new Set(state.buildings.map(b => b.typeId)).size;
        // meshes per piece
        let m = 0; placedRoot.traverse(o => { if (o.isMesh) m++; }); out.meshesPerPiece = +(m / state.buildings.length).toFixed(1);
        const keys = renderer.info.programs.map(p => p.cacheKey ? p.cacheKey.slice(0, 50) : p.name);
        out.programNames = [...new Set(renderer.info.programs.map(p => p.name))];
        return out;
      })();
    });
    await ctx.close();
    return { tSeason, tPlay, ...r };
  };
  console.log('desktop', JSON.stringify(await run({ viewport: { width: 1280, height: 800 } }, 'desk')));
  console.log('phone', JSON.stringify(await run({ ...devices['Pixel 5'] }, 'phone')));
  await b.close();
})();
