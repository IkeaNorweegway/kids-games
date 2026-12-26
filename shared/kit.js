/* Shared parts of the picture-only games: icons, sounds, spoken clips, saving, the stars sheet and the grown-up panel.
 * A game loads shared/voices.js, shared/kit.js, its own core.js (logic, no DOM) and app.js. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const ICON = {
    games: '<rect x="4" y="4" width="6.6" height="6.6" rx="2"/><rect x="13.4" y="4" width="6.6" height="6.6" rx="2"/><rect x="4" y="13.4" width="6.6" height="6.6" rx="2"/><rect x="13.4" y="13.4" width="6.6" height="6.6" rx="2"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    play: '<path class="fill" d="M8 5v14l11-7z"/>',
    stop: '<rect class="fill" x="6.5" y="6.5" width="11" height="11" rx="2"/>',
    rec: '<circle class="fill" cx="12" cy="12" r="6.5"/>',
    replay: '<path d="M20 12a8 8 0 1 1-2.8-6.1"/><path d="M20 4v5h-5"/>',
    speaker: '<path class="fill" d="M4 10v4h4l5 4V6L8 10z"/><path d="M16 9a4 4 0 0 1 0 6"/><path d="M18.6 6.4a8 8 0 0 1 0 11.2"/>',
    gear: '<circle cx="12" cy="12" r="3.6"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
    ear: '<path d="M7 9.5a5 5 0 0 1 10 0c0 3.4-3 4.2-3.4 7a2.7 2.7 0 0 1-5 .9"/><path d="M9.8 10a2.2 2.2 0 0 1 4.4-.2c0 1.8-1.8 2-1.8 3.7"/>',
    note: '<path d="M9 17V6l9-2v11"/><circle class="fill" cx="6.8" cy="17" r="2.6"/><circle class="fill" cx="15.8" cy="15" r="2.6"/>'
  };
  const icon = (n, cls) => `<svg class="ico ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
  const star = on => `<svg class="star ${on ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.4 6.1 20.7l1.3-6.6L2.5 9.5l6.6-.8z"/></svg>`;
  const btn = (act, ic, label, cls, extra) => `<button class="rb ${cls || ''}" data-act="${act}" aria-label="${label}" ${extra || ''}>${icon(ic)}</button>`;
  const shuffle = (a, rand) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor((rand || Math.random)() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ───────────── saving (still works when storage is blocked) ─────────────
  function store(key, defaults) {
    let d = {};
    try { d = JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { /* start fresh */ }
    const data = Object.assign({}, defaults, d);
    return { data, save() { try { localStorage.setItem(key, JSON.stringify(data)); } catch (e) { /* private mode */ } } };
  }
  const prefs = store('kids-games-kit', { sound: true });

  // ───────────── sound: only after the first tap (iOS rule) ─────────────
  let actx = null;
  function audio() {
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state !== 'running') actx.resume(); } catch (e) { /* no audio */ }
    return actx;
  }
  function tone(freq, dur, when, vol, type) {
    if (!prefs.data.sound) return;
    const a = audio(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + (when || 0);
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.1, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  const sfx = {
    tap: () => tone(700, 0.1, 0, 0.05),
    right: () => [523, 659, 784].forEach((f, i) => tone(f, 0.28, i * 0.09, 0.08)),
    oops: () => { tone(392, 0.22, 0, 0.05); tone(330, 0.3, 0.12, 0.04); },
    done: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.4, i * 0.13, 0.08))
  };

  /* Spoken clips. say('a', 'b') plays them one after the other and resolves when they end (or when another say starts).
   * One <audio> element is reused, because iOS only lets an element play later if a tap has started it once. */
  const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
  let el = null, turn = 0, finish = null;
  const spoken = [];
  function unlock() {
    audio();
    if (el) return;
    el = new Audio(); el.preload = 'auto';
    if (!finish) { el.src = SILENT; const p = el.play(); if (p) p.catch(() => { }); }
  }
  document.addEventListener('pointerdown', unlock, { capture: true });
  function hush() { turn++; if (el) el.pause(); if (finish) { const f = finish; finish = null; f(); } }
  function clip(key) {
    return new Promise(res => {
      const src = (window.VOICES || {})[key];
      if (!src || !prefs.data.sound) return res();
      el = el || new Audio();
      const end = () => { clearTimeout(guard); if (finish === end) finish = null; el.onended = el.onerror = null; res(); };
      const guard = setTimeout(end, 9000);              // never leave a game waiting on a clip
      finish = end; el.onended = end; el.onerror = end; el.src = src;
      const p = el.play(); if (p) p.catch(() => { if (finish === end) end(); });
    });
  }
  async function say(...keys) {
    hush(); const mine = turn;
    for (const k of keys) { if (mine !== turn) return false; spoken.push(k); await clip(k); }
    return mine === turn;
  }

  function shake(e) { if (!e) return; e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); }

  // ───────────── screens ─────────────
  const app = $('#app');
  const HUB = '../../';
  const hubBtn = `<a class="rb" id="hub" href="${HUB}" aria-label="All games">${icon('games')}</a>`;
  // home screen: all games (left), stars and the grown-up gear (right), one big play button, then the choices
  function home(stars, choices, art) {
    app.className = 'screen home';
    app.innerHTML = `<div class="topline">${hubBtn}<span class="right"><span class="starcount">${star(true)}<b>${stars}</b></span>
      <button class="gear" data-act="grownup" aria-label="Grown-ups">${icon('gear')}</button></span></div>
      <div class="hero">${art || ''}<button class="bigplay" data-act="play" aria-label="Play">${icon('play')}</button><div class="kinds">${choices || ''}</div></div>`;
  }
  const dots = (n, i, results) => `<div class="dots" aria-hidden="true">${Array.from({ length: n }, (_, k) => `<i class="${k === i ? 'cur' : results && results[k] ? 's' + results[k] : ''}"></i>`).join('')}</div>`;
  function win(stars) {
    closeWin(); sfx.done(); say('done');
    const ov = document.createElement('div'); ov.className = 'modal win'; ov.id = 'win';
    ov.innerHTML = `<div class="sheet"><div class="bigstars">${[1, 2, 3].map(i => `<span style="animation-delay:${(i - 1) * 0.25}s">${star(i <= stars)}</span>`).join('')}</div>
      <div class="actions">${btn('home', 'back', 'Back', 'big2')}${btn('again', 'play', 'Play again', 'big2 go')}</div></div>`;
    document.body.appendChild(ov);
  }
  function closeWin() { const w = $('#win'); if (w) w.remove(); }

  // one level per kind of question: up after 4 first-try answers in a row, down after 2 misses in a row
  function level(levels, kind, max, right) {
    const l = Object.assign({ level: 1, streak: 0, miss: 0 }, levels[kind]);
    if (right) { l.streak++; l.miss = 0; if (l.streak >= 4 && l.level < max) { l.level++; l.streak = 0; } }
    else { l.miss++; l.streak = 0; if (l.miss >= 2 && l.level > 1) { l.level--; l.miss = 0; } }
    levels[kind] = l;
  }
  const levelOf = (levels, kind) => (levels[kind] && levels[kind].level) || 1;
  const levelDots = (n, max) => `<span class="lv">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;

  /* A round of questions. show(q) draws one; the game calls miss() on a wrong try and next() when it is solved.
   * later() is a timeout that dies when the child leaves the round. */
  let R = null, timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function stop() { timers.forEach(clearTimeout); timers = []; R = null; hush(); closeWin(); }
  function round(qs, show, solved) { stop(); R = { qs, i: 0, results: [], misses: 0, show, solved }; show(qs[0]); }
  function miss() { if (R) R.misses++; }
  function next() {
    if (!R) return;
    const st = R.misses === 0 ? 3 : R.misses === 1 ? 2 : 1;
    R.results[R.i] = st; R.solved(R.qs[R.i], R.misses === 0, st); R.i++; R.misses = 0;
    if (R.i < R.qs.length) R.show(R.qs[R.i]);
    else win(Math.max(1, Math.round(R.results.reduce((a, b) => a + b, 0) / R.results.length)));
  }
  const bar = () => `<header class="bar">${btn('home', 'back', 'Back')}${R ? dots(R.qs.length, R.i, R.results) : '<span></span>'}${btn('say', 'speaker', 'Hear it again')}</header>`;

  /* Grown-up panel. opt: { title, note, rows: [{ label, get, set, choices: [[value, text]] }], reset } */
  function grownup(opt, done) {
    const a = 3 + Math.floor(Math.random() * 7), b = 4 + Math.floor(Math.random() * 6);
    const ov = document.createElement('div'); ov.className = 'modal'; ov.id = 'grownup';
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'For grown-ups');
    const close = () => { ov.remove(); done(); };
    ov.innerHTML = `<div class="sheet"><h2>For grown-ups</h2><p>What is <b id="gate-q">${a} + ${b}</b>?</p>
      <input id="gate-a" inputmode="numeric" autocomplete="off" aria-label="Answer"> <button class="btn" id="gate-go">Open</button> <button class="btn ghost" id="gate-no">Close</button></div>`;
    document.body.appendChild(ov);
    ov.querySelector('#gate-no').onclick = close;
    ov.querySelector('#gate-go').onclick = () => {
      const inp = ov.querySelector('#gate-a');
      if (inp.value.trim() !== String(a + b)) { inp.value = ''; shake(inp); return; }
      const rows = [{ label: 'Sound and voice', get: () => (prefs.data.sound ? '1' : ''), set: v => { prefs.data.sound = !!v; prefs.save(); hush(); }, choices: [['1', 'On'], ['', 'Off']] }].concat(opt.rows || []);
      ov.querySelector('.sheet').innerHTML = `<h2>${opt.title}</h2><p class="note">${opt.note}</p>
        ${rows.map((r, i) => `<label class="row">${r.label}<select data-row="${i}">${r.choices.map(([v, t]) => `<option value="${v}" ${String(r.get()) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`).join('')}
        <p class="note">No accounts, ads or tracking. Progress is saved only on this device.</p>
        <div class="actions"><button class="btn ghost" id="gu-reset">Clear progress</button><button class="btn" id="gu-close">Done</button></div>`;
      ov.querySelectorAll('[data-row]').forEach(s => { s.onchange = () => rows[+s.dataset.row].set(s.value); });
      ov.querySelector('#gu-close').onclick = close;
      ov.querySelector('#gu-reset').onclick = () => { if (confirm('Clear the stars and levels of this game?')) { opt.reset(); close(); } };
    };
  }

  // taps on anything with data-act; the game gets (act, element)
  function onTap(fn) {
    document.addEventListener('click', e => {
      if (e.target.closest('#grownup')) return;
      const b = e.target.closest('[data-act]'); if (!b) return;
      closeWin(); fn(b.dataset.act, b);
    });
  }

  /* Dragging with a finger, pencil or mouse. Elements matching `from` can be picked up; drop(el, target) is called with the
   * element under the finger that matches `to` (or null). A tap without moving calls tap(el). */
  function drag(root, from, to, drop, tap) {
    let d = null;
    const under = e => { const x = document.elementFromPoint(e.clientX, e.clientY); return x && x.closest(to); };
    const light = t => { root.querySelectorAll('.over').forEach(x => x.classList.remove('over')); if (t) t.classList.add('over'); };
    root.addEventListener('pointerdown', e => {
      const t = e.target.closest(from); if (!t || d) return;
      e.preventDefault(); d = { t, id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
      try { root.setPointerCapture(e.pointerId); } catch (err) { /* fine */ }
    });
    root.addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.moved && Math.hypot(dx, dy) < 10) return;
      if (!d.moved) { d.moved = true; d.t.classList.add('dragging'); }
      d.t.style.transform = `translate(${dx}px,${dy}px) scale(1.08)`; light(under(e));
    });
    const end = e => {
      if (!d || e.pointerId !== d.id) return;
      const { t, moved } = d, target = moved && e.type === 'pointerup' ? under(e) : null; d = null;
      t.classList.remove('dragging'); t.style.transform = ''; light(null);
      if (e.type !== 'pointerup') return;
      if (moved) drop(t, target); else tap(t);
    };
    root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
  }

  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('contextmenu', e => e.preventDefault());
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register(HUB + 'sw.js').catch(() => { });

  window.KIT = { $, app, icon, star, btn, shuffle, store, prefs, tone, sfx, say, hush, spoken, shake, hubBtn, home, bar, level, levelOf, levelDots, later, stop, round, miss, next, get R() { return R; }, win, closeWin, grownup, onTap, drag };
})();
