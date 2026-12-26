/* Write It! Handwriting practice.
 * No reading needed: every button is a picture, every cue is animated or a sound.
 * Words appear only where they are the content (the sentence she is tracing) and in the grown-up panel. */
(function () {
  'use strict';
  const { GLYPHS, GROUPS, LEVELS, lessons } = window.HW.glyphs;
  const C = window.HW.core;
  const $ = s => document.querySelector(s);
  const app = $('#app');
  const KEY = 'writeit-v1';

  // ───────────── saved state ─────────────
  const defaults = { stars: {}, recent: [], settings: { difficulty: 'normal', palm: true, sound: true, unlockAll: false, lines: 'three' } };
  let save;
  try { save = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { save = {}; }
  save = Object.assign({}, defaults, save, { settings: Object.assign({}, defaults.settings, save.settings || {}) });
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode: progress just will not stick */ } };
  const S = save.settings;

  // ───────────── icons (inline SVG, drawn with currentColor) ─────────────
  const ICON = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
    play: '<path class="fill" d="M8 5v14l11-7z"/>',
    next: '<path class="fill" d="M6 5v14l9-7z"/><path d="M18.5 5v14"/>',
    replay: '<path d="M20 12a8 8 0 1 1-2.8-6.1"/><path d="M20 4v5h-5"/>',
    skip: '<path d="M6 6l6 6-6 6"/><path d="M13 6l6 6-6 6"/>',
    watch: '<path d="M3.5 18C6 6 15 5 20.5 17" stroke-dasharray="0.1 4.2"/><circle class="fill" cx="3.5" cy="18" r="2.6"/>',
    speaker: '<path class="fill" d="M4 10v4h4l5 4V6L8 10z"/><path d="M16 9a4 4 0 0 1 0 6"/><path d="M18.6 6.4a8 8 0 0 1 0 11.2"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5V21"/>',
    micoff: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5V21"/><path d="M3.5 3.5l17 17" class="slash"/>',
    keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6.5 10h.01M10.5 10h.01M14.5 10h.01M17.5 10h.01M7.5 14h9"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    gear: '<circle cx="12" cy="12" r="3.6"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
    pencil: '<path d="M4 20l1.2-5L16 4.2l3.8 3.8L9 18.8z"/><path d="M13.6 6.6l3.8 3.8"/>',
    path: '<path d="M6 20c0-4 7-3.5 7-8S6 8 6 4" stroke-dasharray="0.1 3.4"/><circle class="fill" cx="6" cy="20" r="2.2"/><path class="fill" d="M17.5 3l1.3 2.7 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4z"/>',
    maze: '<path d="M3.5 3.5h17v17h-17zM3.5 8.5h5M12 3.5v5h4M8.5 12.5h8M8.5 12.5v8M16.5 12.5v4M12.5 16.5v4"/>',
    dots: '<path d="M5 19L12 5" /><path d="M12 5l7 14" stroke-dasharray="0.1 3.6"/><circle class="fill" cx="5" cy="19" r="2.4"/><circle class="fill" cx="12" cy="5" r="2.4"/><circle class="fill" cx="19" cy="19" r="2.4"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>'
  };
  const icon = (name, cls) => `<svg class="ico ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`;
  const STAR_PATH = 'M12 2.6l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.4 6.1 20.7l1.3-6.6L2.5 9.5l6.6-.8z';
  const star = on => `<svg class="star ${on ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR_PATH}"/></svg>`;
  const starRow = n => `<span class="stars" aria-label="${n} stars">${[1, 2, 3].map(i => star(i <= n)).join('')}</span>`;
  const btn = (act, ic, label, extra, cls) => `<button class="rb ${cls || ''}" data-act="${act}" aria-label="${label}" ${extra || ''}>${icon(ic)}</button>`;

  // a glyph drawn from its stroke data, as a small picture
  function glyphSVG(key, h) {
    const g = GLYPHS[key]; if (!g) return '';
    const w = g.w + 0.24;
    const d = g.strokes.map(s => 'M' + s.map(p => p[0].toFixed(3) + ' ' + p[1].toFixed(3)).join('L')).join('');
    return `<svg class="gl" viewBox="-0.12 -0.1 ${w.toFixed(3)} 1.7" width="${(h * w / 1.7).toFixed(1)}" height="${h}" aria-hidden="true"><path d="${d}"/></svg>`;
  }
  const KIND_CLASS = { Shapes: 'k-sky', Capitals: 'k-peach', Lowercase: 'k-mint', Numbers: 'k-lav' };

  // ───────────── sound: soft tones, no buzzers. Starts after the first tap (an iOS rule) ─────────────
  let actx = null;
  function tone(freq, dur, when, vol) {
    if (!S.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + (when || 0);
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.1, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + 0.05);
    } catch (e) { /* no audio, fine */ }
  }
  const sfx = {
    stroke: () => tone(660, 0.14, 0, 0.06),
    glyph: n => [523, 659, 784].slice(0, n).forEach((f, i) => tone(f, 0.28, i * 0.1, 0.09)),
    oops: () => { tone(392, 0.22, 0, 0.05); tone(330, 0.3, 0.12, 0.04); },
    done: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, i * 0.13, 0.09))
  };
  function say(text) {
    if (!S.sound || !('speechSynthesis' in window) || !text) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text); u.lang = 'en-CA'; u.rate = 0.8; u.pitch = 1.05; speechSynthesis.speak(u);
    } catch (e) { /* silent */ }
  }
  const sayName = key => (key.startsWith('shape:') ? window.HW.glyphs.nameOf(key) : key);

  // ───────────── progress helpers ─────────────
  const lessonIndex = id => lessons.findIndex(l => l.id === id);
  const unlocked = id => {
    if (S.unlockAll) return true;
    const i = lessonIndex(id);
    return i <= 0 || (save.stars[lessons[i - 1].id] || 0) >= 1;
  };
  function nextLessonId() {
    const open = lessons.filter(l => unlocked(l.id));
    return (open.find(l => !save.stars[l.id]) || open.find(l => save.stars[l.id] < 3) || open[0]).id;
  }
  const sumObj = o => Object.values(o || {}).reduce((a, b) => a + (b || 0), 0);
  const totalStars = () => lessons.reduce((a, l) => a + (save.stars[l.id] || 0), 0) + sumObj(save.pz && save.pz.maze) + sumObj(save.pz && save.pz.dots);

  // ───────────── screens ─────────────
  let screen = 'home';
  let draft = { text: '', level: 3, guide: 2 };
  let freeLevel = 3;
  const SIZE_PX = [30, 25, 20, 16, 12];

  function go(name, arg) {
    stopPlay();
    if (window.HW.onLeave) window.HW.onLeave();    // mazes and dots (puzzles-ui.js)
    screen = name;
    if (name === 'home') renderHome();
    else if (name === 'map') renderMap();
    else if (name === 'free') renderFree();
    else if (name === 'sentence') renderSentence();
    else if (name === 'play') startPlay(arg);
    else if (window.HW.screens && window.HW.screens[name]) window.HW.screens[name](arg);
  }

  function renderHome() {
    app.className = 'screen home';
    app.innerHTML = `
      <div class="topline"><a class="rb" href="../../" aria-label="All games"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6.6" height="6.6" rx="2"/><rect x="13.4" y="4" width="6.6" height="6.6" rx="2"/><rect x="4" y="13.4" width="6.6" height="6.6" rx="2"/><rect x="13.4" y="13.4" width="6.6" height="6.6" rx="2"/></svg></a><span class="starcount">${star(true)}<b>${totalStars()}</b></span>
        <button class="gear" data-act="grownup" aria-label="Grown-ups">${icon('gear')}</button></div>
      <div class="hero">
        <svg class="penc" viewBox="0 0 120 40" aria-hidden="true"><path d="M6 30c18-24 30 18 48-4s30-14 42-6" class="squig"/><g transform="translate(88 3) rotate(35 14 14)"><path d="M2 26l2-8 16-16 6 6-16 16z" class="pbody"/><path d="M2 26l2-8 6 6z" class="ptip"/></g></svg>
        <button class="bigplay" data-act="play" aria-label="Play">${icon('play')}</button>
        <div class="smalls">
          <button class="tile t-sky" data-act="map" aria-label="The path">${icon('path')}</button>
          <button class="tile t-lav" data-act="free" aria-label="Pick a letter"><span class="aa">${glyphSVG('A', 44)}${glyphSVG('a', 44)}${glyphSVG('2', 44)}</span></button>
          <button class="tile t-peach" data-act="sentence" aria-label="Write a sentence">${icon('pencil')}</button>
          <button class="tile t-mint" data-act="mazes" aria-label="Mazes">${icon('maze')}</button>
          <button class="tile t-sun" data-act="dots" aria-label="Connect the dots">${icon('dots')}</button>
        </div>
      </div>`;
  }

  function renderMap() {
    let nextShown = false;
    let html = `<header class="bar">${btn('home', 'back', 'Back')}<span class="starcount">${star(true)}<b>${totalStars()}</b></span></header><div class="map">`;
    LEVELS.forEach(L => {
      html += `<section class="level"><div class="lvl" aria-label="Level ${L.n}">${glyphSVG('A', SIZE_PX[L.n - 1] + 18)}</div><div class="lessons">`;
      lessons.filter(l => l.level === L.n).forEach(l => {
        const st = save.stars[l.id] || 0, open = unlocked(l.id);
        let cls = 'lesson ' + KIND_CLASS[l.kind];
        if (!open) cls += ' locked';
        else if (!st && !nextShown) { cls += ' next'; nextShown = true; }
        html += `<button class="${cls}" data-act="lesson" data-id="${l.id}" ${open ? '' : 'disabled'} aria-label="${l.kind} ${l.title}">
          <span class="keys">${l.keys.slice(0, 7).map(k => glyphSVG(k, 40)).join('')}</span>
          <span class="st">${open ? starRow(st) : icon('lock')}</span></button>`;
      });
      html += `</div></section>`;
    });
    app.className = 'screen';
    app.innerHTML = html + `</div>`;
    const nx = app.querySelector('.lesson.next'); if (nx) nx.scrollIntoView({ block: 'center' });
  }

  function renderFree() {
    const tabs = [['Capitals', 'A'], ['Lowercase', 'a'], ['Numbers', '2'], ['Shapes', 'shape:circle']];
    const kind = renderFree.kind || 'Capitals';
    const keys = GROUPS.filter(g => g.kind === kind).flatMap(g => g.keys);
    app.className = 'screen';
    app.innerHTML = `<header class="bar">${btn('home', 'back', 'Back')}
        <div class="tabs">${tabs.map(([k, g]) => `<button class="tab ${KIND_CLASS[k]} ${k === kind ? 'on' : ''}" data-act="kind" data-kind="${k}" aria-label="${k}">${glyphSVG(g, 40)}</button>`).join('')}</div><span></span></header>
      <div class="sizes">${LEVELS.map(L => `<button class="size ${L.n === freeLevel ? 'on' : ''}" data-act="flevel" data-n="${L.n}" aria-label="Size ${L.n}">${glyphSVG('A', SIZE_PX[L.n - 1] + 8)}</button>`).join('')}</div>
      <div class="grid">${keys.map(k => `<button class="key ${KIND_CLASS[kind]}" data-act="freekey" data-k="${k}" aria-label="${k}">${glyphSVG(k, 64)}</button>`).join('')}</div>`;
  }

  function cleanSpoken(t) {
    t = String(t || '').trim().replace(/\s+/g, ' ');
    if (!t) return '';
    t = t.replace(/\bi\b/g, 'I');
    t = t.charAt(0).toUpperCase() + t.slice(1);
    if (!/[.!?]$/.test(t)) t += '.';
    return t;
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const guideIcon = v => {
    const dots = (n, cls, first) => Array.from({ length: n }, (_, i) => `<circle cx="${6 + i * 9}" cy="12" r="${i === 0 && first ? 4.2 : 2.6}" class="${i === 0 && first ? 'gstart' : cls}"/>`).join('');
    const body = v === 2 ? dots(7, 'gdark') : v === 1 ? dots(7, 'glight') : v === 0.5 ? dots(1, '', true) : '';
    return `<svg viewBox="0 0 66 24" width="66" height="24" aria-hidden="true"><path d="M2 21h62" class="gbase"/>${body}</svg>`;
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function shake(el) { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }

  function renderSentence() {
    const recent = save.recent || [];
    app.className = 'screen';
    app.innerHTML = `<header class="bar">${btn('home', 'back', 'Back')}<span></span><span></span></header>
      <div class="sent">
        <textarea id="txt" maxlength="140" rows="3" aria-label="Sentence" placeholder="…">${esc(draft.text)}</textarea>
        <div class="speakrow">
          ${SR ? `<button class="mic" data-act="speak" id="mic" aria-label="Say it"><span class="ring r1"></span><span class="ring r2"></span>${icon('mic')}${icon('micoff', 'off')}</button>` : ''}
          <button class="rb big2" data-act="typing" aria-label="Type">${icon('keyboard')}</button>
        </div>
        <div class="opt">${LEVELS.map(L => `<button class="size ${L.n === draft.level ? 'on' : ''}" data-act="slevel" data-n="${L.n}" aria-label="Size ${L.n}">${glyphSVG('A', SIZE_PX[L.n - 1] + 8)}</button>`).join('')}</div>
        <div class="opt">${[2, 1, 0.5, 0].map(v => `<button class="gopt ${v === draft.guide ? 'on' : ''}" data-act="sguide" data-v="${v}" aria-label="Guide ${v}">${guideIcon(v)}</button>`).join('')}</div>
        ${recent.length ? `<div class="opt recent">${recent.map((r, i) => `<button class="pill" data-act="recent" data-i="${i}">${esc(r.length > 22 ? r.slice(0, 21) + '…' : r)}</button>`).join('')}</div>` : ''}
        <button class="bigplay go" data-act="trace" aria-label="Start">${icon('play')}</button>
      </div>`;
    $('#txt').addEventListener('input', e => { draft.text = e.target.value; });
  }

  // ───────────── speech to text ─────────────
  let rec = null;
  function speak() {
    if (!SR) return;
    const mic = $('#mic');
    if (rec) { try { rec.abort(); } catch (e) { /* already stopped */ } rec = null; mic.classList.remove('live'); return; }
    rec = new SR();
    rec.lang = 'en-CA'; rec.interimResults = false; rec.continuous = false; rec.maxAlternatives = 1;
    mic.classList.remove('err'); mic.classList.add('live');
    const finish = () => { mic.classList.remove('live'); rec = null; };
    const fail = () => { mic.classList.add('err'); setTimeout(() => mic.classList.remove('err'), 2500); };
    rec.onresult = ev => {
      draft.text = cleanSpoken(ev.results[0][0].transcript).slice(0, 140);
      const ta = $('#txt'); if (ta) { ta.value = draft.text; ta.classList.add('got'); setTimeout(() => ta.classList.remove('got'), 900); }
    };
    rec.onerror = fail;
    rec.onend = finish;
    try { rec.start(); } catch (e) { finish(); fail(); }
  }

  // ───────────── the practice session ─────────────
  let P = null;
  let cv, ctx, wrap, dpr = 1, raf = 0;
  const ink = { pts: [], id: null, type: 'mouse', active: false };
  let penSeen = false, fadeInk = null, demo = null;
  let sessionStart = 0, nudged = false;
  const COL = { top: '#cfdcec', mid: '#dfe8f3', base: '#9dbbdc', guide: '#9fbbdc', guideSoft: 'rgba(159,187,220,0.45)', hi: '#fff9dc', start: '#7fcfae', startFar: '#bfe3d4', trail: '#7fcfae', ink: '#6f8fc0', good: '#7fcfae', ok: '#a8d18f', soft: '#f2cf8a', oops: '#eaa9a0', star: '#f2cf6b' };

  function startPlay(spec) {
    P = { spec, H: spec.H, cursor: 0, strokeIdx: 0, inst: [], lay: null, page: 0, perPage: 1, pad: 0, w: 0, h: 0, done: false, flat: [] };
    app.className = 'screen play';
    app.innerHTML = `<header class="bar">${btn(spec.back, 'back', 'Back')}<div class="pbar" aria-hidden="true"><i id="pfill"></i></div><span class="starcount">${star(true)}</span></header>
      <div id="stage"><canvas id="cv"></canvas></div>
      <footer class="tools">${btn('hint', 'watch', 'Show me', '', 'big2')}${btn('redo', 'replay', 'Try again', '', 'big2')}${btn('say', 'speaker', 'Say it', '', 'big2')}${btn('skip', 'skip', 'Skip', '', 'big2 faint')}</footer>`;
    wrap = $('#stage'); cv = $('#cv'); ctx = cv.getContext('2d');
    ink.pts = []; ink.active = false; fadeInk = null; demo = null;
    sessionStart = sessionStart || Date.now();
    bindCanvas();
    sizeAndLayout(true);
    announce();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function stopPlay() {
    P = null; cancelAnimationFrame(raf); raf = 0; demo = null;
    try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { /* none */ }
    window.removeEventListener('resize', onResize);
  }
  const onResize = () => { if (P) sizeAndLayout(false); };

  function sizeAndLayout(first) {
    const r = wrap.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    P.w = Math.max(320, Math.floor(r.width)); P.h = Math.max(200, Math.floor(r.height));
    cv.width = P.w * dpr; cv.height = P.h * dpr; cv.style.width = P.w + 'px'; cv.style.height = P.h + 'px';
    const H = Math.min(P.spec.H, Math.floor((P.h - 20) / 1.9));
    P.H = H; P.pad = Math.round(0.2 * H);
    P.lay = C.layout(P.spec.items, GLYPHS, H, P.w, Math.round(Math.max(36, H * 0.22)));
    const flat = P.lay.lines.flatMap((l, li) => l.items.map(it => (it.line = li, it)));
    if (first || P.inst.length !== flat.length) {
      P.inst = flat.map(it => ({ guideLevel: it.guide, retries: 0, fails: 0, scores: [], inks: [], done: false, stars: 0 }));
      P.cursor = 0; P.strokeIdx = 0;
    }
    flat.forEach((it, i) => { it.i = i; });
    P.flat = flat;
    P.perPage = Math.max(1, Math.floor((P.h - P.pad) / P.lay.pitch));
    window.removeEventListener('resize', onResize); window.addEventListener('resize', onResize);
    updatePage();
  }

  function updatePage() {
    const cur = P.flat[P.cursor];
    const line = cur ? cur.line : P.lay.lines.length - 1;
    P.page = Math.floor(line / P.perPage) * P.perPage;
    const oy = P.pad - (P.lay.lines[P.page] ? P.lay.lines[P.page].y : 0);
    P.flat.forEach(it => { it.px = it.strokes.map(s => s.map(p => ({ x: p.x, y: p.y + oy + P.lay.lines[it.line].y }))); });
    const f = $('#pfill'); if (f) f.style.width = (100 * Math.min(P.cursor, P.flat.length) / Math.max(1, P.flat.length)) + '%';
  }

  // At the start of each new letter: say it and show how it is written.
  function announce() {
    const it = P.flat[P.cursor]; if (!it) return;
    const prev = P.flat[P.cursor - 1];
    const s = P.inst[it.i];
    if (P.spec.mode === 'text') { if (P.cursor === 0) say(P.spec.say); return; }
    if (!prev || prev.key !== it.key) {
      say(sayName(it.key));
      if (s.guideLevel >= 2) startDemo(0, it.px.length - 1);
    }
  }
  function startDemo(k0, k1) {
    const it = P.flat[P.cursor]; if (!it) return;
    let t = 0; const parts = [];
    for (let k = k0; k <= k1; k++) {
      const len = C.polyLen(it.px[k]), dur = Math.min(2000, Math.max(700, len / 0.22));
      parts.push({ k, t0: t, dur }); t += dur + 350;
    }
    demo = { i: P.cursor, parts, start: performance.now(), total: t + 300 };
  }

  function effLevel(it) {
    const s = P.inst[it.i];
    if (s.done) return -1;
    let g = s.guideLevel;
    if (s.fails >= 2) g = Math.max(g, 2);
    if (demo && demo.i === it.i) g = Math.max(g, 2);
    return g;
  }
  function dottedPath(poly, width, gap) {
    ctx.beginPath(); ctx.moveTo(poly[0].x, poly[0].y);
    for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
    ctx.lineWidth = width; ctx.setLineDash([0.01, gap]); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.setLineDash([]);
  }
  function badge(p, n, big, color, pulse) {
    let r = Math.max(big ? 11 : 8, P.H * (big ? 0.075 : 0.055));
    if (pulse) {
      const k = Math.sin(performance.now() / 280);
      ctx.beginPath(); ctx.arc(p.x, p.y, r * (1.55 + 0.25 * k), 0, 7); ctx.fillStyle = 'rgba(127,207,174,0.22)'; ctx.fill();
      r *= 1 + 0.1 * k;
    }
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fillStyle = color; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = `700 ${Math.round(r * 1.1)}px ui-rounded, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(n), p.x, p.y + 1);
  }
  function arrow(q, a, color) {
    const L = Math.max(10, P.H * 0.085);
    ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(a); ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-L, -L * 0.6); ctx.lineTo(-L, L * 0.6); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function drawStar(cx, cy, r, color) {
    ctx.save(); ctx.translate(cx - r, cy - r); ctx.scale(r / 12, r / 12); ctx.fillStyle = color; ctx.fill(new Path2D(STAR_PATH)); ctx.restore();
  }
  function trail(poly, frac, width) {
    const L = C.polyLen(poly), n = Math.max(2, Math.round(L / 4)), pts = C.resample(poly, L / n);
    const upto = Math.max(1, Math.floor(pts.length * frac));
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i <= upto && i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.strokeStyle = COL.trail; ctx.globalAlpha = 0.75; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.globalAlpha = 1;
    return pts[Math.min(upto, pts.length - 1)];
  }

  let last = 0;
  function loop(ts) {
    if (!P) return;
    raf = requestAnimationFrame(loop);
    if (ts - last < 30) return;          // about 30 frames a second is plenty and easier on the battery
    last = ts; draw();
  }

  function draw() {
    if (!P || !ctx) return;
    const H = P.H, now = performance.now();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, P.w, P.h);
    const oy = P.pad - (P.lay.lines[P.page] ? P.lay.lines[P.page].y : 0);
    const visible = P.lay.lines.slice(P.page, P.page + P.perPage);

    visible.forEach(l => {
      const y0 = l.y + oy;
      ctx.lineCap = 'butt'; ctx.setLineDash([]);
      if (S.lines !== 'none') { ctx.strokeStyle = COL.top; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(8, y0); ctx.lineTo(P.w - 8, y0); ctx.stroke(); }
      if (S.lines === 'three') { ctx.strokeStyle = COL.mid; ctx.lineWidth = 2; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(8, y0 + H / 2); ctx.lineTo(P.w - 8, y0 + H / 2); ctx.stroke(); ctx.setLineDash([]); }
      ctx.strokeStyle = COL.base; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(8, y0 + H); ctx.lineTo(P.w - 8, y0 + H); ctx.stroke();
    });

    const width = Math.max(3, H * 0.035), gap = Math.max(8, H * 0.075), inkW = Math.max(3.5, H * 0.04);
    P.flat.forEach(it => {
      if (it.line < P.page || it.line >= P.page + P.perPage) return;
      const s = P.inst[it.i], isCur = it.i === P.cursor && !P.done;
      const top = P.lay.lines[it.line].y + oy;
      if (isCur) { ctx.fillStyle = COL.hi; ctx.fillRect(it.x - 0.12 * H, top - 0.12 * H, it.w + 0.24 * H, H * 1.75); }
      const g = effLevel(it);
      if (g >= 1) {
        ctx.strokeStyle = g >= 2 ? COL.guide : COL.guideSoft;
        it.px.forEach((st, si) => { if (!(isCur && si < P.strokeIdx)) dottedPath(st, width, gap); });
      }
      s.inks.forEach(k => { ctx.strokeStyle = k.color; ctx.lineWidth = inkW; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); k.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); });
      if (isCur && g >= 0.5) {
        it.px.forEach((st, si) => { if (si > P.strokeIdx && g >= 2) badge(st[0], si + 1, false, COL.startFar); });
        const cs = it.px[P.strokeIdx];
        if (cs) {
          const L = C.polyLen(cs);
          if (L > H * 0.12) {
            const d = Math.min(L * 0.5, H * 0.2), a = C.pointAt(cs, d), b = C.pointAt(cs, d * 0.8);
            arrow(a, Math.atan2(a.y - b.y, a.x - b.x), 'rgba(127,207,174,0.9)');
          }
          badge(cs[0], P.strokeIdx + 1, true, COL.start, true);
        }
      }
      if (s.done && s.stars) {
        const r = Math.max(6, H * 0.065), cx = it.x + it.w / 2 - (s.stars - 1) * r * 1.2;
        for (let k = 0; k < s.stars; k++) drawStar(cx + k * r * 2.4, top + H * 1.6, r, COL.star);
      }
    });

    // the demonstration: a green line draws itself, one stroke after another
    if (demo) {
      const t = now - demo.start;
      if (t > demo.total || demo.i !== P.cursor) demo = null;
      else {
        const it = P.flat[demo.i];
        demo.parts.forEach(pt => {
          const st = it.px[pt.k]; if (!st) return;
          const f = Math.max(0, Math.min(1, (t - pt.t0) / pt.dur));
          if (f > 0) {
            const head = trail(st, f, inkW * 1.15);
            if (f < 1) { ctx.beginPath(); ctx.arc(head.x, head.y, Math.max(8, H * 0.06), 0, 7); ctx.fillStyle = '#5fbf98'; ctx.fill(); }
          }
        });
      }
    }

    const drawPts = ink.active ? ink.pts : (fadeInk ? fadeInk.pts : null);
    if (drawPts && drawPts.length > 1) {
      let a = 1, color = COL.ink;
      if (!ink.active && fadeInk) { a = Math.max(0, 1 - (now - fadeInk.t) / 800); color = COL.oops; if (a <= 0) fadeInk = null; }
      ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = inkW; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); drawPts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); ctx.globalAlpha = 1;
    }
  }

  // ───────────── input ─────────────
  function bindCanvas() {
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    cv.addEventListener('pointerdown', e => {
      if (!P || P.done) return;
      if (e.pointerType === 'pen') penSeen = true;
      if (S.palm && penSeen && e.pointerType !== 'pen') return;       // palm rejection
      if (ink.active) return;                                          // one finger or pencil at a time
      e.preventDefault();
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* fine */ }
      ink.active = true; ink.id = e.pointerId; ink.type = e.pointerType; ink.pts = [pos(e)];
      fadeInk = null; demo = null;
    });
    cv.addEventListener('pointermove', e => {
      if (!ink.active || e.pointerId !== ink.id) return;
      e.preventDefault();
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      (evs.length ? evs : [e]).forEach(ev => ink.pts.push(pos(ev)));
    });
    const end = e => {
      if (!ink.active || e.pointerId !== ink.id) return;
      e.preventDefault();
      ink.pts.push(pos(e)); ink.active = false;
      finishStroke(e.type === 'pointercancel');
    };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('contextmenu', e => e.preventDefault());
  }

  function finishStroke(cancelled) {
    const it = P.flat[P.cursor]; if (!it) return;
    const s = P.inst[it.i], guide = it.px[P.strokeIdx];
    const tol = C.tolerance(P.H, S.difficulty, ink.type);
    const pts = ink.pts.filter((p, i, a) => i === 0 || C.dist(p, a[i - 1]) > 0.5);
    const isDot = C.polyLen(guide) < tol * 1.5;           // dots (i, j, . ! ?) are taps, not lines
    if (cancelled || pts.length < (isDot ? 1 : 2)) { ink.pts = []; return; }
    const r = C.gradeStroke(pts, guide, tol);
    if (r.accepted) {
      s.scores.push(r.score);
      s.inks.push({ pts, color: r.score >= 0.86 ? COL.good : r.score >= 0.72 ? COL.ok : COL.soft });
      ink.pts = []; sfx.stroke();
      P.strokeIdx++;
      if (P.strokeIdx >= it.px.length) finishGlyph(it, s);
    } else {
      s.retries++; s.fails++;
      fadeInk = { pts, t: performance.now() }; ink.pts = [];
      if (r.reason !== 'tiny') { sfx.oops(); startDemo(P.strokeIdx, P.strokeIdx); }   // show, don't tell
    }
  }

  function finishGlyph(it, s) {
    const score = C.glyphScore(s.scores, s.retries);
    s.done = true; s.stars = C.starsFor(score); s.score = score;
    sfx.glyph(s.stars);
    P.strokeIdx = 0; P.cursor++;
    if (P.cursor >= P.flat.length) { P.done = true; updatePage(); setTimeout(finishLesson, 800); }
    else { updatePage(); announce(); }
    if (!nudged && Date.now() - sessionStart > 20 * 60 * 1000) { nudged = true; setTimeout(restOverlay, 1200); }
  }

  function restOverlay() {
    if (!P || document.getElementById('rest')) return;
    const ov = document.createElement('div'); ov.className = 'modal rest'; ov.id = 'rest';
    ov.innerHTML = `<div class="sheet">${icon('sun', 'huge')}<div class="actions">${btn('closerest', 'play', 'Keep going', '', 'big2 go')}${btn('home', 'home', 'Home', '', 'big2')}</div></div>`;
    document.body.appendChild(ov);
  }

  function finishLesson() {
    if (!P) return;
    const scores = P.inst.map(s => s.score || 0);
    const mean = scores.reduce((a, b) => a + b, 0) / Math.max(1, scores.length);
    const stars = C.starsFor(mean);
    const sp = P.spec;
    if (sp.lessonId) { save.stars[sp.lessonId] = Math.max(save.stars[sp.lessonId] || 0, stars); persist(); }
    sfx.done();
    const hasNext = sp.nextId && lessonIndex(sp.nextId) >= 0 && unlocked(sp.nextId);
    const ov = document.createElement('div');
    ov.className = 'modal win'; ov.id = 'win';
    ov.innerHTML = `<div class="sheet"><div class="bigstars">${[1, 2, 3].map(i => `<span style="animation-delay:${(i - 1) * 0.25}s">${star(i <= stars)}</span>`).join('')}</div>
      <div class="actions">${btn('again', 'replay', 'Again', '', 'big2')}${btn(sp.back, sp.back === 'map' ? 'back' : 'home', 'Back', '', 'big2')}${hasNext ? btn('lesson', 'next', 'Next', `data-id="${sp.nextId}"`, 'big2 go') : ''}</div></div>`;
    document.body.appendChild(ov);
    win.spec = sp;
  }
  const win = { spec: null };

  function startLesson(id) {
    const l = lessons[lessonIndex(id)]; if (!l) return;
    const L = LEVELS[l.level - 1];
    go('play', {
      items: C.lessonItems(l.keys, L.fade), H: L.H, mode: 'lesson', lessonId: l.id,
      nextId: (lessons[lessonIndex(id) + 1] || {}).id, back: 'map'
    });
  }

  function startText() {
    const text = draft.text.trim();
    const { items } = C.textItems(text, GLYPHS, draft.guide);
    if (!items.some(i => i.key)) { shake($('#txt')); return; }
    save.recent = [text].concat((save.recent || []).filter(r => r !== text)).slice(0, 5); persist();
    const L = LEVELS[draft.level - 1];
    go('play', { items, H: L.H, mode: 'text', back: 'sentence', say: text });
  }

  // ───────────── taps ─────────────
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    const w = $('#win'); if (w && ['again', 'map', 'sentence', 'free', 'home', 'lesson'].includes(act)) w.remove();
    const rs = $('#rest'); if (rs) rs.remove();
    switch (act) {
      case 'home': case 'map': case 'free': case 'sentence': case 'mazes': case 'dots': go(act); break;
      case 'play': startLesson(nextLessonId()); break;
      case 'closerest': break;
      case 'grownup': openGrownup(); break;
      case 'lesson': startLesson(b.dataset.id); break;
      case 'kind': renderFree.kind = b.dataset.kind; renderFree(); break;
      case 'flevel': freeLevel = +b.dataset.n; renderFree(); break;
      case 'freekey': {
        const L = LEVELS[freeLevel - 1], k = b.dataset.k;
        go('play', { items: C.lessonItems([k], L.fade), H: L.H, mode: 'free', back: 'free' });
        break;
      }
      case 'slevel': draft.level = +b.dataset.n; renderSentence(); break;
      case 'sguide': draft.guide = +b.dataset.v; renderSentence(); break;
      case 'recent': draft.text = save.recent[+b.dataset.i]; renderSentence(); break;
      case 'speak': speak(); break;
      case 'typing': { const ta = $('#txt'); if (ta) ta.focus(); break; }
      case 'trace': startText(); break;
      case 'hint': if (P && P.flat[P.cursor]) startDemo(P.strokeIdx, P.flat[P.cursor].px.length - 1); break;
      case 'say': if (P) { const it = P.flat[P.cursor]; say(P.spec.mode === 'text' ? P.spec.say : it ? sayName(it.key) : ''); } break;
      case 'redo': if (P) { const s = P.inst[P.cursor]; if (s) { s.inks = []; s.scores = []; s.retries = 0; P.strokeIdx = 0; const it = P.flat[P.cursor]; startDemo(0, it.px.length - 1); } } break;
      case 'skip': if (P && !P.done) { const s = P.inst[P.cursor]; s.done = true; s.stars = 0; s.score = 0; s.skipped = true; P.strokeIdx = 0; P.cursor++; if (P.cursor >= P.flat.length) { P.done = true; finishLesson(); } else { updatePage(); announce(); } } break;
      case 'again': if (win.spec) go('play', win.spec); break;
    }
  });

  // ───────────── grown-up panel (adults only, so it uses words) ─────────────
  function openGrownup() {
    const m = $('#grownup'); m.hidden = false;
    const a = 3 + Math.floor(Math.random() * 7), b = 4 + Math.floor(Math.random() * 6);
    m.dataset.sum = String(a + b);
    $('#gate-q').textContent = `${a} + ${b}`; $('#gate-a').value = '';
    $('#gu-gate').hidden = false; $('#gu-body').hidden = true;
  }
  $('#gate-go').addEventListener('click', () => {
    if ($('#gate-a').value.trim() === $('#grownup').dataset.sum) {
      $('#gu-gate').hidden = true; $('#gu-body').hidden = false;
      $('#set-diff').value = S.difficulty; $('#set-palm').checked = S.palm; $('#set-sound').checked = S.sound; $('#set-unlock').checked = S.unlockAll; $('#set-lines').value = S.lines;
      $('#set-left').checked = window.HW.glyphs.getHand() === 'left';
    } else { $('#gate-a').value = ''; shake($('#gate-a')); }
  });
  const bindSet = (id, key, prop) => $(id).addEventListener('change', e => { S[key] = e.target[prop || 'value']; persist(); });
  bindSet('#set-diff', 'difficulty'); bindSet('#set-palm', 'palm', 'checked'); bindSet('#set-sound', 'sound', 'checked'); bindSet('#set-unlock', 'unlockAll', 'checked'); bindSet('#set-lines', 'lines');
  $('#set-left').addEventListener('change', e => window.HW.glyphs.setHand(e.target.checked ? 'left' : 'right'));
  $('#gu-close').addEventListener('click', () => { $('#grownup').hidden = true; if (screen === 'map') renderMap(); else if (screen === 'home') renderHome(); });
  $('#reset-progress').addEventListener('click', () => { if (confirm('Clear all of her stars?')) { save.stars = {}; save.pz = {}; persist(); $('#grownup').hidden = true; go('home'); } });

  // iOS: stop the page rubber-banding under the pencil
  document.addEventListener('touchmove', e => { if (e.target.closest('#stage')) e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', e => e.preventDefault());

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('../../sw.js').catch(() => { });

  // shared with puzzles-ui.js (mazes and connect the dots)
  window.HW.ui = { icon, btn, star, starRow, sfx, say, S, app, save, persist, totalStars };
  window.HW.app = { get P() { return P; }, get demo() { return demo; }, go, save, S, startLesson, draft };
  renderHome();
})();
