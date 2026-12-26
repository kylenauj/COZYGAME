const { chromium } = require('playwright');
const S = process.argv[2], FILE = 'file://' + (process.argv[4] || '/home/user/COZYGAME/index.html'), SEED = +(process.argv[3]||1);
(async () => {
  const b = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/three\.min\.js/, r => r.fulfill({path: S+'/node_modules/three/build/three.min.js', contentType:'application/javascript'}));
  await p.route(/leaderboard/, r => r.fulfill({status:404, body:''}));
  await p.goto(FILE); await p.waitForTimeout(7000);
  await p.click('#menu-list button'); await p.waitForTimeout(2500);
  const sg = await p.$('#seasons-grid button'); if (sg && await sg.isVisible()) { await sg.click(); await p.waitForTimeout(3000); }
  const out = await p.evaluate((SEED) => {
    let s = SEED * 9973; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const src = {}; const orig = window.addCharm;
    window.addCharm = function (n) { const st = (new Error().stack.split('\n')[2] || '').trim().split(' ')[1] || '?'; src[st] = (src[st] || 0) + n; return orig(n); };
    const log = [], rankAt = {}; let fails = 0, placed = 0, merges = 0;
    const placeables = id => BY_ID[id] && CATALOGUE.some(c => c.id === id);
    // a "thoughtful" player: picks a theme cluster centre per theme and builds around it
    const centres = {};
    for (let step = 0; step < 4000 && fails < 400; step++) {
      const ri = rankIndex(state.peak || 0);
      if (rankAt[RANKS[ri].name] === undefined) rankAt[RANKS[ri].name] = placed;
      const open = RANKS.slice(0, ri + 1).flatMap(r => r.opens).filter(placeables);
      let best = null;
      for (let k = 0; k < 24; k++) {
        const id = open[Math.floor(rnd() * open.length)];
        const th = themeOf(id) || 'u';
        if (!centres[th]) centres[th] = [(rnd() - 0.5) * 22, (rnd() - 0.5) * 22];
        const [cx, cz] = rnd() < 0.75 ? centres[th] : [(rnd() - 0.5) * 26, (rnd() - 0.5) * 26];
        const a = rnd() * 6.283, d = rnd() * 7;
        const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
        const r = resolvePlacement(id, x, z);
        if (!r || r.reason) continue;
        const sc = scoreFor(id, r.x, r.z, null).points;
        if (!best || sc > best.sc) best = { id, r, sc };
      }
      if (!best) { fails++; continue; }
      fails = 0;
      const n0 = state.buildings.length;
      state.selected = best.id; hover = best.r; placeAtHover({ altKey: false });
      placed++;
      if (state.buildings.length < n0 + 1) merges++;
      if (placed % 25 === 0) log.push([placed, state.buildings.length, state.charm, state.peak, RANKS[rankIndex(state.peak)].name]);
    }
    log.push([placed, state.buildings.length, state.charm, state.peak, RANKS[rankIndex(state.peak)].name]);
    return { src, log: log.filter((r, i) => i % 4 === 3 || i === log.length - 1), rankAt, merges, final: { pieces: state.buildings.length, charm: state.charm, peak: state.peak } };
  }, SEED);
  console.log(JSON.stringify(out));
  console.log('errors', errs);
  await b.close();
})();
