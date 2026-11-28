const { chromium } = require('playwright');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DIR = process.argv[2];
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'] });
 const p = await b.newPage({ viewport: { width: 900, height: 560 } });
 const errs = []; p.on('pageerror', e => errs.push('PAGE ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
 await p.goto('http://localhost:8765/index.html'); await sleep(400); await p.click('#begin'); await sleep(2500);
 const n = await p.evaluate(() => ENGINE.stages.length);
 const out = ['stations: ' + n];
 for (let i = 0; i < n; i++) {
   const before = errs.length;
   await p.evaluate(i => { ENGINE.busy = false; ENGINE.go(i, true); }, i); await sleep(5000);
   const r = await p.evaluate(() => { const c = ENGINE.cur, w = c.w; const q = document.querySelector('.w-quest');
     return { id: ENGINE.idOf(c), t: c.title, num: document.getElementById('sid-num').textContent,
       quest: q ? q.textContent.replace(/\s+/g,' ').trim().slice(0,60) : 'NO HUD', cine: !!document.querySelector('.w-layer.cine'),
       narr: true }; });
   out.push(`${i} ${r.id} | ${r.t} | ${r.num} | cine=${r.cine} | ${r.quest}${errs.length > before ? ' | ERR ' + errs.slice(before).join(' ; ').slice(0,200) : ''}`);
   await p.screenshot({ path: `${DIR}/${String(i).padStart(2,'0')}-${r.id}.png` });
 }
 // atlas pins
 for (const wd of ['makkah','madinah']) { await p.evaluate(wd => ENGINE.showMap(wd), wd); await sleep(3500);
   out.push(wd + ' pins: ' + await p.evaluate(() => document.querySelectorAll('#atlas .pin, #atlas [data-id]').length));
   await p.screenshot({ path: `${DIR}/map-${wd}.png` }); }
 console.log(out.join('\n')); console.log('ERRORS:', errs.length ? [...new Set(errs)].slice(0, 15).join('\n') : 'none');
 await b.close(); })();
