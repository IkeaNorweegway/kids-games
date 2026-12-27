/* Mazes and connect-the-dots screens for Write It. Picture-only, like the rest of the app.
 * Uses the helpers app.js shares on window.HW.ui and the logic in puzzles.js.
 * Maze It (games/mazes/) plays its big mazes on the same screen: it sets its own window.HW.ui and maze list. */
(function () {
  'use strict';
  const U = window.HW.ui, Z = window.HW.puzzles;
  const { icon, btn, star, starRow, sfx, say, S, app } = U;
  const $ = s => document.querySelector(s);
  const pz = kind => { const s = U.save; s.pz = s.pz || {}; s.pz[kind] = s.pz[kind] || {}; return s.pz[kind]; };
  const list = kind => (kind === 'maze' ? Z.MAZES : Z.PICTURES);
  const open = (kind, i) => S.unlockAll || i === 0 || (pz(kind)[list(kind)[i - 1].id] || 0) >= 1 || (pz(kind)[list(kind)[i].id] || 0) >= 1;
  const EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  const COL = { wall: '#a9bdd6', floor: '#f7fafd', walked: '#eaf7f1', line: '#7fcfae', oops: '#eaa9a0', dot: '#9fbbdc', ink: '#6f8fc0', num: '#5d7090', guide: 'rgba(159,187,220,0.55)' };

  // ───────────── little pictures for the path ─────────────
  // is this cell part of the maze? (Maze It has shaped mazes)
  const has = (m, x, y) => x >= 0 && y >= 0 && x < m.cols && y < m.rows && (!m.inside || m.inside[y * m.cols + x]);
  function floorPath(m, s) {
    let d = '';
    for (let c = 0; c < m.open.length; c++) if (has(m, c % m.cols, Math.floor(c / m.cols))) d += `M${(c % m.cols) * s} ${Math.floor(c / m.cols) * s}h${s}v${s}h-${s}z`;
    return d;
  }
  function wallPath(m, s, ox, oy) {
    let d = '';
    const L = (x1, y1, x2, y2) => { d += `M${(ox + x1 * s).toFixed(1)} ${(oy + y1 * s).toFixed(1)}L${(ox + x2 * s).toFixed(1)} ${(oy + y2 * s).toFixed(1)}`; };
    for (let c = 0; c < m.open.length; c++) {
      const x = c % m.cols, y = Math.floor(c / m.cols), o = m.open[c];
      if (!has(m, x, y)) continue;
      if (!(o & Z.N)) L(x, y, x + 1, y);
      if (!(o & Z.W)) L(x, y, x, y + 1);
      if (!has(m, x + 1, y)) L(x + 1, y, x + 1, y + 1);
      if (!has(m, x, y + 1)) L(x, y + 1, x + 1, y + 1);
    }
    return d;
  }
  function mazeThumb(it) {
    const m = Z.mazeFor(it, it.seed), s = 10;
    const w = it.cols * s, h = it.rows * s;
    const mark = (c, ch) => { const p = Z.centre(m, c); return `<text x="${p.x * s}" y="${p.y * s}" font-size="${s * 0.72}" text-anchor="middle" dominant-baseline="central">${ch}</text>`; };
    return `<svg viewBox="-3 -3 ${w + 6} ${h + 6}" aria-hidden="true">${m.inside ? `<path d="${floorPath(m, s)}" class="mf"/>` : ''}<path d="${wallPath(m, s, 0, 0)}" class="mw"/>
      ${mark(m.start, it.who)}${mark(m.end, it.goal)}</svg>`;
  }
  const ptsAttr = pts => pts.map(p => p.join(',')).join(' ');
  function extrasSVG(pic) {
    return (pic.extras || []).map(e => (e.dot ? `<circle cx="${e.dot[0]}" cy="${e.dot[1]}" r="2.6" class="dx"/>` : `<polyline points="${ptsAttr(e)}" class="dl"/>`)).join('');
  }
  function dotsThumb(pic, done) {
    if (done) return `<svg viewBox="-4 -4 108 108" aria-hidden="true"><polygon points="${ptsAttr(pic.pts)}" fill="${pic.color}" class="dl"/>${extrasSVG(pic)}</svg>`;
    return `<svg viewBox="-4 -4 108 108" aria-hidden="true">${pic.pts.map((p, k) => `<circle cx="${p[0]}" cy="${p[1]}" r="${k ? 3 : 4.2}" class="${k ? 'dd' : 'd1'}"/>`).join('')}</svg>`;
  }

  // ───────────── the two paths ─────────────
  function picker(kind) {
    stop();
    let nextShown = false;
    const tiles = list(kind).map((it, i) => {
      const st = pz(kind)[it.id] || 0, ok = open(kind, i);
      let cls = 'pzt ' + (kind === 'maze' ? 'k-mint' : 'k-sun');
      if (!ok) cls += ' locked';
      else if (!st && !nextShown) { cls += ' next'; nextShown = true; }
      return `<button class="${cls}" data-act="pz-play" data-kind="${kind}" data-i="${i}" ${ok ? '' : 'disabled'} aria-label="${kind === 'maze' ? 'Maze' : 'Dots'} ${i + 1}">
        <span class="pic">${kind === 'maze' ? mazeThumb(it) : dotsThumb(it, st > 0)}</span><span class="st">${ok ? starRow(st) : icon('lock')}</span></button>`;
    }).join('');
    app.className = 'screen';
    app.innerHTML = `<header class="bar">${btn('home', 'back', 'Back')}<span class="starcount">${star(true)}<b>${U.totalStars()}</b></span></header><div class="pzgrid">${tiles}</div>`;
    const nx = app.querySelector('.pzt.next'); if (nx) nx.scrollIntoView({ block: 'center' });
  }

  // ───────────── playing one puzzle ─────────────
  let G = null, cv, ctx, wrap, dpr = 1, raf = 0, last = 0, penSeen = false;
  const pen = { active: false, id: null, type: 'mouse' };

  // tall: hard mazes stand upright on an upright screen, so the paths stay wide enough
  function play(kind, i, seed, tall) {
    stop();
    const item = list(kind)[i]; if (!item) return;
    G = { kind, i, item, done: false, hinted: false, stray: [], fade: null, hint: null, nudge: 0, bumpsSeen: 0 };
    if (kind === 'maze') { G.seed = seed == null ? Math.floor(Math.random() * 1e9) : seed; G.tall = tall == null ? innerHeight > innerWidth : tall; G.maze = Z.mazeFor(item, G.seed, G.tall); G.T = Z.mazeTracker(G.maze); G.gotSeen = new Set(); G.pops = []; }
    else G.T = Z.dotsTracker(item);
    app.className = 'screen play';
    app.innerHTML = `<header class="bar">${btn(kind === 'maze' ? 'mazes' : 'dots', 'back', 'Back')}${tray('got')}<span class="starcount">${star(true)}<b>${U.totalStars()}</b></span></header>
      <div id="stage"><canvas id="cv"></canvas></div>
      <footer class="tools">${btn('pz-hint', 'watch', 'Show me', '', 'big2')}${btn('pz-redo', 'replay', 'Try again', '', 'big2')}${btn('pz-say', 'speaker', 'Say it', '', 'big2')}</footer>`;
    wrap = $('#stage'); cv = $('#cv'); ctx = cv.getContext('2d');
    bind(); size();
    window.addEventListener('resize', size);
    if (kind === 'maze') say(item.line);
    raf = requestAnimationFrame(loop);
  }
  // the things to collect, one slot each, the same kinds side by side; they light up once picked up
  function tray(cls) {
    const items = G.kind === 'maze' && G.maze.items;
    if (!items) return '<span></span>';
    return `<span class="${cls}" aria-hidden="true">${items.map((x, k) => [x.ch, k]).sort().map(([ch, k]) => `<i class="emo ${G.T.got.has(k) ? 'on' : ''}" data-k="${k}">${ch}</i>`).join('')}</span>`;
  }
  function collect() {
    for (const k of G.T.got) {
      if (G.gotSeen.has(k)) continue;
      G.gotSeen.add(k);
      G.pops.push({ k, t: performance.now() });
      const slot = app.querySelector(`.got [data-k="${k}"]`); if (slot) slot.classList.add('on');
      (sfx.get || sfx.stroke)(G.gotSeen.size);
    }
  }
  function stop() {
    G = null; cancelAnimationFrame(raf); raf = 0; pen.active = false;
    window.removeEventListener('resize', size);
    const w = $('#pzwin'); if (w) w.remove();
  }

  function size() {
    if (!G || !wrap) return;
    const r = wrap.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    const w = Math.max(320, Math.floor(r.width)), h = Math.max(200, Math.floor(r.height));
    cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px';
    G.w = w; G.h = h;
    if (G.kind === 'maze') {
      const m = G.maze, pad = 24, cell = Math.floor(Math.min((w - 2 * pad) / m.cols, (h - 2 * pad) / m.rows));
      G.geo = { s: cell, ox: Math.round((w - cell * m.cols) / 2), oy: Math.round((h - cell * m.rows) / 2) };
    } else {
      const box = Math.min(w - 40, h - 56), s = box / 100;
      G.geo = { s, ox: Math.round((w - box) / 2), oy: Math.round((h - box) / 2) };
      // dots: catch radius and how far off the line counts as wandering, at least a fingertip wide
      G.T.hit = Math.max(6.5, 26 / s); G.T.stray = Math.max(11, 42 / s);
    }
  }
  const toU = p => ({ x: (p.x - G.geo.ox) / G.geo.s, y: (p.y - G.geo.oy) / G.geo.s });
  const toPx = p => ({ x: G.geo.ox + p.x * G.geo.s, y: G.geo.oy + p.y * G.geo.s });

  // ───────────── input ─────────────
  function bind() {
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    cv.addEventListener('pointerdown', e => {
      if (!G || G.done) return;
      if (e.pointerType === 'pen') penSeen = true;
      if (S.palm && penSeen && e.pointerType !== 'pen') return;      // palm rejection, same switch as the letters
      if (pen.active) return;
      e.preventDefault();
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* fine */ }
      const p = pos(e);
      if (G.kind === 'dots') G.T.hit = Math.max(6.5, (e.pointerType === 'pen' ? 22 : 30) / G.geo.s);
      const r = G.T.begin(toU(p));
      if (!r) { G.nudge = performance.now(); return; }                 // not on the line yet: the place to start pulses
      pen.active = true; pen.id = e.pointerId; pen.type = e.pointerType;
      G.fade = null; G.hint = null;
      if (r === 'start') { sfx.stroke(); say('1'); }
    });
    cv.addEventListener('pointermove', e => {
      if (!pen.active || e.pointerId !== pen.id || !G) return;
      e.preventDefault();
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      for (const ev of (evs.length ? evs : [e])) { feed(pos(ev)); if (!pen.active || !G || G.done) break; }
    });
    const end = e => {
      if (!pen.active || e.pointerId !== pen.id || !G) return;
      e.preventDefault();
      pen.active = false;
      // stopped part-way to the next dot: that bit of line fades (not the scrap left on a dot just reached)
      if (G.kind === 'dots' && !G.done && G.T.cur >= 0) {
        const a = G.item.pts[G.T.cur], far = G.T.ink.some(q => Math.hypot(q.x - a[0], q.y - a[1]) > G.T.hit * 1.3);
        if (far) G.fade = { pts: G.T.ink.map(toPx), t: performance.now() };
      }
      if (G.stray.length) { G.fade = { pts: G.stray, t: performance.now() }; G.stray = []; }
      G.T.end();
    };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('contextmenu', e => e.preventDefault());
  }

  function feed(p) {
    const T = G.T, r = T.step(toU(p));
    if (G.kind === 'maze') {
      if (r === 'bump' || r === 'blocked') G.stray.push(p);
      else if (G.stray.length) { G.fade = { pts: G.stray, t: performance.now() }; G.stray = []; }
      if (T.bumps > G.bumpsSeen) { G.bumpsSeen = T.bumps; sfx.oops(); }
      collect();
      if (r === 'done') finish();
    } else {
      if (r === 'reach' || r === 'done') { sfx.stroke(); say(String(T.cur + 1)); }
      if (r === 'stray') { G.fade = { pts: T.ink.map(toPx).concat([p]), t: performance.now() }; T.ink = []; pen.active = false; sfx.oops(); }
      if (r === 'done') finish();
    }
  }

  function finish() {
    G.done = true; G.doneAt = performance.now(); pen.active = false;
    const kind = G.kind, item = G.item;
    const stars = kind === 'maze' ? Z.mazeStars(G.T.bumps, G.hinted, item.slack, (G.maze.items || []).length - G.T.got.size) : Z.dotsStars(G.T.strays, G.hinted);
    G.stars = stars;
    pz(kind)[item.id] = Math.max(pz(kind)[item.id] || 0, stars); U.persist();
    sfx.done();
    if (kind === 'dots') setTimeout(() => { if (G && G.item === item) say(item.name); }, 500);
    const mine = G;
    setTimeout(() => { if (G === mine) winOverlay(stars); }, kind === 'maze' ? 1100 : 1900);
  }
  function winOverlay(stars) {
    const kind = G.kind, n = list(kind).length, hasNext = G.i + 1 < n && open(kind, G.i + 1);
    const ov = document.createElement('div');
    ov.className = 'modal win'; ov.id = 'pzwin';
    ov.innerHTML = `<div class="sheet"><div class="bigstars">${[1, 2, 3].map(i => `<span style="animation-delay:${(i - 1) * 0.25}s">${star(i <= stars)}</span>`).join('')}</div>
      ${kind === 'maze' && G.maze.items ? tray('found') : ''}<div class="actions">${btn('pz-again', 'replay', 'Again', '', 'big2')}${btn(kind === 'maze' ? 'mazes' : 'dots', 'back', 'Back', '', 'big2')}${hasNext ? btn('pz-next', 'next', 'Next', '', 'big2 go') : ''}</div></div>`;
    document.body.appendChild(ov);
  }

  // ───────────── drawing ─────────────
  function loop(ts) {
    if (!G) return;
    raf = requestAnimationFrame(loop);
    if (ts - last < 30) return;
    last = ts; draw(performance.now());
  }
  function line(pts, color, width, dash) {
    if (!pts || pts.length < 2) return;
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
  }
  function ringPulse(p, r, now, strong) {
    const k = Math.sin(now / 280);
    ctx.beginPath(); ctx.arc(p.x, p.y, r * (1.5 + 0.25 * k) * (strong ? 1.35 : 1), 0, 7);
    ctx.fillStyle = strong ? 'rgba(127,207,174,0.4)' : 'rgba(127,207,174,0.22)'; ctx.fill();
  }
  function emoji(ch, p, size) {
    ctx.font = `${Math.round(size)}px ${EMOJI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000';
    ctx.fillText(ch, p.x, p.y + size * 0.05);
  }
  function fadeLine(now, width) {
    if (!G.fade) return;
    const a = Math.max(0, 1 - (now - G.fade.t) / 800);
    if (a <= 0) { G.fade = null; return; }
    ctx.globalAlpha = a; line(G.fade.pts, COL.oops, width); ctx.globalAlpha = 1;
  }

  function draw(now) {
    if (!G || !ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, G.w, G.h);
    if (G.kind === 'maze') drawMaze(now); else drawDots(now);
  }

  function drawMaze(now) {
    const m = G.maze, T = G.T, { s, ox, oy } = G.geo;
    ctx.fillStyle = COL.floor;
    for (let c = 0; c < m.open.length; c++) { const x = c % m.cols, y = Math.floor(c / m.cols); if (has(m, x, y)) ctx.fillRect(ox + x * s, oy + y * s, s, s); }
    ctx.fillStyle = COL.walked;
    T.path.forEach(c => ctx.fillRect(ox + (c % m.cols) * s, oy + Math.floor(c / m.cols) * s, s, s));
    // the way to go, when she asks: a green trail runs from where she is to the finish
    if (G.hint) {
      const t = now - G.hint.t0, pts = G.hint.cells.map(c => toPx(Z.centre(m, c)));
      const f = Math.min(1, t / G.hint.dur), a = t > G.hint.dur + 1500 ? Math.max(0, 1 - (t - G.hint.dur - 1500) / 600) : 1;
      if (a <= 0) G.hint = null;
      else { ctx.globalAlpha = a; line(pts.slice(0, Math.max(2, Math.ceil(pts.length * f))), 'rgba(127,207,174,0.6)', Math.max(4, s * 0.1), [0.01, Math.max(9, s * 0.22)]); ctx.globalAlpha = 1; }
    }
    const wall = new Path2D(wallPath(m, s, ox, oy));
    ctx.strokeStyle = COL.wall; ctx.lineWidth = Math.max(4, s * 0.09); ctx.lineCap = 'round'; ctx.stroke(wall);
    // her line, broken where she lifted or came back from a wall
    const w = Math.max(5, s * 0.15);
    let seg = [];
    T.ink.forEach(q => { if (q.b && seg.length) { line(seg, COL.line, w); seg = []; } seg.push(toPx(q)); });
    line(seg, COL.line, w);
    if (G.stray.length) line(G.stray, COL.oops, w * 0.8);
    fadeLine(now, w * 0.8);
    const goal = toPx(Z.centre(m, m.end)), es = s * 0.62;
    // the things still lying about, gently bobbing; one just picked up floats up and fades
    (m.items || []).forEach((x, k) => {
      if (T.got.has(k)) return;
      const p = toPx(Z.centre(m, x.cell));
      emoji(x.ch, { x: p.x, y: p.y + Math.sin(now / 420 + k) * s * 0.05 }, s * 0.56);
    });
    G.pops = G.pops.filter(q => now - q.t < 600);
    G.pops.forEach(q => {
      const u = Math.max(0, now - q.t) / 600, p = toPx(Z.centre(m, m.items[q.k].cell));
      ctx.globalAlpha = 1 - u; emoji(m.items[q.k].ch, { x: p.x, y: p.y - u * s * 0.9 }, s * (0.6 + u * 0.5)); ctx.globalAlpha = 1;
    });
    if (!G.done) emoji(G.item.goal, { x: goal.x, y: goal.y + Math.sin(now / 400) * s * 0.04 }, es);
    // the animal rides at the front of her line
    const lastInk = T.ink[T.ink.length - 1];
    const who = G.done ? goal : lastInk && T.ink.length ? toPx(lastInk) : toPx(Z.centre(m, T.head()));
    if (!pen.active && !G.done) ringPulse(toPx(lastInk ? lastInk : Z.centre(m, T.head())), es * 0.55, now, now - G.nudge < 1200);
    emoji(G.item.who, who, G.done ? es * (1.1 + 0.1 * Math.sin(now / 150)) : es);
  }

  function drawDots(now) {
    const pic = G.item, T = G.T, { s } = G.geo;
    const P = pic.pts.map(([x, y]) => toPx({ x, y })), n = P.length;
    const f = G.done ? Math.min(1, (now - G.doneAt) / 700) : 0;
    if (G.done) {
      ctx.globalAlpha = 0.9 * f; ctx.beginPath(); P.forEach((p, k) => (k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
      ctx.fillStyle = pic.color; ctx.fill(); ctx.globalAlpha = 1;
    }
    const lw = Math.max(4, s * 1.1);
    // faint guide lines: always on early pictures, and on any line she has missed twice
    for (let k = Math.max(0, T.seg); k < T.segs && !G.done; k++) {
      const showHint = G.hint && G.hint.seg === k;
      if (pic.guide || T.fails[k] >= 2 || showHint) line([P[k], P[(k + 1) % n]], COL.guide, Math.max(3, s * 0.7), [0.01, Math.max(9, s * 2.2)]);
    }
    for (let k = 0; k < T.seg; k++) line([P[k], P[(k + 1) % n]], COL.ink, lw);
    if (G.done) {
      ctx.globalAlpha = f;
      (pic.extras || []).forEach(e => {
        if (e.dot) { const q = toPx({ x: e.dot[0], y: e.dot[1] }); ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(4, s * 2.4), 0, 7); ctx.fillStyle = COL.ink; ctx.fill(); }
        else line(e.map(([x, y]) => toPx({ x, y })), COL.ink, lw * 0.85);
      });
      ctx.globalAlpha = 1;
    }
    if (pen.active && T.ink.length > 1) line(T.ink.map(toPx), COL.line, lw);
    fadeLine(now, lw);
    // a moving dot shows the way to the next number
    if (G.hint && !G.done) {
      const t = (now - G.hint.t0) / 1100;
      if (t > 3 || G.hint.seg !== T.seg) G.hint = null;
      else {
        const a = P[Math.max(0, T.cur)], b = P[T.target()], u = t % 1;
        ctx.beginPath(); ctx.arc(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, Math.max(8, s * 1.8), 0, 7); ctx.fillStyle = '#5fbf98'; ctx.fill();
      }
    }
    // dots and their numbers; the next one pulses
    const r = Math.max(6, s * 1.5), fs = Math.max(15, s * 4.4), tgt = T.target();
    P.forEach((p, k) => {
      const isNext = !G.done && k === tgt, reached = G.done || (T.cur >= 0 && k <= T.cur) || (T.cur >= 0 && k === 0);
      if (isNext && !pen.active) ringPulse(p, r * 1.5, now, now - G.nudge < 1200);
      ctx.beginPath(); ctx.arc(p.x, p.y, isNext ? r * 1.45 : r, 0, 7);
      ctx.fillStyle = isNext || reached ? COL.line : COL.dot; ctx.fill();
      if (G.done && f >= 1) return;
      // number goes on the open side, away from both lines that meet at this dot
      const pa = P[(k + n - 1) % n], pb = P[(k + 1) % n];
      const ua = { x: pa.x - p.x, y: pa.y - p.y }, ub = { x: pb.x - p.x, y: pb.y - p.y };
      const la = Math.hypot(ua.x, ua.y) || 1, lb = Math.hypot(ub.x, ub.y) || 1;
      let dx = -(ua.x / la + ub.x / lb), dy = -(ua.y / la + ub.y / lb);
      if (Math.hypot(dx, dy) < 0.2) { dx = -ua.y / la; dy = ua.x / la; }
      const l = Math.hypot(dx, dy); dx /= l; dy /= l;
      ctx.globalAlpha = G.done ? 1 - f : 1;
      ctx.font = `700 ${Math.round(isNext ? fs * 1.15 : fs)}px ui-rounded, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = isNext ? '#3f9c78' : COL.num;
      ctx.fillText(String(k + 1), p.x + dx * (r + fs * 0.7), p.y + dy * (r + fs * 0.7));
      ctx.globalAlpha = 1;
    });
  }

  // ───────────── taps ─────────────
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (!act.startsWith('pz-')) return;
    const w = $('#pzwin'); if (w) w.remove();
    if (act === 'pz-play') play(b.dataset.kind, +b.dataset.i);
    else if (!G) return;
    else if (act === 'pz-again') play(G.kind, G.i);
    else if (act === 'pz-next') play(G.kind, G.i + 1);
    else if (act === 'pz-redo') { const g = G; play(g.kind, g.i, g.seed, g.tall); }
    else if (act === 'pz-say') {
      if (G.kind === 'maze') say(G.item.line);
      else say(String(G.T.target() + 1));
    } else if (act === 'pz-hint' && !G.done) {
      G.hinted = true;
      if (G.kind === 'maze') {
        // the way to the nearest thing still lying about, then to the finish
        const left = (G.maze.items || []).filter((x, k) => !G.T.got.has(k)).map(x => Z.solveFrom(G.maze, G.T.head(), x.cell)).sort((a, b) => a.length - b.length);
        const cells = left[0] || Z.solveFrom(G.maze, G.T.head()); G.hint = { cells, t0: performance.now(), dur: Math.min(3000, 220 * cells.length) }; }
      else { G.hint = { seg: G.T.seg, t0: performance.now() }; say(String(G.T.target() + 1)); }
    }
  });

  window.HW.screens = Object.assign(window.HW.screens || {}, { mazes: () => picker('maze'), dots: () => picker('dots') });
  window.HW.onLeave = stop;
  window.HW.pz = { get G() { return G; }, play, toPx, toU, open, mazeThumb };
})();
