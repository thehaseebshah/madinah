/* Quiet guidance, remembered discoveries and a light layer of atmosphere.
   No new historical text: field notes copy the station's existing discoveries. */
(function () {
  'use strict';
  const T = THREE, KEY = 'sirah.fieldnotes';
  const read = () => { try { const value = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(value) ? value.filter(n => n && typeof n.key === 'string' && typeof n.station === 'string' && typeof n.title === 'string').slice(-256) : []; } catch (_) { return []; } };
  const notes = read();
  const M = window.IMMERSION = { isReading: false, notes };
  const plain = html => { const div = document.createElement('div'); div.innerHTML = (html || '').replace(/<br\s*\/?\s*>/gi, ' '); return (div.textContent || '').replace(/\s+/g, ' ').trim(); };
  M.has = (station, key) => notes.some(n => n.station === station && n.key === key);
  M.remember = (station, key, discovery) => {
    const entry = { station, key, title: discovery.title, text: plain(discovery.text), ar: discovery.ar || '' };
    const index = notes.findIndex(n => n.station === station && n.key === key);
    if (index >= 0) { if (JSON.stringify(notes[index]) === JSON.stringify(entry)) return; notes[index] = entry; }
    else notes.push(entry);
    try { localStorage.setItem(KEY, JSON.stringify(notes)); } catch (_) {}
    updateBadges();
  };
  function updateBadges() {
    document.querySelectorAll('[data-fieldnotes]').forEach(button => {
      button.setAttribute('aria-label', `Open field notes · ${notes.length} places remembered`);
      button.title = `Field notes · ${notes.length} places`;
    });
  }
  const notebook = document.createElement('dialog');
  notebook.className = 'field-notes'; notebook.id = 'field-notes'; notebook.setAttribute('aria-labelledby', 'field-notes-title');
  notebook.innerHTML = '<div class="notes-heading"><div><p class="eyebrow">Places to carry with you</p><h2 id="field-notes-title">Your field notes</h2></div><button type="button" class="options-close" aria-label="Close field notes">×</button></div><p class="notes-intro"></p><div class="notes-list"></div>';
  document.body.appendChild(notebook);
  let resumeAudio = null, sourceAudio = null;
  document.addEventListener('sirah:sources-closed', () => {
    if (sourceAudio && sourceAudio === window.NARRATOR?.audio) sourceAudio.play().catch(() => {});
    sourceAudio = null;
  });
  M.openNotes = () => {
    if (M.isReading) return;
    M.isReading = true;
    window.ENGINE?.cur?.blur?.();
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (_) {}
    resumeAudio = window.NARRATOR?.audio && !NARRATOR.audio.paused ? NARRATOR.audio : null;
    resumeAudio?.pause();
    const list = notebook.querySelector('.notes-list'); list.replaceChildren();
    notebook.querySelector('.notes-intro').textContent = notes.length ? `${notes.length} places remembered on this device. Their words and sources are here whenever you return.` : 'Small lights mark places to look closer. Find one and its story will stay here, ready to revisit.';
    [...notes].reverse().forEach(note => {
      const station = window.ENGINE?.byId(note.station); if (!station) return;
      const article = document.createElement('article'); article.className = 'field-note';
      const place = document.createElement('p'); place.className = 'note-place'; place.textContent = station.title;
      const title = document.createElement('h3'); title.textContent = note.title;
      const text = document.createElement('p'); text.textContent = typeof note.text === 'string' ? note.text : '';
      article.append(place, title, text);
      if (typeof note.ar === 'string' && note.ar) { const ar = document.createElement('p'); ar.className = 'note-ar'; ar.lang = 'ar'; ar.dir = 'rtl'; ar.textContent = note.ar; article.append(ar); }
      const source = document.createElement('button'); source.type = 'button'; source.className = 'sources-btn'; source.textContent = 'Sources and authenticity';
      source.addEventListener('click', () => { sourceAudio = resumeAudio; resumeAudio = null; notebook.close(); window.SOURCES?.open(note.station, station.title); });
      article.append(source); list.append(article);
    });
    notebook.showModal();
  };
  notebook.querySelector('.options-close').addEventListener('click', () => notebook.close());
  notebook.addEventListener('close', () => {
    M.isReading = false;
    if (resumeAudio && resumeAudio === window.NARRATOR?.audio) resumeAudio.play().catch(() => {});
    resumeAudio = null;
  });
  document.querySelectorAll('[data-fieldnotes]').forEach(button => button.addEventListener('click', M.openNotes));
  updateBadges();

  const moods = {
    night: { color: 0xc6d8ff, drift: 0.12, root: 146.83 },
    dawn: { color: 0xffddb0, drift: 0.24, root: 164.81 },
    garden: { color: 0xdce8bd, drift: 0.18, root: 130.81 },
    hall: { color: 0xffe4b2, drift: 0.07, root: 196 },
    desert: { color: 0xeac99b, drift: 0.35, root: 146.83 },
  };
  const kind = id => ['hira','boycott','aqabah','thawr','hijrah','lanes','isra'].includes(id) ? 'night' : ['well','palms','aqiq','quba'].includes(id) ? 'garden' : ['domes','rawdah','palm-mosque'].includes(id) ? 'hall' : ['safa','badr'].includes(id) ? 'dawn' : 'desert';
  M.quiet = () => window.EXPERIENCE?.settings.immersive !== false;
  M.attach = w => {
    const id = w.env.stage.id, mood = moods[kind(id)];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const state = w.immersion = { revealUntil: 0, nextSound: 4, lastUpdate: -1, points: null, pointCount: 0, reduced, mood: kind(id) };
    state.reveal = (seconds = 10) => { if (w.dead) return; state.revealUntil = Math.max(state.revealUntil, w.time + seconds); document.body.classList.add('immersion-reveal'); };
    state.reveal(10);
    const guide = document.createElement('button'); guide.type = 'button'; guide.className = 'w-guides'; guide.textContent = 'Show guides'; guide.title = 'Show guides (G)';
    guide.addEventListener('click', () => state.reveal(14)); w.ui.layer.appendChild(guide);
    let previousReveal = null;
    const count = w.profile.name === 'smooth' ? 24 : w.profile.name === 'detail' ? 72 : 44;
    if (!reduced && !['isra','aqiq'].includes(id)) {
      const random = U.seeded(1618 + id.length), data = new Float32Array(count * 3);
      const motion = Array.from({ length: count }, () => ({ x: (random() - .5) * 30, y: random() * 7, z: (random() - .5) * 30, phase: random() * Math.PI * 2 }));
      const geometry = new T.BufferGeometry(); geometry.setAttribute('position', new T.BufferAttribute(data, 3));
      const material = new T.PointsMaterial({ color: mood.color, map: KIT.glowTex(w), size: 0.065, transparent: true, opacity: .24, depthWrite: false, blending: T.AdditiveBlending, fog: true });
      const points = state.points = new T.Points(geometry, material); points.frustumCulled = false; points.userData.dynamic = true; state.pointCount = count; w.scene.add(points);
      const wrap = (value, centre, span) => centre + ((value-centre+span/2)%span+span)%span-span/2;
      state.drift = () => {
        const t = w.time, camera = w.camera.position;
        // Keep the dust in world space so walking past it gives real parallax.
        // Only particles beyond the local volume wrap to its far edge.
        motion.forEach((p, i) => { data[i*3] = wrap(p.x+t*mood.drift,camera.x,30); data[i*3+1] = wrap(p.y+Math.sin(t*.22+p.phase)*.22,camera.y+2,7); data[i*3+2] = wrap(p.z+Math.sin(t*.12+p.phase)*.3,camera.z,30); });
        geometry.attributes.position.needsUpdate = true;
      };
    }
    const direction = new T.Vector3(), right = new T.Vector3(), delta = new T.Vector3(), up = new T.Vector3(0,1,0);
    state.update = () => {
      if (w.dead) return;
      const film = !!(w.filmS || w.cine);
      if (film) state.revealUntil = w.time + 10;
      const reveal = !M.quiet() || w.time < state.revealUntil || w.activityDone();
      document.body.classList.toggle('immersion-quiet', M.quiet());
      document.body.classList.toggle('immersion-complete', !!w.env.done);
      if (reveal !== previousReveal) { document.body.classList.toggle('immersion-reveal', reveal); previousReveal = reveal; }
      if (state.points) {
        state.points.visible = !film && w.camera.position.y - w.ground(w.camera.position.x, w.camera.position.z) < 16;
        if (state.points.visible && w.time - state.lastUpdate >= .05) { state.drift(); state.lastUpdate = w.time; }
      }
      if (film || M.isReading || window.EXPERIENCE?.isOpen || window.SOURCES?.isOpen) return;
      let nearest = null, distance = 13;
      for (const place of w.discoveryPlaces || []) {
        if (place.it.found) { place.mote.material.opacity = .12; continue; }
        const d = place.it.pos.distanceTo(w.camera.position);
        place.mote.material.opacity = d < 12 ? .35 + .2*Math.sin(w.time*1.7) : .3;
        if (d < distance) { distance = d; nearest = place; }
      }
      if (nearest && w.time >= state.nextSound && !window.NARRATOR?.speaking && !SND.muted) {
        state.nextSound = w.time + 11;
        w.camera.getWorldDirection(direction); right.crossVectors(direction, up).normalize();
        delta.copy(nearest.it.pos).sub(w.camera.position).normalize();
        SND.sing(w.env.bus, mood.root*2, { vowel: 'o', gain: .009*(1-distance/14), dur: 2.2, attack: .7, voices: 1, pan: U.clamp(delta.dot(right),-1,1) });
      }
    };
    state.dispose = () => { document.body.classList.remove('immersion-quiet','immersion-reveal','immersion-complete'); };
  };
})();
