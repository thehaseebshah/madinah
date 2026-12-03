// Deterministic regressions for delayed media and speech fallback ownership.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
function fixture() {
  const timers = [], audios = [], spoken = [], pending = [];
  class Audio {
    constructor() { this.listeners = {}; this.paused = true; this.readyState = 0; this.duration = 30; this.currentTime = 0; audios.push(this); }
    addEventListener(name, fn) { this.listeners[name] = fn; }
    emit(name) { this.listeners[name]?.(); }
    play() { this.paused = false; return new Promise(resolve => pending.push(resolve)); }
    pause() { this.paused = true; }
    removeAttribute(name) { delete this[name]; }
    load() {}
  }
  const synth = {getVoices:()=>[], addEventListener(){}, cancel(){spoken.length=0;}, speak(u){spoken.push(u);}};
  const context = {Audio, SpeechSynthesisUtterance:class {constructor(text){this.text=text;}}, localStorage:{getItem(){return null;}}, document:{getElementById(){return null;}}, setTimeout(fn){timers.push(fn);return timers.length;}, clearTimeout(){}, requestAnimationFrame(){}, speechSynthesis:synth};
  context.window = context;
  vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../../js/core/narration.js'),'utf8'), context);
  return {n:context.NARRATOR, audios, spoken, pending, timers};
}
(async()=>{
  { const f=fixture(); f.n.play('hira'); f.timers.shift()();
    assert.equal(f.spoken.length,1,'A slow recording uses one device voice');
    const a=f.audios[0]; a.readyState=1; a.emit('loadedmetadata'); await Promise.resolve();
    assert(a.paused,'A recording arriving after fallback must remain silent');
    assert.equal(f.pending.length,0,'Late metadata must not start the recording');
  }
  { const f=fixture(); f.n.play('hira'); const a=f.audios[0];a.readyState=1;a.emit('loadedmetadata');
    f.n.stop();f.pending.shift()();await Promise.resolve();
    assert(a.paused,'Stopping cancels a recording whose play promise is pending');
    assert.equal(f.n.audio,null);assert.equal(f.n.speaking,false);
  }
  { const f=fixture(); f.n.play('hira');const old=f.audios[0];f.n.play('safa');
    old.readyState=1;old.emit('loadedmetadata');assert(old.paused,'A previous station cannot start later');
    const current=f.audios[1];current.readyState=1;current.emit('loadedmetadata');current.emit('loadedmetadata');
    assert.equal(f.pending.length,1,'Metadata may start the recording only once');
    f.pending.shift()();await Promise.resolve();assert.equal(f.n.audio,current);assert(f.n.speaking);
    current.emit('error');assert(current.paused,'Playback failure silences media before speaking');assert.equal(f.spoken.length,1);
    current.emit('ended');assert(f.n.speaking,'An abandoned recording cannot clear device narration');
    f.n.stop();assert.equal(f.spoken.length,0);
  }
  console.log('Narration ownership: 3 regression scenarios passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
