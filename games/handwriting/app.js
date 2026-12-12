/* Write It! Handwriting practice. Screens, tracing canvas, sentence and speech modes. */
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
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode: progress just won't stick */ } };
  const S = save.settings;

  // ───────────── sound (starts after the first tap, an iOS rule) ─────────────
  let actx = null;
  function tone(freq, dur, when, vol) {
    if (!S.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + (when || 0);
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + 0.05);
    } catch (e) { /* no audio, fine */ }
  }
  const sfx = {
    stroke: () => tone(660, 0.12, 0, 0.08),
    glyph: n => [523, 659, 784].slice(0, n).forEach((f, i) => tone(f, 0.22, i * 0.09, 0.12)),
    oops: () => tone(220, 0.18, 0, 0.06),
    done: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, i * 0.11, 0.12))
  };

  // ───────────── helpers ─────────────
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const starStr = n => '★'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n));
  const lessonIndex = id => lessons.findIndex(l => l.id === id);
  const unlocked = id => {
    if (S.unlockAll) return true;
    const i = lessonIndex(id);
    return i <= 0 || (save.stars[lessons[i - 1].id] || 0) >= 1;
  };
  function toast(msg, ms) {
    let t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), ms || 1800);
  }
  const lessonTitle = l => `${l.kind}: ${l.title}`;
  const keyLabel = k => (k.startsWith('shape:') ? window.HW.glyphs.nameOf(k) : k);

  // ───────────── screens ─────────────
  let screen = 'home';
  let draft = { text: '', level: 3, guide: 2 };
  let freeLevel = 3;

  function go(name, arg) {
    stopPlay();
    screen = name;
    if (name === 'home') renderHome();
    else if (name === 'map') renderMap();
    else if (name === 'free') renderFree();
    else if (name === 'sentence') renderSentence();
    else if (name === 'play') startPlay(arg);
  }

  function renderHome() {
    const total = lessons.length, done = lessons.filter(l => (save.stars[l.id] || 0) >= 1).length;
    const stars = lessons.reduce((a, l) => a + (save.stars[l.id] || 0), 0);
    app.className = 'screen home';
    app.innerHTML = `
      <button class="gear" data-act="grownup" aria-label="For grown-ups">⚙︎</button>
      <h1 class="logo"><span>W</span>rite <span>It!</span></h1>
      <p class="sub">${stars} ★ earned · ${done} of ${total} lessons done</p>
      <div class="cards">
        <button class="card c1" data-act="map"><b>Letters &amp; numbers</b><i>Follow the path, from giant to tiny</i></button>
        <button class="card c2" data-act="free"><b>Pick a letter</b><i>Practise any letter or number</i></button>
        <button class="card c3" data-act="sentence"><b>My sentence</b><i>Type it or say it, then trace it</i></button>
      </div>`;
  }

  function renderMap() {
    let nextShown = false;
    let html = `<header class="bar"><button class="btn ghost" data-act="home">‹ Home</button><h2>Letters &amp; numbers</h2><span></span></header><div class="map">`;
    LEVELS.forEach(L => {
      html += `<section class="level"><h3><span class="lvl">Level ${L.n}</span> ${L.name} <small>${L.H >= 150 ? 'big, slow letters' : L.H >= 100 ? 'getting smaller' : L.H >= 68 ? 'small and neat' : 'tiny and tidy'}</small></h3><div class="lessons">`;
      lessons.filter(l => l.level === L.n).forEach(l => {
        const st = save.stars[l.id] || 0, open = unlocked(l.id);
        let cls = 'lesson';
        if (!open) cls += ' locked';
        else if (!st && !nextShown) { cls += ' next'; nextShown = true; }
        html += `<button class="${cls}" data-act="lesson" data-id="${l.id}" ${open ? '' : 'disabled'}>
          <small>${l.kind}</small><b>${esc(l.title)}</b><span class="keys">${l.keys.map(k => esc(keyLabel(k))).join(' ')}</span>
          <span class="st">${open ? starStr(st) : '🔒'}</span></button>`;
      });
      html += `</div></section>`;
    });
    app.className = 'screen';
    app.innerHTML = html + `</div>`;
    const nx = app.querySelector('.lesson.next'); if (nx) nx.scrollIntoView({ block: 'center' });
  }

  function renderFree() {
    const tabs = ['Capitals', 'Lowercase', 'Numbers', 'Shapes'];
    const kind = renderFree.kind || 'Capitals';
    const keys = GROUPS.filter(g => g.kind === kind).flatMap(g => g.keys);
    app.className = 'screen';
    app.innerHTML = `<header class="bar"><button class="btn ghost" data-act="home">‹ Home</button><h2>Pick a letter</h2><span></span></header>
      <div class="chips">${tabs.map(t => `<button class="chip ${t === kind ? 'on' : ''}" data-act="kind" data-kind="${t}">${t}</button>`).join('')}</div>
      <div class="chips">Size: ${LEVELS.map(L => `<button class="chip ${L.n === freeLevel ? 'on' : ''}" data-act="flevel" data-n="${L.n}">${L.n} ${L.name}</button>`).join('')}</div>
      <div class="grid">${keys.map(k => `<button class="key" data-act="freekey" data-k="${esc(k)}">${esc(keyLabel(k))}</button>`).join('')}</div>`;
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

  function renderSentence() {
    const recent = save.recent || [];
    app.className = 'screen';
    app.innerHTML = `<header class="bar"><button class="btn ghost" data-act="home">‹ Home</button><h2>My sentence</h2><span></span></header>
      <div class="sent">
        <label for="txt">Type a sentence for her to trace:</label>
        <textarea id="txt" maxlength="140" rows="3" placeholder="The cat sat on the mat.">${esc(draft.text)}</textarea>
        <div class="speakrow">
          ${SR ? `<button class="btn mic" data-act="speak" id="mic">🎤 Say it</button>` : `<span class="note">Speaking a sentence is not available in this browser. Type it instead.</span>`}
          <span id="heard" class="note"></span>
        </div>
        <div class="chips">Size: ${LEVELS.map(L => `<button class="chip ${L.n === draft.level ? 'on' : ''}" data-act="slevel" data-n="${L.n}">${L.n} ${L.name}</button>`).join('')}</div>
        <div class="chips">Guide: ${[[2, 'Full dots'], [1, 'Faint dots'], [0.5, 'Start dots only'], [0, 'From memory']].map(([v, n]) => `<button class="chip ${v === draft.guide ? 'on' : ''}" data-act="sguide" data-v="${v}">${n}</button>`).join('')}</div>
        ${recent.length ? `<div class="chips recent">Recent: ${recent.map((r, i) => `<button class="chip" data-act="recent" data-i="${i}">${esc(r.length > 28 ? r.slice(0, 27) + '…' : r)}</button>`).join('')}</div>` : ''}
        <p class="note" id="skipnote"></p>
        <button class="btn big" data-act="trace">Trace it ›</button>
      </div>`;
    $('#txt').addEventListener('input', e => { draft.text = e.target.value; });
  }

  // ───────────── speech ─────────────
  let rec = null;
  function speak() {
    if (!SR) return;
    const mic = $('#mic'), heard = $('#heard');
    if (rec) { try { rec.abort(); } catch (e) { /* already stopped */ } rec = null; }
    rec = new SR();
    rec.lang = 'en-CA'; rec.interimResults = false; rec.continuous = false; rec.maxAlternatives = 1;
    mic.classList.add('live'); mic.textContent = '🎤 Listening…'; heard.textContent = '';
    const finish = () => { mic.classList.remove('live'); mic.textContent = '🎤 Say it'; };
    rec.onresult = ev => {
      const t = cleanSpoken(ev.results[0][0].transcript);
      draft.text = t.slice(0, 140);
      const ta = $('#txt'); if (ta) ta.value = draft.text;
      heard.textContent = 'I heard that. Fix any words, then tap Trace it.';
    };
    rec.onerror = ev => {
      finish();
      heard.textContent = ev.error === 'not-allowed' || ev.error === 'service-not-allowed'
        ? 'The microphone is off. A grown-up can allow it in Settings, or type the sentence.'
        : ev.error === 'no-speech' ? 'I did not hear anything. Tap the mic and try again.' : 'That did not work. Try again, or type it.';
    };
    rec.onend = finish;
    try { rec.start(); } catch (e) { finish(); heard.textContent = 'Try again in a moment.'; }
  }

  // ───────────── the practice session ─────────────
  let P = null; // current session
  let cv, ctx, wrap, dpr = 1, raf = 0;
  const ink = { pts: [], id: null, type: 'mouse', active: false };
  let penSeen = false, fadeInk = null, msg = null, msgUntil = 0, hintUntil = 0;
  let sessionStart = 0, nudged = false;

  function startPlay(spec) {
    // spec: { title, items, H, mode, lessonId, nextId }
    P = {
      spec, H: spec.H, cursor: 0, strokeIdx: 0,
      inst: [], lay: null, page: 0, perPage: 1, pad: 0, w: 0, h: 0, done: false
    };
    app.className = 'screen play';
    app.innerHTML = `<header class="bar"><button class="btn ghost" data-act="${spec.back}">‹ Back</button><h2 id="ptitle">${esc(spec.title)}</h2><span id="pprog" class="prog"></span></header>
      <div id="stage"><canvas id="cv"></canvas></div>
      <footer class="tools"><button class="btn ghost" data-act="hint">Show me</button><button class="btn ghost" data-act="redo">Try this one again</button><button class="btn ghost" data-act="skip">Skip</button></footer>`;
    wrap = $('#stage'); cv = $('#cv'); ctx = cv.getContext('2d');
    ink.pts = []; ink.active = false; fadeInk = null; msg = null; hintUntil = 0;
    sessionStart = sessionStart || Date.now();
    bindCanvas();
    sizeAndLayout(true);
  }
  function stopPlay() {
    P = null; cancelAnimationFrame(raf); raf = 0;
    window.removeEventListener('resize', onResize);
  }
  const onResize = () => { if (P) sizeAndLayout(false); };

  function sizeAndLayout(first) {
    const r = wrap.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    P.w = Math.max(320, Math.floor(r.width)); P.h = Math.max(200, Math.floor(r.height));
    cv.width = P.w * dpr; cv.height = P.h * dpr; cv.style.width = P.w + 'px'; cv.style.height = P.h + 'px';
    // never let a letter be taller than the screen can hold
    const H = Math.min(P.spec.H, Math.floor((P.h - 20) / 1.9));
    P.H = H;
    P.pad = Math.round(0.2 * H);
    P.lay = C.layout(P.spec.items, GLYPHS, H, P.w, 24);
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
    draw();
  }

  function updatePage() {
    const cur = P.flat[P.cursor];
    const line = cur ? cur.line : P.lay.lines.length - 1;
    P.page = Math.floor(line / P.perPage) * P.perPage;
    const oy = P.pad - (P.lay.lines[P.page] ? P.lay.lines[P.page].y : 0);
    P.flat.forEach(it => { it.px = it.strokes.map(s => s.map(p => ({ x: p.x, y: p.y + oy + P.lay.lines[it.line].y }))); });
    const prog = $('#pprog');
    if (prog) prog.textContent = `${Math.min(P.cursor + 1, P.flat.length)} of ${P.flat.length}`;
  }

  function invalidate() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); }

  const COL = { top: '#b9c8de', mid: '#cfdaea', base: '#4a78b8', guide: '#5c7fb0', hi: '#fff3b8' };

  function effLevel(it) {
    const s = P.inst[it.i];
    if (s.done) return -1;
    let g = s.guideLevel;
    if (s.fails >= 2) g = Math.max(g, 2);
    if (it.i === P.cursor && hintUntil > Date.now()) g = Math.max(g, 2);
    return g;
  }
  function dottedPath(poly, width, gap) {
    ctx.beginPath(); ctx.moveTo(poly[0].x, poly[0].y);
    for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
    ctx.lineWidth = width; ctx.setLineDash([0.01, gap]); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.setLineDash([]);
  }
  function badge(p, n, big, color) {
    const r = Math.max(big ? 11 : 8, P.H * (big ? 0.075 : 0.055));
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fillStyle = color; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = `700 ${Math.round(r * 1.15)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(n), p.x, p.y + 1);
  }
  function arrow(p, q, color) {
    const a = Math.atan2(q.y - p.y, q.x - p.x), L = Math.max(10, P.H * 0.09);
    ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(a); ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-L, -L * 0.55); ctx.lineTo(-L, L * 0.55); ctx.closePath(); ctx.fill(); ctx.restore();
  }

  function draw() {
    if (!P || !ctx) return;
    const H = P.H;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, P.w, P.h);
    const oy = P.pad - (P.lay.lines[P.page] ? P.lay.lines[P.page].y : 0);
    const visible = P.lay.lines.slice(P.page, P.page + P.perPage);

    // ruled lines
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
      if (isCur) {
        ctx.fillStyle = COL.hi; ctx.globalAlpha = 0.55;
        ctx.fillRect(it.x - 0.12 * H, P.lay.lines[it.line].y + oy - 0.12 * H, it.w + 0.24 * H, H * 1.75);
        ctx.globalAlpha = 1;
      }
      const g = effLevel(it);
      // guide
      if (g >= 1) {
        ctx.strokeStyle = g >= 2 ? COL.guide : 'rgba(92,127,176,0.38)';
        it.px.forEach((st, si) => { if (!(isCur && si < P.strokeIdx)) dottedPath(st, width, gap); });
      }
      // accepted ink
      s.inks.forEach(k => { ctx.strokeStyle = k.color; ctx.lineWidth = inkW; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); k.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); });
      // start dots and the arrow for the stroke she is on
      if (isCur) {
        if (g >= 0.5) {
          it.px.forEach((st, si) => { if (si > P.strokeIdx && g >= 2) badge(st[0], si + 1, false, '#8fb3de'); });
          const cs = it.px[P.strokeIdx];
          if (cs) {
            const q = C.pointAt(cs, Math.min(C.polyLen(cs) * 0.5, H * 0.2));
            if (C.polyLen(cs) > H * 0.12) arrow(cs[0], q, 'rgba(46,158,94,0.85)');
            badge(cs[0], P.strokeIdx + 1, true, '#2f9e5e');
          }
        }
      }
      // finished: stars
      if (s.done && s.stars) {
        const fs = Math.max(11, H * 0.13);
        ctx.font = `${fs}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#f0a81e';
        ctx.fillText('★'.repeat(s.stars), it.x + it.w / 2, P.lay.lines[it.line].y + oy + H * 1.62);
      }
    });

    // hint: a dot that travels along the guide
    if (hintUntil > Date.now() && P.flat[P.cursor] && P.flat[P.cursor].px[P.strokeIdx]) {
      const st = P.flat[P.cursor].px[P.strokeIdx], t = ((Date.now() % 1800) / 1800), L = C.polyLen(st);
      const p = C.pointAt(st, L * t);
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(8, H * 0.06), 0, 7); ctx.fillStyle = '#e8572a'; ctx.fill();
      invalidate();
    }
    // the stroke being drawn
    const drawPts = ink.active ? ink.pts : (fadeInk ? fadeInk.pts : null);
    if (drawPts && drawPts.length > 1) {
      let a = 1, color = '#243b6b';
      if (!ink.active && fadeInk) { a = Math.max(0, 1 - (Date.now() - fadeInk.t) / 700); color = '#d0583c'; if (a <= 0) fadeInk = null; else invalidate(); }
      ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = inkW; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); drawPts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); ctx.globalAlpha = 1;
    }
    // a gentle message
    if (msg && Date.now() < msgUntil) {
      ctx.font = '600 22px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const w = ctx.measureText(msg).width + 36, x = P.w / 2 - w / 2, y = P.h - 52;
      ctx.fillStyle = 'rgba(36,59,107,0.92)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, 40, 20) : ctx.rect(x, y, w, 40); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(msg, P.w / 2, y + 21);
      setTimeout(invalidate, msgUntil - Date.now() + 20);
    }
  }
  function say(text, ms) { msg = text; msgUntil = Date.now() + (ms || 2200); invalidate(); }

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
      fadeInk = null; msg = null;
      invalidate();
    });
    cv.addEventListener('pointermove', e => {
      if (!ink.active || e.pointerId !== ink.id) return;
      e.preventDefault();
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      (evs.length ? evs : [e]).forEach(ev => ink.pts.push(pos(ev)));
      invalidate();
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

  const REASONS = {
    start: 'Start at the green dot',
    direction: 'Go the way the arrow points',
    short: 'Keep going to the end',
    wobbly: 'Nice and slow. Try again',
    tiny: ''
  };

  function finishStroke(cancelled) {
    const it = P.flat[P.cursor]; if (!it) return;
    const s = P.inst[it.i], guide = it.px[P.strokeIdx];
    const tol = C.tolerance(P.H, S.difficulty, ink.type);
    const pts = ink.pts.filter((p, i, a) => i === 0 || C.dist(p, a[i - 1]) > 0.5);
    const isDot = C.polyLen(guide) < tol * 1.5;           // dots (i, j, . ! ?) are taps, not lines
    if (cancelled || pts.length < (isDot ? 1 : 2)) { ink.pts = []; invalidate(); return; }
    const r = C.gradeStroke(pts, guide, tol);
    if (r.accepted) {
      s.scores.push(r.score);
      s.inks.push({ pts, color: r.score >= 0.86 ? '#2f9e5e' : r.score >= 0.72 ? '#5fae4c' : '#d9a21f' });
      ink.pts = []; sfx.stroke();
      P.strokeIdx++;
      if (P.strokeIdx >= it.px.length) finishGlyph(it, s);
    } else {
      s.retries++; s.fails++;
      fadeInk = { pts, t: Date.now() }; ink.pts = [];
      if (REASONS[r.reason]) say(REASONS[r.reason]);
      sfx.oops();
    }
    invalidate();
  }

  function finishGlyph(it, s) {
    const score = C.glyphScore(s.scores, s.retries);
    s.done = true; s.stars = C.starsFor(score); s.score = score;
    sfx.glyph(s.stars);
    P.strokeIdx = 0; P.cursor++;
    if (P.cursor >= P.flat.length) { P.done = true; setTimeout(finishLesson, 700); }
    else updatePage();
    if (!nudged && Date.now() - sessionStart > 20 * 60 * 1000) { nudged = true; setTimeout(() => toast('Great work! A stretch break could feel good.', 4000), 900); }
  }

  function finishLesson() {
    if (!P) return;
    const scores = P.inst.map(s => s.score || 0);
    const mean = scores.reduce((a, b) => a + b, 0) / Math.max(1, scores.length);
    const stars = C.starsFor(mean);
    const sp = P.spec;
    if (sp.lessonId) { save.stars[sp.lessonId] = Math.max(save.stars[sp.lessonId] || 0, stars); persist(); }
    if (sp.mode === 'text') { persist(); }
    sfx.done();
    const hasNext = sp.nextId && lessonIndex(sp.nextId) >= 0;
    const ov = document.createElement('div');
    ov.className = 'modal win'; ov.id = 'win';
    ov.innerHTML = `<div class="sheet"><h2>${stars === 3 ? 'Wonderful writing!' : stars === 2 ? 'Great job!' : 'You did it!'}</h2>
      <div class="bigstars">${starStr(stars)}</div>
      <div class="actions">
        <button class="btn ghost" data-act="again">Do it again</button>
        <button class="btn ghost" data-act="${sp.back}">${sp.back === 'map' ? 'Back to the path' : 'Back'}</button>
        ${hasNext && unlocked(sp.nextId) ? `<button class="btn" data-act="lesson" data-id="${sp.nextId}">Next lesson ›</button>` : ''}
      </div></div>`;
    document.body.appendChild(ov);
    win.spec = sp;
  }
  const win = { spec: null };

  function startLesson(id) {
    const l = lessons[lessonIndex(id)]; if (!l) return;
    const L = LEVELS[l.level - 1];
    go('play', {
      title: `Level ${L.n} · ${lessonTitle(l)}`,
      items: C.lessonItems(l.keys, L.fade), H: L.H, mode: 'lesson', lessonId: l.id,
      nextId: (lessons[lessonIndex(id) + 1] || {}).id, back: 'map'
    });
  }

  function startText() {
    const text = draft.text.trim();
    if (!text) { toast('Type or say a sentence first'); return; }
    const L = LEVELS[draft.level - 1];
    const { items, skipped } = C.textItems(text, GLYPHS, draft.guide);
    if (!items.some(i => i.key)) { toast('I can only trace letters, numbers and . , ! ? \' -'); return; }
    save.recent = [text].concat((save.recent || []).filter(r => r !== text)).slice(0, 5); persist();
    if (skipped.length) toast('I skipped: ' + skipped.join(' '), 2600);
    go('play', { title: 'My sentence', items, H: L.H, mode: 'text', back: 'sentence' });
  }

  // ───────────── clicks ─────────────
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    const w = $('#win'); if (w && ['again', 'map', 'sentence', 'free', 'home', 'lesson'].includes(act)) w.remove();
    switch (act) {
      case 'home': case 'map': case 'free': case 'sentence': go(act); break;
      case 'grownup': openGrownup(); break;
      case 'lesson': startLesson(b.dataset.id); break;
      case 'kind': renderFree.kind = b.dataset.kind; renderFree(); break;
      case 'flevel': freeLevel = +b.dataset.n; renderFree(); break;
      case 'freekey': {
        const L = LEVELS[freeLevel - 1], k = b.dataset.k;
        go('play', { title: `Level ${L.n} · ${keyLabel(k)}`, items: C.lessonItems([k], L.fade), H: L.H, mode: 'free', back: 'free' });
        break;
      }
      case 'slevel': draft.level = +b.dataset.n; renderSentence(); break;
      case 'sguide': draft.guide = +b.dataset.v; renderSentence(); break;
      case 'recent': draft.text = save.recent[+b.dataset.i]; renderSentence(); break;
      case 'speak': speak(); break;
      case 'trace': startText(); break;
      case 'hint': hintUntil = Date.now() + 4500; invalidate(); break;
      case 'redo': if (P) { const s = P.inst[P.cursor]; if (s) { s.inks = []; s.scores = []; s.retries = 0; P.strokeIdx = 0; invalidate(); } } break;
      case 'skip': if (P && !P.done) { const it = P.flat[P.cursor]; const s = P.inst[P.cursor]; s.done = true; s.stars = 0; s.score = 0; s.skipped = true; P.strokeIdx = 0; P.cursor++; if (P.cursor >= P.flat.length) { P.done = true; finishLesson(); } else updatePage(); invalidate(); } break;
      case 'again': if (win.spec) go('play', win.spec); break;
    }
  });

  // ───────────── grown-up panel ─────────────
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
    } else { $('#gate-a').value = ''; toast('Not quite. Ask a grown-up'); }
  });
  const bindSet = (id, key, prop) => $(id).addEventListener('change', e => { S[key] = e.target[prop || 'value']; persist(); if (P) invalidate(); });
  bindSet('#set-diff', 'difficulty'); bindSet('#set-palm', 'palm', 'checked'); bindSet('#set-sound', 'sound', 'checked'); bindSet('#set-unlock', 'unlockAll', 'checked'); bindSet('#set-lines', 'lines');
  $('#gu-close').addEventListener('click', () => { $('#grownup').hidden = true; if (screen === 'map') renderMap(); });
  $('#reset-progress').addEventListener('click', () => { if (confirm('Clear all of her stars?')) { save.stars = {}; persist(); $('#grownup').hidden = true; go('home'); } });

  // iOS: stop the page rubber-banding under the pencil
  document.addEventListener('touchmove', e => { if (e.target.closest('#stage')) e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', e => e.preventDefault());

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });

  // test hook (also handy for debugging): window.HW.app
  window.HW.app = { get P() { return P; }, go, save, S, startLesson, draft };
  renderHome();
})();
