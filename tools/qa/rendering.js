const assert=require('node:assert/strict');const {launch}=require('./browser');
(async()=>{const browser=await launch({args:['--enable-webgl','--ignore-gpu-blocklist','--mute-audio']});try{
 const p=await browser.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto((process.env.SIRAH_BASE_URL||'http://localhost:8765')+'/index.html?photo=0');
 const result=await p.evaluate(async()=>{
  SND.init();const w=WORLD.create({w:640,h:360,dpr:1,stage:{id:'fixture'},bus:SND.bus({}),canvas3d(){const c=document.createElement('canvas');document.getElementById('host').append(c);return c;}});
  let samples=0;const terrain=SCAPE.terrain(w,{size:100,seg:100,height:(x,z)=>{samples++;return Math.sin(x*.1)*Math.cos(z*.1)}});
  const expected=101*101;
  const heights=[[-12.3,4.9],[0,0],[23.7,-17.2]].map(([x,z])=>terrain.ground(x,z));
  w.quality=1;const detailed=SCAPE.terrain(w,{size:100,seg:100,height:(x,z)=>Math.sin(x*.1)*Math.cos(z*.1)});
  const stable=heights.every((y,i)=>Math.abs(y-detailed.ground(...[[-12.3,4.9],[0,0],[23.7,-17.2]][i]))<1e-6);
  const a=PHOTO.texture(w,'marble_01','diff',{rep:[1,1]}),b=PHOTO.texture(w,'marble_01','diff',{rep:[1,1]}),c=PHOTO.texture(w,'marble_01','diff',{rep:[2,2]});
  const oldModel=PHOTO.model,oldEnabled=PHOTO.enabled;
  PHOTO.enabled=true;PHOTO.model=async()=>({variants:[[{geo:new THREE.BoxGeometry(2,4,2),mat:new THREE.MeshStandardMaterial(),uniform:true,cast:true}]]});
  const scatter=SCAPE.scatter(w,{kind:'model',model:'fixture',n:200,exact:true,area:[-600,-600,600,600],scale:[1,2],seed:42});await scatter.ready;
  let covered=true,total=0;const matrix=new THREE.Matrix4(),corner=new THREE.Vector3();
  for(const mesh of scatter.meshes){total+=mesh.count;for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,matrix);for(const x of [-1,1])for(const y of [-2,2])for(const z of [-1,1]){corner.set(x,y,z).applyMatrix4(matrix);if(!mesh.geometry.boundingSphere.containsPoint(corner))covered=false;}}}
  // Shadow-camera culling is independent of a rendering batch's source bounds.
  const bounded=scatter.meshes.every(m=>m.frustumCulled&&m.userData.scatterBounds);
  const originalNow=performance.now.bind(performance);let clock=100;performance.now=()=>clock;w.renderer.render=()=>{};
  for(let i=0;i<12;i++){clock+=110;w.render();}
  const adapted=w.renderer.getPixelRatio();performance.now=originalNow;
  w.dispose();const count=w.scene.children.length;
  const late=SCAPE.scatter(w,{kind:'model',model:'fixture',n:2,area:[0,0,2,2],scale:[1,1]});await late.ready;
  PHOTO.model=oldModel;PHOTO.enabled=oldEnabled;
  return {samples,expected,stable,cacheShared:a===b,repeatIndependent:a!==c,total,batches:scatter.meshes.length,covered,bounded,adapted,lateAdded:w.scene.children.length!==count};
 });
 assert.equal(result.samples,result.expected,JSON.stringify(result));assert(result.stable);assert(result.cacheShared&&result.repeatIndependent);
 assert.equal(result.total,200);assert(result.batches>1&&result.covered&&result.bounded);assert(result.adapted<1);assert.equal(result.lateAdded,false);assert.deepEqual(errors,[]);
 console.log('PASS:',JSON.stringify(result));
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
