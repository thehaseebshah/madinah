// Fixed camera/render workload. Timing is host-specific; counts are comparable.
const {launch}=require('./browser');
const {writeFileSync,mkdirSync}=require('node:fs');
const out=process.argv[2]||'/tmp/sirah-performance.json',query=process.argv[3]||'';
const base=process.env.SIRAH_BASE_URL||'http://localhost:8765';
(async()=>{const browser=await launch({args:['--enable-webgl','--ignore-gpu-blocklist','--mute-audio']});const results=[];
try{for(const id of ['kabah','hira','domes']){
 const page=await browser.newPage({viewport:{width:960,height:600}});page.setDefaultTimeout(180000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/index.html'+query);
 const buildMs=await page.evaluate(id=>{window.FIXEDRES=1;ENGINE.stages.forEach(s=>{s._perfUpdate=s.update;s.update=()=>{};s.render=()=>{}});SND.init();ENGINE.boot();const t=performance.now();ENGINE.start(ENGINE.indexOf(id));ENGINE.cur.w.skipFilm();for(let i=0;i<20;i++)ENGINE.cur._perfUpdate.call(ENGINE.cur,ENGINE.env,.05);return performance.now()-t},id);
 await page.waitForTimeout(3000);
 const result=await page.evaluate(()=>{const s=ENGINE.cur,w=s.w,r=w.renderer,gl=r.getContext(),info=r.info;
  w.render();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4)); // warm shaders and texture uploads
  const times=[];let calls=0,triangles=0;
  for(let i=0;i<5;i++){ info.autoReset=false;info.reset();const t=performance.now();r.shadowMap.needsUpdate=true;w.render();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));times.push(performance.now()-t);calls=info.render.calls;triangles=info.render.triangles;info.autoReset=true;}
  times.sort((a,b)=>a-b);const ext=gl.getExtension('WEBGL_debug_renderer_info');let sceneTriangles=0,instances=0;
  w.scene.traverse(o=>{if(o.isMesh){const n=o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count;sceneTriangles+=n/3*(o.isInstancedMesh?o.count:1);if(o.isInstancedMesh)instances+=o.count}});
  return {id:s.id,quality:w.quality,pixelRatio:r.getPixelRatio(),shadowSize:w._shadow?.light.shadow.mapSize.x,medianRenderMs:Math.round(times[2]),calls,triangles,sceneTriangles:Math.round(sceneTriangles),instances,textures:info.memory.textures,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)};
 });result.buildMs=Math.round(buildMs);result.errors=errors;results.push(result);console.log(JSON.stringify(result));await page.close();
}writeFileSync(out,JSON.stringify(results,null,2)+'\n');}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
