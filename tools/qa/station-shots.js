const { launch } = require('./browser');
const BASE = process.env.SIRAH_BASE_URL || 'http://localhost:8765';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DIR = process.argv[2], ids = process.argv[3].split(','), query = process.argv[4] || '';
(async () => {
  for (const id of ids) {
    const b = await launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
    const p = await b.newPage({ viewport: { width: 960, height: 600 } });
    p.setDefaultTimeout(600000);
    const errs = [];
    p.on('pageerror', e => errs.push('PAGE ' + e.message));
    p.on('console', m => { const t = m.text(); if ((m.type() === 'error' || m.type() === 'warning') && !/GPU stall|ReadPixels|Automatic fallback/.test(t)) errs.push(m.type() + ' ' + t.slice(0, 200)); });
    try {
      await p.goto(`${BASE}/index.html${query}`, { timeout: 300000 }); await sleep(500);
      await p.evaluate(() => { window.FIXEDRES = 1; });
      await p.evaluate(() => document.getElementById('begin').click()); await sleep(1500);
      await p.evaluate(id => {
        ENGINE.busy = false;
        const st = ENGINE.byId(id); st._u = st.update; st._r = st.render; st.update = () => {}; st.render = () => {};
        ENGINE.go(ENGINE.indexOf(id), true);
        window.$st = st;
        window.$step = (sec, dt) => { dt = dt || 0.05; for (let t = 0; t < sec - 1e-6; t += dt) st._u.call(st, ENGINE.env, dt); };
        window.$render = () => st._r.call(st, ENGINE.env);
      }, id);
      await sleep(6000); // asset loads
      const shot = async name => { await p.evaluate(() => { $step(0.05); $render(); }); await sleep(300); await p.evaluate(() => { $render(); }); await p.screenshot({ path: `${DIR}/${id}-${name}.png`, timeout: 600000 }); };
      const film = await p.evaluate(() => { const F = $st.w.filmS; return F ? { n: F.shots ? F.shots.length : -1 } : null; });
      await p.evaluate(() => $step(2.5)); await shot('f0');
      // jump to middle of film
      await p.evaluate(() => { const w = $st.w, F = w.filmS; if (F && F.shots) { const k = Math.floor(F.shots.length / 2); let g = 0; while (w.filmS && w.filmS.i < k && g++ < 4000) $step(0.25, 0.25); $step(1.5); } });
      await shot('f1');
      await p.evaluate(() => { const w = $st.w; let g = 0; while (w.filmS && g++ < 3000) { $step(0.5, 0.1); } if (w.filmS && w.skipFilm) w.skipFilm(); $step(3); });
      await sleep(2500);
      await p.evaluate(() => $step(1)); await shot('play');
      const info = await p.evaluate(() => { const w = $st.w, r = w.renderer.info, q = document.querySelector('.w-quest'); return { calls: r.render.calls, tris: r.render.triangles, film: !!w.filmS, quest: q ? q.textContent.replace(/\s+/g, ' ').trim().slice(0, 70) : 'NO HUD', disc: w.discoveries ? JSON.stringify(w.discoveries()) : '' }; });
      console.log(`${id} | film=${JSON.stringify(film)} | calls=${info.calls} tris=${info.tris} | stillFilm=${info.film} | ${info.quest} | disc=${info.disc} | ${errs.length ? 'ERR ' + [...new Set(errs)].join(' ; ').slice(0, 500) : 'ok'}`);
    } catch (e) { console.log(`${id} | CRASH ${e.message.slice(0, 300)} | ${errs.join(' ; ').slice(0, 400)}`); }
    await b.close();
  }
  console.log('DONE');
})();
