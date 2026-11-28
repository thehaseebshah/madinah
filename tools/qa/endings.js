// Deterministic ending/replay checks. Hira starts at the summit checkpoint;
// Isra is steered along the complete rail using the mouse-look input values.
// Neither check substitutes for a human playthrough of Hira's climb.
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { launch } = require('./browser');
const BASE = process.env.SIRAH_BASE_URL || 'http://localhost:8765';
const dir = process.argv[2] || '/tmp/sirah-endings';
const query = process.argv[3] || '?photo=0&q=low';
mkdirSync(dir, { recursive: true });
(async () => {
  const browser = await launch({ args: ['--enable-webgl', '--ignore-gpu-blocklist', '--mute-audio'] });
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
    page.setDefaultTimeout(180000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`${BASE}/index.html${query}`);
    await page.evaluate(() => {
      window.FIXEDRES = 1;
      // Run simulation deterministically, and render only the checkpoints.
      ENGINE.stages.forEach(s => { s._testUpdate = s.update; s._testRender = s.render; s.update = () => {}; s.render = () => {}; });
      document.getElementById('begin').click();
      window.testEnter = id => {
        ENGINE.busy = false; ENGINE.go(ENGINE.indexOf(id), true);
        ENGINE.cur.w.skipFilm();
      };
      window.testStep = seconds => {
        const s = ENGINE.cur;
        for (let t = 0; t < seconds - 1e-6; t += 0.05) s._testUpdate.call(s, ENGINE.env, 0.05);
      };
    });
    for (let replay = 0; replay < 2; replay++) {
      await page.evaluate(() => {
        testEnter('hira');
        const s = ENGINE.cur, w = s.w;
        // The last shelf, facing the cave: exercise the proximity trigger.
        w.pos.set(-1.5, 0, -157); w.y = s.ground(-1.5, -157);
        s.vel.set(0, 0); s.air = false; s.vy = 0;
        testStep(0.05);
      });
      assert.equal(await page.evaluate(() => ENGINE.cur.phase), 'revelation', `Hira revelation trigger, visit ${replay + 1}`);
      const hira = await page.evaluate(() => {
        testStep(43);
        const s = ENGINE.cur, w = s.w;
        s._testRender.call(s, ENGINE.env);
        return { done: w.activityDone(), title: document.querySelector('.wd-title').textContent,
          verses: s.verseSprites.map(v => v.visible && v.material.opacity > 0.9), finite: w.camera.position.toArray().every(Number.isFinite) };
      });
      assert.equal(hira.done, true); assert(hira.finite); assert(hira.verses.every(Boolean));
      assert.match(hira.title, /first revelation/);
      await page.waitForTimeout(650); // let UI fades and real-time audio callbacks settle
      await page.evaluate(() => ENGINE.cur._testRender.call(ENGINE.cur, ENGINE.env));
      await page.screenshot({ path: `${dir}/hira-ending-${replay + 1}.png`, timeout: 180000 });
      await page.evaluate(() => testStep(9)); // also exercise the post-ending mode
      assert.equal(await page.evaluate(() => ENGINE.cur.phase), 'after');
      console.log(`Hira visit ${replay + 1}: summit trigger, five verses, completion and after-mode passed`);

      await page.evaluate(() => testEnter('isra'));
      assert.equal(await page.evaluate(() => ENGINE.cur._finFrom), null, 'Replay must reset the finale camera anchor');
      const isra = await page.evaluate(() => {
        const s = ENGINE.cur, w = s.w;
        let ticks = 0;
        while (!w.activityDone() && ticks++ < 24000) {
          if (s.phase === 'fly') {
            const ring = s.rings.filter(r => r.rail === s.rail && !r.hit && !r.miss && r.s > s.s && r.k === (s.rail === 'earth' ? -1 : s.heaven)).sort((a, b) => a.s - b.s)[0];
            const gate = s.rail === 'heaven' && s.gates.find(g => !g.passed && g.s > s.s);
            let x = 0, y = 0;
            if (ring && (!gate || ring.s < gate.s)) { x = ring.ox; y = ring.oy; }
            else if (gate && gate.move) { x = Math.cos(gate.disc.rotation.z) * 5.3; y = Math.sin(gate.disc.rotation.z) * 5.3; }
            w.yaw -= (x - s.ox) / 34; w.pitch += (y - s.oy) / 34;
          }
          testStep(0.05);
        }
        s._testRender.call(s, ENGINE.env);
        return { done: w.activityDone(), ticks, gathered: s.gathered, gates: s.gates.map(g => g.passed),
          title: document.querySelector('.wd-title').textContent, earthVisible: s.earthObjs.some(o => o.visible),
          skyVisible: w.skyMesh.visible, finite: w.camera.position.toArray().every(Number.isFinite) };
      });
      assert.equal(isra.done, true, JSON.stringify(isra)); assert(isra.gates.every(Boolean)); assert(isra.finite);
      assert.match(isra.title, /Night Journey/);
      await page.waitForTimeout(650);
      await page.evaluate(() => ENGINE.cur._testRender.call(ENGINE.cur, ENGINE.env));
      await page.screenshot({ path: `${dir}/isra-ending-${replay + 1}.png`, timeout: 180000 });
      assert.equal(isra.earthVisible, false, 'Earth scenery must remain hidden during the finale');
      assert.equal(isra.skyVisible, false, 'The earthly sky must remain hidden during the finale');
      console.log(`Isra visit ${replay + 1}: complete rail, eight gates, ${isra.gathered} rings and finale passed`);
    }
    assert.deepEqual(errors, [], 'Uncaught browser errors');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
