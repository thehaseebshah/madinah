// Project regression for quiet guidance, discovery persistence and atmosphere cost.
const assert=require('node:assert/strict');const {launch}=require('./browser');
const base=process.env.SIRAH_BASE_URL||'http://localhost:8765';
(async()=>{const browser=await launch({args:['--enable-webgl','--ignore-gpu-blocklist','--mute-audio']});try{
 const page=await browser.newPage({viewport:{width:960,height:650}});page.setDefaultTimeout(180000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/index.html?photo=0&q=low');
 const initial=await page.evaluate(()=>{
  document.getElementById('intro').classList.add('gone');
  ENGINE.stages.forEach(s=>{s._immUpdate=s.update;s.render=()=>{};s.update=()=>{}});SND.init();NARRATOR.lang='off';ENGINE.boot();ENGINE.start(ENGINE.indexOf('kabah'));
  const s=ENGINE.cur,w=s.w;w.skipFilm();
  for(let i=0;i<240;i++)s._immUpdate.call(s,ENGINE.env,.05);w.immersion.update();
  return {quiet:document.body.classList.contains('immersion-quiet'),reveal:document.body.classList.contains('immersion-reveal'),points:w.immersion.pointCount,discovered:w.discoveries()};
 });
 assert(initial.quiet&&!initial.reveal);assert.equal(initial.points,24);
 const parallax=await page.evaluate(()=>{const w=ENGINE.cur.w,st=w.immersion;st.drift();const a=Array.from(st.points.geometry.attributes.position.array);w.camera.position.x+=1;st.drift();const b=st.points.geometry.attributes.position.array;const movement=[];for(let i=0;i<st.pointCount;i++)movement.push(Math.abs(a[i*3]-b[i*3]));movement.sort((a,b)=>a-b);return movement[Math.floor(movement.length/2)];});assert(parallax<.001,'Walking passes world-space dust instead of carrying it with the camera');
 await page.locator('.w-guides').click();assert(await page.evaluate(()=>ENGINE.cur.w.immersion.revealUntil>ENGINE.cur.w.time));
 await page.evaluate(()=>{ENGINE.cur.w.immersion.revealUntil=0;document.body.classList.remove('immersion-reveal');});await page.keyboard.press('g');assert(await page.evaluate(()=>document.body.classList.contains('immersion-reveal')));
 const spatial=await page.evaluate(()=>{
  const w=ENGINE.cur.w,places=w.discoveryPlaces,place=places[1],sing=SND.sing,calls=[];w.discoveryPlaces=[place];SND.sing=(bus,f,o)=>calls.push(o.pan);NARRATOR.speaking=false;
  const aim=x=>{w.camera.position.set(place.it.pos.x+x,place.it.pos.y,place.it.pos.z);w.camera.lookAt(w.camera.position.x,w.camera.position.y,w.camera.position.z-1);w.immersion.nextSound=0;w.immersion.update();};
  aim(-4);aim(4);NARRATOR.speaking=true;aim(-4);NARRATOR.speaking=false;
  w.camera.position.y=w.ground(w.camera.position.x,w.camera.position.z)+30;w.immersion.update();const aerialHidden=!w.immersion.points.visible;
  SND.sing=sing;w.discoveryPlaces=places;return {calls,aerialHidden};
 });
 assert(spatial.calls[0]>.9&&spatial.calls[1]<-.9&&spatial.calls.length===2,'Discovery sound follows bearing and yields to narration');assert(spatial.aerialHidden);
 const found=await page.evaluate(()=>{
  const w=ENGINE.cur.w,place=w.discoveryPlaces[0];place.it.onUse();place.it.onUse();
  return {count:IMMERSION.notes.length,found:w.discoveries().found,title:place.d.title,text:IMMERSION.notes[0].text,cardSaved:w.ui.card.dataset.discovery};
 });
 assert.equal(found.count,1);assert.equal(found.found,1);assert.equal(found.cardSaved,'true');assert(!/<[^>]*>/.test(found.text));
 const complete=await page.evaluate(()=>{const w=ENGINE.cur.w;w.env.complete();w.immersion.revealUntil=0;w.immersion.update();return {complete:document.body.classList.contains('immersion-complete'),nav:getComputedStyle(document.querySelector('.hud-bottom .nav')).visibility};});assert(complete.complete&&complete.nav==='visible','Completed visits retain navigation');
 await page.evaluate(()=>{ENGINE.cur.update=ENGINE.cur._immUpdate;window.testAudio={paused:false,played:0,pause(){this.paused=true},play(){this.paused=false;this.played++;return Promise.resolve()}};NARRATOR.audio=testAudio;});
 await page.locator('#hud [data-fieldnotes]').click();assert.equal(await page.locator('#field-notes').isVisible(),true);assert.equal(await page.locator('.field-note h3').innerText(),found.title);
 const pauseTime=await page.evaluate(()=>ENGINE.cur.w.time);await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>ENGINE.cur.w.time),pauseTime);
 await page.locator('.field-note .sources-btn').click();await page.waitForFunction(()=>SOURCES.isOpen&&!IMMERSION.isReading);await page.locator('#src-close').click();
 assert.equal(await page.evaluate(()=>testAudio.played),1,'The spoken guide resumes after following a note to its sources');
 const restored=await page.evaluate(()=>{
  ENGINE.busy=false;ENGINE.go(ENGINE.indexOf('hira'),true);ENGINE.busy=false;ENGINE.go(ENGINE.indexOf('kabah'),true);
  const w=ENGINE.cur.w;w.skipFilm();const found=w.discoveryPlaces[0].it;
  return {found:w.discoveries().found,done:found.done,notes:IMMERSION.notes.length,mood:w.immersion.mood,points:w.immersion.pointCount};
 });
 assert.equal(restored.found,1);assert(restored.done);assert.equal(restored.notes,1);assert.equal(restored.mood,'desert');
 await page.evaluate(()=>{ENGINE.busy=false;ENGINE.go(ENGINE.indexOf('railway'),true);ENGINE.cur.w.skipFilm();});await page.keyboard.down('h');assert(await page.evaluate(()=>ENGINE.cur.w.keys.has('h')),'Train whistle keeps H');await page.keyboard.up('h');
 await page.reload();assert.equal(await page.evaluate(()=>IMMERSION.notes.length),1);
 await page.locator('[data-fieldnotes]').first().click();assert.equal(await page.locator('.field-note').count(),1);await page.locator('#field-notes .options-close').click();
 await page.locator('[data-visit-options]').first().click();await page.locator('#visit-guides').selectOption('visible');await page.locator('#visit-apply').click();await page.waitForFunction(()=>!EXPERIENCE.isOpen);assert.equal(await page.evaluate(()=>EXPERIENCE.settings.immersive),false);
 await page.setViewportSize({width:390,height:844});await page.locator('[data-fieldnotes]').first().click();
 const bounds=await page.locator('#field-notes').boundingBox();assert(bounds.x>=0&&bounds.x+bounds.width<=390);await page.keyboard.press('Escape');await page.waitForFunction(()=>!IMMERSION.isReading);
 assert.deepEqual(errors,[]);await page.close();
 const reduced=await browser.newPage({reducedMotion:'reduce'});await reduced.goto(base+'/index.html?photo=0&q=low');
 const count=await reduced.evaluate(()=>{ENGINE.stages.forEach(s=>{s.update=()=>{};s.render=()=>{}});SND.init();ENGINE.start(ENGINE.indexOf('domes'));return ENGINE.cur.w.immersion.pointCount;});assert.equal(count,0);
 console.log('PASS: quiet guidance/reveal, 24-point Smooth budget, duplicate-safe notes, restored discoveries, reload, sources, mobile dialog, always-visible preference and reduced motion.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
