const assert = require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const {launch}=require('./browser');
const base=process.env.SIRAH_BASE_URL||'http://localhost:8765';
const dir=process.argv[2]||'/tmp/sirah-visit';mkdirSync(dir,{recursive:true});
(async()=>{const browser=await launch({args:['--enable-webgl','--ignore-gpu-blocklist','--mute-audio']});
try{
 const page=await browser.newPage({viewport:{width:960,height:650},reducedMotion:'reduce'});page.setDefaultTimeout(180000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/index.html');
 // The flow test runs the normal simulation, then renders only its visual
 // checkpoints. The all-station and performance checks cover continuous GL work.
 await page.evaluate(()=>ENGINE.stages.forEach(s=>{s.render=()=>{}}));
 assert.equal(await page.locator('#resume-visit').isVisible(),false);
 await page.locator('[data-visit-options]').first().click();
 await page.locator('#visit-quality').selectOption('smooth');await page.locator('#visit-apply').click();
 await page.waitForFunction(()=>!EXPERIENCE.isOpen);
 await page.locator('#begin').click();
 await page.waitForFunction(()=>ENGINE.cur?.w?.filmS);
 assert.equal(await page.evaluate(()=>ENGINE.cur.w.profile.name),'smooth');
 assert.equal(await page.evaluate(()=>ENGINE.cur.w._shadow.light.shadow.mapSize.x),512);
 await page.locator('.w-skip').click();await page.waitForFunction(()=>!ENGINE.cur.w.filmS);
 await page.locator('#hud [data-visit-options]').click();
 await page.waitForFunction(()=>EXPERIENCE.isOpen);
 const paused=await page.evaluate(()=>ENGINE.cur.w.time);await page.waitForTimeout(400);
 assert.equal(await page.evaluate(()=>ENGINE.cur.w.time),paused,'Options must pause activity timers');
 await page.locator('#visit-voice').selectOption('ar');await page.locator('#visit-apply').click();
 await page.waitForFunction(()=>!EXPERIENCE.isOpen);
 assert.equal(await page.evaluate(()=>NARRATOR.lang),'ar');
 await page.evaluate(()=>{ENGINE.busy=false;ENGINE.go(ENGINE.indexOf('hira'),true);});
 await page.evaluate(()=>{ENGINE.cur.w.skipFilm();ENGINE.busy=false;ENGINE.go(ENGINE.indexOf('kabah'),true);});
 assert.equal(await page.evaluate(()=>!!ENGINE.cur.w.filmS),false,'A repeat visit skips its seen entrance');
 await page.locator('#hud [data-visit-options]').click();
 await page.locator('#visit-replay').click();await page.waitForFunction(()=>!!ENGINE.cur?.w?.filmS);
 await page.locator('.w-skip').click();
 await page.reload();await page.evaluate(()=>ENGINE.stages.forEach(s=>{s.render=()=>{}}));assert.equal(await page.locator('#resume-visit').isVisible(),true);
 assert.match(await page.locator('#resume-title').innerText(),/Ka/);
 assert.equal(await page.evaluate(()=>EXPERIENCE.settings.quality),'smooth');
 assert.equal(await page.evaluate(()=>NARRATOR.lang),'ar');
 await page.screenshot({path:dir+'/return-visit.png'});
 await page.locator('[data-visit-options]').first().click();
 await page.screenshot({path:dir+'/options-desktop.png'});
 await page.setViewportSize({width:390,height:844});
 const mobile=await page.locator('#visit-options').boundingBox();assert(mobile.x>=0&&mobile.x+mobile.width<=390);
 await page.screenshot({path:dir+'/options-mobile.png'});
 await page.locator('#visit-options .options-close').click();
 await page.screenshot({path:dir+'/return-mobile.png'});
 await page.locator('#resume-visit').click();await page.waitForFunction(()=>!!ENGINE.cur?.w&&!ENGINE.cur.w.filmS);
 assert.equal(await page.evaluate(()=>ENGINE.cur.id),'kabah');
 await page.locator('#btn-sources').click();
 await page.waitForFunction(()=>SOURCES.isOpen);
 const reading=await page.evaluate(()=>ENGINE.cur.w.time);await page.waitForTimeout(400);
 assert.equal(await page.evaluate(()=>ENGINE.cur.w.time),reading,'Reading sources must pause the activity');
 await page.locator('#src-close').click();
 await page.evaluate(()=>{ENGINE.cur.render=()=>{};NARRATOR.stop();ENGINE.cur.w.render();});
 const bounds=await page.evaluate(()=>[...document.querySelectorAll('.hud-tools button')].filter(b=>getComputedStyle(b).display!=='none').map(b=>{const r=b.getBoundingClientRect();return {left:r.left,right:r.right}}));
 assert(bounds.every(r=>r.left>=0&&r.right<=390),'Mobile tools must fit the viewport');
 assert(await page.evaluate(()=>document.getElementById('progress').getBoundingClientRect().bottom<=document.querySelector('.w-quest').getBoundingClientRect().top),'Mobile progress and activity must not overlap');
 await page.screenshot({path:dir+'/gameplay-mobile.png'});
 await page.locator('#btn-map').click();await page.waitForFunction(()=>document.querySelectorAll('#atlas-pins .atlas-pin').length===10);
 await page.locator('#atlas-switch').click();await page.waitForFunction(()=>document.querySelectorAll('#atlas-pins .atlas-pin').length===14);
 await page.locator('.atlas-item[data-id=domes]').click();
 assert.match(await page.locator('#ac-num').innerText(),/Guide the light/i);
 await page.screenshot({path:dir+'/map-mobile.png'});
 assert.deepEqual(errors,[]);
 console.log('PASS: Smooth selection, 512px shadows, explicit skip, paused options/sources, remembered voice, first-visit films, replay, resume and mobile dialog.');
 await page.close();
 // Drive the real engine frame loop at a lower display rate. Each physics step
 // remains <=50ms while simulated time keeps up with elapsed time.
 const clock=await browser.newPage();await clock.addInitScript(()=>{window.testRafs=[];window.requestAnimationFrame=fn=>(testRafs.push(fn),testRafs.length);});
 await clock.goto(base+'/index.html');
 const result=await clock.evaluate(()=>{
   let simulated=0,maxStep=0;ENGINE.boot();ENGINE.cur={update:(e,dt)=>{simulated+=dt;maxStep=Math.max(maxStep,dt)},render:()=>{}};ENGINE.env={time:0};
   const start=performance.now();let now=start;
   const tick=()=>{const callbacks=testRafs;testRafs=[];callbacks.forEach(fn=>fn(now));};tick();
   for(let i=0;i<30;i++){now+=1000/15;tick();}
   const active=simulated;EXPERIENCE.isOpen=true;
   for(let i=0;i<5;i++){now+=1000/15;tick();}
   return {active,maxStep,paused:simulated===active};
 });
 assert(Math.abs(result.active-2)<.001,JSON.stringify(result));assert(result.maxStep<=.05);assert(result.paused);
 console.log('PASS: 15fps advances two seconds in two seconds using bounded physics steps; pause advances none.');
 await clock.close();
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
