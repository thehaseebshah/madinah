const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { launch } = require('./browser');
const BASE = process.env.SIRAH_BASE_URL || 'http://localhost:8765';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DIR = process.argv[2] || '/tmp/sirah-regression', query = process.argv[3] || '';
const mapsOnly = process.argv.includes('--maps-only');
mkdirSync(DIR, { recursive: true });
(async () => {
  const b = await launch({ args: ['--enable-webgl', '--ignore-gpu-blocklist', '--mute-audio'] });
  try {
    const p = await b.newPage({ viewport: { width: 900, height: 560 } });
    p.setDefaultTimeout(180000);
    const errors = [], missing = [];
    p.on('pageerror', e => errors.push(e.message));
    p.on('console', m => { if (m.type() === 'error' && !/^Failed to load resource/.test(m.text())) errors.push(m.text()); });
    p.on('response', r => { if (r.status() >= 400 && r.url().startsWith(BASE + '/') && !r.url().endsWith('/favicon.ico')) missing.push(`${r.status()} ${r.url()}`); });
    await p.goto(`${BASE}/index.html${query}`);
    const n = await p.evaluate(() => {
      window.FIXEDRES = 1;
      ENGINE.stages.forEach(s => { s._testUpdate = s.update; s._testRender = s.render; s.update = () => {}; s.render = () => {}; });
      document.getElementById('begin').click();
      return ENGINE.stages.length;
    });
    assert.equal(n, 24);
    for (let i = 0; !mapsOnly && i < n; i++) {
      await p.evaluate(i => { ENGINE.busy = false; ENGINE.go(i, true); }, i);
      await sleep(1500); // permit asynchronous photo assets to arrive
      const result = await p.evaluate(() => {
        const s = ENGINE.cur, w = s.w, step = dt => s._testUpdate.call(s, ENGINE.env, dt);
        const shots = w.filmS && w.filmS.shots.length;
        // Advance the actual film, including each shot's callbacks, to gameplay.
        for (let tick = 0; w.filmS && tick < 2000; tick++) step(0.1);
        for (let tick = 0; tick < 20; tick++) step(0.05);
        const info = w.renderer.info;
        // Include scene, shadow and post passes instead of only the last quad.
        info.autoReset = false; info.reset(); s._testRender.call(s, ENGINE.env);
        const render = { ...info.render }; info.autoReset = true;
        return { id: ENGINE.idOf(s), shots, filmEnded: !w.filmS,
          quest: document.querySelector('.w-quest')?.textContent.replace(/\s+/g, ' ').trim(),
          finite: w.camera.position.toArray().every(Number.isFinite), calls: render.calls, triangles: render.triangles };
      });
      assert(result.shots >= 4, `${result.id}: missing film`);
      assert(result.filmEnded && result.finite && result.quest, JSON.stringify(result));
      await p.screenshot({ path: `${DIR}/${String(i).padStart(2, '0')}-${result.id}.png`, timeout: 180000 });
      console.log(JSON.stringify(result));
    }
    for (const world of ['makkah', 'madinah']) {
      await p.evaluate(world => { ENGINE.busy = false; ENGINE.showMap(world); }, world);
      // Map transitions are asynchronous; the previous city's pins can still
      // exist until the veil closes and the new relief has been built.
      await p.waitForFunction(expected => document.querySelectorAll('#atlas-pins .atlas-pin').length === expected, world === 'makkah' ? 10 : 14);
      const count = await p.locator('#atlas-pins .atlas-pin').count();
      assert.equal(count, world === 'makkah' ? 10 : 14);
      await p.screenshot({ path: `${DIR}/map-${world}.png`, timeout: 180000 });
      console.log(`${world}: ${count} pins`);
    }
    assert.deepEqual([...new Set(missing)], [], 'Missing local resources');
    assert.deepEqual([...new Set(errors)], [], 'Browser errors');
    console.log(`PASS: ${mapsOnly ? 'both maps have the expected pins' : 'all 24 films reach gameplay; both maps have the expected pins'}; no browser errors or missing local assets.`);
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
