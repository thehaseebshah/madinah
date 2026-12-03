/* Visit preferences and a small, persistent route back into the journey. */
(function () {
  'use strict';
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (_) { return fallback; } };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {} };
  const saved = read('sirah.preferences', {});
  const settings = {
    quality: ['auto', 'smooth', 'detail'].includes(saved.quality) ? saved.quality : 'auto',
    films: ['first', 'always', 'skip'].includes(saved.films) ? saved.films : 'first',
    immersive: saved.immersive !== false,
  };
  const seenData = read('sirah.films', []);
  const seen = new Set((Array.isArray(seenData) ? seenData : []).filter(id => typeof id === 'string'));
  const P = window.EXPERIENCE = { settings, isOpen: false, forceFilm: false };
  P.activities = {
    kabah: 'Build and balance', hira: 'Climb to the cave', safa: 'Cross the rooftops', boycott: 'Carry food unseen', isra: 'Fly through light', aqabah: 'Lead the lanterns', thawr: 'Wait and listen', hijrah: 'Follow the night road', conquest: 'Aim and clear the courtyard', arafat: 'Listen and answer',
    quba: 'Foundation puzzle', badr: 'A welcome in rhythm', 'palm-mosque': 'Build a mosque', qiblatayn: 'Turn the paths', uhud: 'Find the viewpoint', trench: 'Plan the trench', well: 'Connect the water', palms: 'Tend the palms', aqiq: 'Carry the wind', lanes: 'Light the lanes', railway: 'Drive the train', domes: 'Guide the light', rawdah: 'Draw with light', city: 'Care for the courtyard',
  };
  P.profile = () => {
    const mode = new URLSearchParams(location.search).get('q');
    const name = mode === 'low' ? 'smooth' : mode === 'high' ? 'detail' : settings.quality;
    const small = matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4;
    return name === 'detail' ? { name, quality: 1, pixelRatio: 1.5, shadowSize: 2048, post: 2 } :
      name === 'smooth' ? { name, quality: 0.35, pixelRatio: 0.8, shadowSize: 512, post: 0 } :
        { name, quality: small ? 0.45 : 0.6, pixelRatio: 1, shadowSize: 1024, post: 1 };
  };
  P.shouldPlayFilm = id => {
    if (P.forceFilm) { P.forceFilm = false; return true; }
    return settings.films === 'always' || (settings.films === 'first' && !seen.has(id) && !window.ENGINE?.completed.has(id));
  };
  P.sawFilm = id => { seen.add(id); write('sirah.films', [...seen]); };
  P.remember = id => { write('sirah.lastStation', id); };
  P.lastStation = () => read('sirah.lastStation', null);

  const dialog = document.createElement('dialog');
  dialog.className = 'visit-options'; dialog.id = 'visit-options';
  dialog.setAttribute('aria-labelledby', 'visit-options-title');
  dialog.innerHTML = `<form method="dialog">
    <div class="options-heading"><div><p class="eyebrow">Make yourself at home</p><h2 id="visit-options-title">Your visit</h2></div><button class="options-close" value="cancel" aria-label="Close options">×</button></div>
    <label for="visit-quality">Visual detail</label>
    <select id="visit-quality"><option value="auto">Auto · a balance of detail and speed</option><option value="smooth">Smooth · lighter scenery and effects</option><option value="detail">Detail · richest scenery and lighting</option></select>
    <p class="options-note">Try Smooth if movement feels slow. Changing visual detail restarts the current station; completed stations stay saved.</p>
    <label for="visit-guides">On-screen guides</label>
    <select id="visit-guides"><option value="quiet">Immersive · show guides when needed</option><option value="visible">Always visible</option></select>
    <p class="options-note">Guides settle away after a few moments. Tap Show guides or press G to bring them back. Captions and touch controls stay visible.</p>
    <label for="visit-films">Entrance films</label>
    <select id="visit-films"><option value="first">On my first visit to each station</option><option value="always">On every visit</option><option value="skip">Take me straight to the activity</option></select>
    <label for="visit-voice">Spoken guide</label>
    <select id="visit-voice"><option value="en">English</option><option value="ar">العربية</option><option value="off">Captions and voice off</option></select>
    <p class="options-controls" id="visit-controls"></p>
    <div class="options-actions"><button type="button" id="visit-replay" class="ghost">Replay this entrance</button><button type="button" id="visit-apply" class="begin small">Apply and return</button></div>
  </form>`;
  document.body.appendChild(dialog);
  let wasPlaying = false;
  P.open = () => {
    if (P.isOpen) return;
    P.isOpen = true;
    if (window.ENGINE?.cur?.blur) ENGINE.cur.blur();
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (_) {}
    document.getElementById('visit-quality').value = settings.quality;
    document.getElementById('visit-films').value = settings.films;
    document.getElementById('visit-guides').value = settings.immersive ? 'quiet' : 'visible';
    document.getElementById('visit-voice').value = window.NARRATOR?.lang || 'en';
    const current = window.ENGINE?.cur;
    document.getElementById('visit-controls').textContent = current ? current.hint : 'Choose a city, then a station. You can return to the map at any time.';
    document.getElementById('visit-replay').disabled = !current;
    wasPlaying = !!(window.NARRATOR?.audio && !NARRATOR.audio.paused);
    if (wasPlaying) NARRATOR.audio.pause();
    dialog.showModal();
  };
  dialog.addEventListener('close', () => {
    P.isOpen = false;
    if (wasPlaying && window.NARRATOR?.audio) NARRATOR.audio.play().catch(() => {});
    wasPlaying = false;
  });
  document.getElementById('visit-replay').addEventListener('click', () => {
    P.forceFilm = true; wasPlaying = false; dialog.close(); window.ENGINE?.restart();
  });
  document.getElementById('visit-apply').addEventListener('click', () => {
    const quality = document.getElementById('visit-quality').value;
    const restart = quality !== settings.quality;
    settings.quality = quality; settings.films = document.getElementById('visit-films').value;
    settings.immersive = document.getElementById('visit-guides').value === 'quiet';
    window.ENGINE?.cur?.w?.immersion?.update();
    write('sirah.preferences', settings);
    const language = document.getElementById('visit-voice').value;
    if (window.NARRATOR && language !== NARRATOR.lang) {
      wasPlaying = false; NARRATOR.stop(); NARRATOR.lang = language;
      try { localStorage.setItem('madinah.narration', language); } catch (_) {}
      if (!restart && window.ENGINE?.cur && !ENGINE.cur.w?.cine) NARRATOR.play(ENGINE.cur.id);
      window.ENGINE?.showVoice();
    }
    if (restart) wasPlaying = false;
    dialog.close(); if (restart) window.ENGINE?.restart();
  });
  document.querySelectorAll('[data-visit-options]').forEach(button => button.addEventListener('click', P.open));
})();
