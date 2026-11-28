// Random-input soak: skip the film, then play 120 simulated seconds with random keys, clicks and drags.
const { launch } = require('./browser');
const BASE = process.env.SIRAH_BASE_URL || 'http://localhost:8765';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ids = process.argv[2].split(','), query = process.argv[3] || '';
(async () => {
  for (const id of ids) {
    const b = await launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--mute-audio'] });
    const p = await b.newPage({ viewport: { width: 960, height: 600 } });
    p.setDefaultTimeout(600000);
    const errs = [];
    p.on('pageerror', e => errs.push('PAGE ' + e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' | ').replace(/http:\/\/localhost:\d+\//g, '')));
    p.on('console', m => { const t = m.text(); if (m.type() === 'error' && !/GPU stall|ReadPixels|404/.test(t)) errs.push('console ' + t.slice(0, 200)); });
    try {
      await p.goto(`${BASE}/index.html${query}`, { timeout: 300000 }); await sleep(400);
      await p.evaluate(() => { window.FIXEDRES = 1; window.NOPOST = 1; });
      await p.evaluate(() => document.getElementById('begin').click()); await sleep(1200);
      await p.evaluate(id => {
        ENGINE.busy = false;
        const st = ENGINE.byId(id); st._u = st.update; st._r = st.render; st.update = () => {}; st.render = () => {};
        ENGINE.go(ENGINE.indexOf(id), true); window.$st = st;
      }, id);
      await sleep(5000);
      const res = await p.evaluate(() => {
        const st = $st, w = st.w, env = ENGINE.env, cv = w.renderer.domElement; let seed = 12345;
        const R = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
        const step = (sec, dt) => { for (let t = 0; t < sec; t += dt) st._u.call(st, env, dt); };
        let g = 0; while (w.filmS && g++ < 4000) step(0.5, 0.1); if (w.filmS && w.skipFilm) w.skipFilm(); step(2, 0.05);
        const keys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyE', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyQ', 'KeyF', 'KeyJ', 'KeyR', 'KeyV', 'KeyC', 'KeyZ', 'KeyH', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'ShiftLeft', 'KeyK'];
        const keyName = c => c.startsWith('Key') ? c.slice(3).toLowerCase() : c.startsWith('Digit') ? c.slice(5) : c === 'Space' ? ' ' : c === 'ShiftLeft' ? 'Shift' : c;
        const down = new Set(); let thrown = null, n = 0;
        const fire = (type, code) => { const ev = new KeyboardEvent(type, { code, key: keyName(code), bubbles: true, cancelable: true }); (document.activeElement || document.body).dispatchEvent(ev); };
        const ptr = (type, x, y, btn) => { const o = { clientX: x, clientY: y, button: btn || 0, buttons: type === 'pointerup' ? 0 : 1, pointerId: 1, pointerType: 'mouse', isPrimary: true, bubbles: true, cancelable: true };
          const tgt = document.elementFromPoint(x, y) || cv; tgt.dispatchEvent(new PointerEvent(type, o)); tgt.dispatchEvent(new MouseEvent(type.replace('pointer', 'mouse'), o)); if (type === 'pointerup') tgt.dispatchEvent(new MouseEvent('click', o)); };
        try {
          for (let t = 0; t < 120; t += 0.25) {
            const a = R();
            if (a < 0.45) { const k = keys[Math.floor(R() * keys.length)]; if (down.has(k)) { fire('keyup', k); down.delete(k); } else { fire('keydown', k); down.add(k); } }
            else if (a < 0.7) { const x = 120 + R() * 720, y = 110 + R() * 380; ptr('pointerdown', x, y); ptr('pointermove', x + (R() - 0.5) * 200, y + (R() - 0.5) * 120); step(0.1, 0.05); ptr('pointerup', x, y); }
            else if (a < 0.78) { const x = 120 + R() * 720, y = 110 + R() * 380; ptr('pointerdown', x, y, 2); ptr('pointerup', x, y, 2); }
            if (down.size > 3) { const k = [...down][0]; fire('keyup', k); down.delete(k); }
            step(0.25, 0.05); n++;
            if (n % 40 === 0) st._r.call(st, env);
          }
        } catch (e) { thrown = e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 4).join(' | ').replace(/http:\/\/localhost:\d+\//g, ''); }
        const q = document.querySelector('.w-quest');
        return { thrown, n, done: w.activityDone ? w.activityDone() : null, quest: q ? q.textContent.replace(/\s+/g, ' ').trim().slice(0, 90) : '' };
      });
      console.log(`${id} | steps=${res.n} done=${res.done} | ${res.quest} | ${res.thrown ? 'THROWN ' + res.thrown : 'no throw'} | ${errs.length ? 'ERR ' + [...new Set(errs)].join(' ;; ').slice(0, 700) : 'ok'}`);
    } catch (e) { console.log(`${id} | CRASH ${e.message.slice(0, 300)} | ${errs.join(' ; ').slice(0, 400)}`); }
    await b.close();
  }
  console.log('DONE');
})();
