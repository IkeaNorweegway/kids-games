/* Count It! Early math practice.
 * The question is spoken. She works it out on the mat (ten frames, groups, sharing or colouring, plus a crayon),
 * says the answer, then writes the number with Write It's fading dots.
 * No reading needed: every button is a picture. Numbers and math symbols are the only text on her screens. */
(function () {
  'use strict';
  const M = window.CI.core;
  const C = window.HW.core;
  const { GLYPHS } = window.HW.glyphs;
  const $ = s => document.querySelector(s);
  const app = $('#app');
  const KEY = 'countit-v1';

  // ───────────── saved state ─────────────
  const defaults = {
    stars: 0, levels: {}, writes: {},
    settings: { sound: true, speech: true, guide: 'auto', difficulty: 'easy', palm: true, roundLen: 5, types: { add: true, sub: true, mul: true, div: true, frac: true } }
  };
  let save;
  try { save = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { save = {}; }
  save = Object.assign({}, defaults, save, { settings: Object.assign({}, defaults.settings, save.settings || {}) });
  save.settings.types = Object.assign({}, defaults.settings.types, save.settings.types || {});
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode: progress just will not stick */ } };
  const S = save.settings;
  const levelOf = t => (save.levels[t] && save.levels[t].level) || 1;

  // ───────────── icons ─────────────
  const ICON = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
    play: '<path class="fill" d="M8 5v14l11-7z"/>',
    replay: '<path d="M20 12a8 8 0 1 1-2.8-6.1"/><path d="M20 4v5h-5"/>',
    skip: '<path d="M6 6l6 6-6 6"/><path d="M13 6l6 6-6 6"/>',
    watch: '<path d="M3.5 18C6 6 15 5 20.5 17" stroke-dasharray="0.1 4.2"/><circle class="fill" cx="3.5" cy="18" r="2.6"/>',
    speaker: '<path class="fill" d="M4 10v4h4l5 4V6L8 10z"/><path d="M16 9a4 4 0 0 1 0 6"/><path d="M18.6 6.4a8 8 0 0 1 0 11.2"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5V21"/>',
    gear: '<circle cx="12" cy="12" r="3.6"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
    crayon: '<path d="M4 20l1.2-5L16 4.2l3.8 3.8L9 18.8z"/><path d="M13.6 6.6l3.8 3.8"/>',
    clear: '<path d="M5 19h14"/><path d="M8.5 15.5l-3-3 8-8 6 6-5 5z"/><path d="M10 7l6 6"/>',
    minus: '<path d="M6 12h12" stroke-width="3.4"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>'
  };
  const icon = (name, cls) => `<svg class="ico ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`;
  const STAR_PATH = 'M12 2.6l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.4 6.1 20.7l1.3-6.6L2.5 9.5l6.6-.8z';
  const star = on => `<svg class="star ${on ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR_PATH}"/></svg>`;
  const btn = (act, inner, label, extra, cls) => `<button class="rb ${cls || ''}" data-act="${act}" aria-label="${label}" ${extra || ''}>${inner}</button>`;
  const ibtn = (act, ic, label, extra, cls) => btn(act, icon(ic), label, extra, cls);

  // pictures for the five kinds (home tiles)
  const KIND_PIC = {
    add: '<svg viewBox="0 0 76 70"><rect x="6" y="5" width="28" height="60" rx="6" class="fr" stroke-width="2.5"/><circle cx="20" cy="17" r="7" fill="#f29e86"/><circle cx="20" cy="35" r="7" fill="#f29e86"/><circle cx="20" cy="53" r="7" fill="#7fa9dc"/><path d="M48 35h20M58 25v20" stroke="#5d7090" stroke-width="5" stroke-linecap="round"/></svg>',
    sub: '<svg viewBox="0 0 76 70"><rect x="6" y="5" width="28" height="60" rx="6" class="fr" stroke-width="2.5"/><circle cx="20" cy="17" r="7" fill="#7fa9dc"/><circle cx="20" cy="35" r="7" fill="#7fa9dc"/><circle cx="20" cy="53" r="7" fill="#7fa9dc" opacity=".35"/><path d="M14 47l12 12M26 47l-12 12" class="x" stroke-width="3.5"/><path d="M48 35h20" stroke="#5d7090" stroke-width="5" stroke-linecap="round"/></svg>',
    mul: '<svg viewBox="0 0 76 70"><circle cx="18" cy="22" r="14" class="plate"/><circle cx="58" cy="22" r="14" class="plate"/><circle cx="38" cy="52" r="14" class="plate"/><g fill="#7fa9dc"><circle cx="13" cy="22" r="4"/><circle cx="23" cy="22" r="4"/><circle cx="53" cy="22" r="4"/><circle cx="63" cy="22" r="4"/><circle cx="33" cy="52" r="4"/><circle cx="43" cy="52" r="4"/></g></svg>',
    div: '<svg viewBox="0 0 76 70"><circle cx="38" cy="16" r="11" class="cookie"/><circle cx="34" cy="13" r="2" class="chip"/><circle cx="42" cy="18" r="2" class="chip"/><circle cx="16" cy="50" r="12" class="face"/><circle cx="60" cy="50" r="12" class="face"/><circle cx="12" cy="48" r="1.8" class="eye"/><circle cx="20" cy="48" r="1.8" class="eye"/><circle cx="56" cy="48" r="1.8" class="eye"/><circle cx="64" cy="48" r="1.8" class="eye"/><path d="M11 54q5 4 10 0M55 54q5 4 10 0" class="smile" stroke-width="2"/><path d="M30 26l-8 10M46 26l8 10" stroke="#b6c3d6" stroke-width="3" stroke-linecap="round"/></svg>',
    frac: '<svg viewBox="0 0 76 70"><circle cx="38" cy="35" r="27" class="piece" /><path d="M38 8a27 27 0 0 1 0 54z" class="piece ref on"/></svg>'
  };
  const plateIcon = n => `<svg class="pic" viewBox="-30 -30 60 60" aria-hidden="true"><circle r="26" class="plate"/>${dicePos(n, 11).map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="5" class="pdot"/>`).join('')}<path d="M14 -22h12M20 -28v12" stroke="#5d7090" stroke-width="4" stroke-linecap="round"/></svg>`;
  const dotIcon = color => `<svg class="pic" viewBox="-30 -30 60 60" aria-hidden="true"><circle cx="-4" r="15" fill="${color}"/><path d="M12 -20h12M18 -26v12" stroke="#5d7090" stroke-width="4" stroke-linecap="round"/></svg>`;

  // ───────────── sound and voice (after the first tap, an iOS rule) ─────────────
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
    tap: () => tone(700, 0.1, 0, 0.05),
    stroke: () => tone(660, 0.14, 0, 0.06),
    glyph: () => [523, 659, 784].forEach((f, i) => tone(f, 0.26, i * 0.09, 0.08)),
    right: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, i * 0.1, 0.08)),
    oops: () => { tone(392, 0.22, 0, 0.05); tone(330, 0.3, 0.12, 0.04); },
    done: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.4, i * 0.13, 0.08))
  };
  const spoken = [];
  function say(text, queue) {
    spoken.push(String(text));
    if (!S.sound || !('speechSynthesis' in window) || text === '' || text == null) return;
    try {
      if (!queue) speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text)); u.lang = 'en-CA'; u.rate = 0.85; u.pitch = 1.05; speechSynthesis.speak(u);
    } catch (e) { /* silent */ }
  }
  function shake(el) { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }

  // ───────────── svg pictures ─────────────
  function dicePos(n, d) {
    const P = { 1: [[0, 0]], 2: [[-d, -d], [d, d]], 3: [[-d, -d], [0, 0], [d, d]], 4: [[-d, -d], [d, -d], [-d, d], [d, d]], 5: [[-d, -d], [d, -d], [0, 0], [-d, d], [d, d]] };
    return P[n] || P[5];
  }
  const RED = '#f29e86', BLUE = '#7fa9dc';

  /* Ten frames, two columns of five. cells(i) -> null | { color, crossed, k } (k = counting order).
   * Interactive frames get a tap target on every cell. */
  function framesSVG(frames, cells, interactive) {
    const c = 46, gap = 34, pad = 8, W = frames * 2 * c + (frames - 1) * gap + 2 * pad, H = 5 * c + 2 * pad;
    let s = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">`;
    for (let f = 0; f < frames; f++) {
      const x0 = pad + f * (2 * c + gap);
      s += `<rect x="${x0}" y="${pad}" width="${2 * c}" height="${5 * c}" rx="10" class="fr"/>`;
      s += `<path d="M${x0 + c} ${pad}v${5 * c}${[1, 2, 3, 4].map(r => `M${x0} ${pad + r * c}h${2 * c}`).join('')}" class="frl"/>`;
    }
    for (let i = 0; i < frames * 10; i++) {
      const { frame, col, row } = M.frameCell(i), cx = pad + frame * (2 * c + gap) + col * c + c / 2, cy = pad + row * c + c / 2;
      const v = cells(i);
      if (v) {
        s += `<circle cx="${cx}" cy="${cy}" r="${c * 0.36}" fill="${v.color}" class="ctr${v.k != null ? ' cnt' : ''}" ${v.k != null ? `data-k="${v.k}"` : ''} ${v.crossed ? 'opacity=".35"' : ''}/>`;
        if (v.crossed) s += `<path d="M${cx - 12} ${cy - 12}l24 24M${cx + 12} ${cy - 12}l-24 24" class="x"/>`;
      }
      if (interactive) s += `<rect x="${cx - c / 2}" y="${cy - c / 2}" width="${c}" height="${c}" class="hit" data-cell="${i}"/>`;
    }
    return s + '</svg>';
  }

  // Plates in a grid. plates: [{ n, empty, done:Set(d) }]. k0: counting order offset.
  function platesSVG(plates, opt) {
    opt = opt || {};
    const count = Math.max(1, plates.length), cols = count <= 3 ? count : count <= 4 ? 2 : 3, rows = Math.ceil(count / cols);
    const r = 50, sp = 124, W = cols * sp, H = rows * sp;
    let s = `<svg viewBox="0 0 ${W} ${Math.max(H, sp)}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">`;
    plates.forEach((p, i) => {
      const cx = sp / 2 + (i % cols) * sp, cy = sp / 2 + Math.floor(i / cols) * sp;
      s += `<circle cx="${cx}" cy="${cy}" r="${r}" class="plate${p.empty ? ' empty' : ''}"/>`;
      if (!p.empty) dicePos(p.n, 20).forEach((d, j) => {
        const k = opt.count ? i * p.n + j : null, done = p.done && p.done.has(j);
        s += `<circle cx="${cx + d[0]}" cy="${cy + d[1]}" r="9.5" class="pdot${done ? ' done' : ''}${k != null ? ' cnt' : ''}" ${k != null ? `data-k="${k}"` : ''}/>`;
        if (opt.tap) s += `<circle cx="${cx + d[0]}" cy="${cy + d[1]}" r="17" class="hit" data-dot="${i}:${j}"/>`;
      });
    });
    return s + '</svg>';
  }

  const cookie = (x, y, r, extra) => `<g ${extra || ''}><circle cx="${x}" cy="${y}" r="${r}" class="cookie"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.25}" r="${r * 0.16}" class="chip"/><circle cx="${x + r * 0.3}" cy="${y + r * 0.3}" r="${r * 0.16}" class="chip"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.12}" class="chip"/></g>`;
  const HAIR = ['#c9925e', '#6f5a4a', '#e8c46a', '#d9806a'];
  const face = (x, y, i) => `<circle cx="${x}" cy="${y}" r="20" class="face"/><circle cx="${x - 7}" cy="${y - 3}" r="2.6" class="eye"/><circle cx="${x + 7}" cy="${y - 3}" r="2.6" class="eye"/><path d="M${x - 7} ${y + 7}q7 6 14 0" class="smile"/><path d="M${x - 22} ${y - 6}a22 22 0 0 1 44 0q-22-14-44 0z" fill="${HAIR[i % 4]}"/>`;

  /* Sharing: a pile of cookies on top, friends with plates below.
   * pile: number left; plates: cookies on each; opt.tap for the mat (cookies can be dragged, see bindDrag); opt.count marks plate 0 for counting. */
  function shareSVG(f, pile, plates, opt) {
    opt = opt || {};
    const sp = 120, W = Math.max(f * sp, 10 * 34 + 20), pileRows = Math.max(1, Math.ceil(Math.max(pile, 1) / 10));
    const topH = opt.hidePile ? 0 : pileRows * 34 + 22, H = topH + 160;
    let s = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">`;
    if (!opt.hidePile) {
      const per = Math.min(10, Math.max(pile, 1)), x0 = W / 2 - (per - 1) * 17;
      if (opt.tap) s += `<rect x="4" y="2" width="${W - 8}" height="${topH - 6}" rx="18" fill="#fdf8ef" class="pilezone" data-pile="1"/>`;
      for (let i = 0; i < pile; i++) s += cookie(x0 + (i % 10) * 34, 22 + Math.floor(i / 10) * 34, 14, opt.tap ? 'class="grab" data-pile="1"' : '');
    }
    const ox = W / 2 - (f - 1) * sp / 2;
    for (let j = 0; j < f; j++) {
      const cx = ox + j * sp, fy = topH + 26, py = topH + 108;
      s += face(cx, fy, j);
      s += `<ellipse cx="${cx}" cy="${py}" rx="52" ry="44" class="plate" data-pl="${j}"/>`;
      const n = plates[j] || 0;
      const pos = n <= 5 ? dicePos(n, 18) : Array.from({ length: n }, (_, i) => [((i % 3) - 1) * 26, (Math.floor(i / 3) - (Math.ceil(n / 3) - 1) / 2) * 22]);
      pos.slice(0, n).forEach((p, i) => { s += cookie(cx + p[0], py + p[1], n > 5 ? 10 : 12, opt.count && j === 0 ? `class="cnt" data-k="${i}"` : ''); });
      if (opt.q) s += `<text x="${cx}" y="${py + 14}" text-anchor="middle" font-size="40" class="qmark">?</text>`;
      if (opt.tap) {
        s += `<rect x="${cx - 56}" y="${topH}" width="112" height="156" class="hit" data-plate="${j}"/>`;
        pos.slice(0, n).forEach((p, i) => { s += `<circle cx="${cx + p[0]}" cy="${py + p[1]}" r="${n > 5 ? 12 : 16}" class="hit grab" data-back="${j}"/>`; });
      }
    }
    return s + '</svg>';
  }

  // One fraction shape. shaded: Set of piece indexes. tap: pieces get tap targets. countOrder marks shaded pieces for counting.
  function shapeParts(shape, den, x, y, w, h, shaded, cls, opt) {
    opt = opt || {};
    let s = '';
    let k = 0;
    for (let i = 0; i < den; i++) {
      const on = shaded.has(i), extra = `${opt.tap ? `data-piece="${i}"` : ''} ${opt.count && on ? `data-k="${k++}"` : ''}`;
      const c = `piece ${cls || ''}${on ? ' on' : ''}${opt.count && on ? ' cnt' : ''}${opt.tap ? ' tap' : ''}`;
      if (shape === 'bar') s += `<rect x="${x + i * w / den}" y="${y}" width="${w / den}" height="${h}" class="${c}" ${extra}/>`;
      else {
        const cx = x + w / 2, cy = y + h / 2, r = Math.min(w, h) / 2;
        if (den === 1) { s += `<circle cx="${cx}" cy="${cy}" r="${r}" class="${c}" ${extra}/>`; continue; }
        const a0 = -Math.PI / 2 + i * 2 * Math.PI / den, a1 = a0 + 2 * Math.PI / den;
        s += `<path d="M${cx} ${cy}L${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)}A${r} ${r} 0 0 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)}Z" class="${c}" ${extra}/>`;
      }
    }
    return s;
  }
  const range = n => new Set(Array.from({ length: n }, (_, i) => i));
  // reference on top, target below (bars line up so the match is easy to see)
  function fracSVG(q, targetShaded, opt) {
    opt = opt || {};
    const bar = q.shape === 'bar', W = bar ? 420 : 260, h = bar ? 80 : 200, gap = bar ? 50 : 30;
    const two = !opt.refOnly;
    const H = two ? 2 * h + gap + 16 : h + 16;
    let s = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">`;
    const bw = bar ? W - 20 : h;
    const bx = bar ? 10 : (W - h) / 2;
    s += shapeParts(q.shape, q.den, bx, 8, bw, h, range(q.num), 'ref');
    if (two) {
      s += shapeParts(q.shape, q.den2, bx, 8 + h + gap, bw, h, targetShaded, '', opt);
      if (opt.q && !targetShaded.size) s += `<text x="${W / 2}" y="${8 + h + gap + h / 2 + 15}" text-anchor="middle" font-size="44" class="qmark">?</text>`;
    }
    return s + '</svg>';
  }

  // The picture on the question card. solved = the counted-out answer, for "show me".
  function modelSVG(q, solved) {
    if (q.type === 'add' || q.type === 'sub') {
      if (!q.shown && !solved) return framesSVG(q.frames, () => null, false);
      if (q.type === 'add') {
        const two = q.frames === 2;
        return framesSVG(q.frames, i => {
          if (i < q.a) return { color: RED, k: solved ? i : null };
          if (two ? i >= 10 && i < 10 + q.b : i < q.a + q.b) return { color: BLUE, k: solved ? q.a + (two ? i - 10 : i - q.a) : null };
          return null;
        }, false);
      }
      return framesSVG(q.frames, i => (i < q.a ? { color: BLUE, crossed: i >= q.a - q.b, k: solved && i < q.a - q.b ? i : null } : null), false);
    }
    if (q.type === 'mul') {
      const plates = Array.from({ length: q.g }, (_, i) => ({ n: q.n, empty: !q.shown && !solved && i > 0 }));
      return platesSVG(plates, { count: solved });
    }
    if (q.type === 'div') {
      return solved ? shareSVG(q.f, 0, Array(q.f).fill(q.answer), { count: true, hidePile: true }) : shareSVG(q.f, q.total, Array(q.f).fill(0), { q: true });
    }
    if (q.type === 'frac') return solved ? fracSVG(q, range(q.answer), { count: true }) : fracSVG(q, new Set(), { refOnly: true });
    return '';
  }

  function eqHTML(q, boxContent, boxCls) {
    const box = `<span class="qbox ${boxCls || ''}" id="qbox">${boxContent == null ? '' : boxContent}</span>`;
    if (q.type === 'frac') {
      if (!q.symbols) return `<div class="eq">${box}</div>`;
      return `<div class="eq"><span class="frac">${q.num}<b>${q.den}</b></span><span class="op">=</span><span class="frac">${box}<b>${q.den2}</b></span></div>`;
    }
    return `<div class="eq"><span>${q.eq[0]}</span><span class="op">${q.eq[1]}</span><span>${q.eq[2]}</span><span class="op">=</span>${box}</div>`;
  }

  // ───────────── screens ─────────────
  let screen = 'home';
  function go(name, arg) {
    stopRound();
    screen = name;
    if (name === 'home') renderHome();
    else if (name === 'round') startRound(arg);
  }

  function renderHome() {
    app.className = 'screen home';
    const lv = t => `<span class="lv">${Array.from({ length: M.MAX_LEVEL[t] }, (_, i) => `<i class="${i < levelOf(t) ? 'on' : ''}"></i>`).join('')}</span>`;
    app.innerHTML = `
      <div class="topline"><a class="rb" href="../../" aria-label="All games"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6.6" height="6.6" rx="2"/><rect x="13.4" y="4" width="6.6" height="6.6" rx="2"/><rect x="4" y="13.4" width="6.6" height="6.6" rx="2"/><rect x="13.4" y="13.4" width="6.6" height="6.6" rx="2"/></svg></a><span class="starcount">${star(true)}<b>${save.stars}</b></span>
        <button class="gear" data-act="grownup" aria-label="Grown-ups">${icon('gear')}</button></div>
      <div class="hero">
        <svg class="heroart" viewBox="0 0 240 70" aria-hidden="true"><rect x="10" y="10" width="50" height="50" rx="12" fill="#fde6d6"/><circle cx="35" cy="35" r="12" fill="#f29e86"/><rect x="70" y="10" width="50" height="50" rx="12" fill="#dcebf9"/><circle cx="87" cy="35" r="7" fill="#7fa9dc"/><circle cx="103" cy="35" r="7" fill="#7fa9dc"/><rect x="130" y="10" width="50" height="50" rx="12" fill="#d6f1e5"/><g fill="#7fcfae"><circle cx="146" cy="26" r="6"/><circle cx="164" cy="26" r="6"/><circle cx="155" cy="44" r="6"/></g><rect x="190" y="10" width="50" height="50" rx="12" fill="#e7e1f6"/><circle cx="215" cy="35" r="16" fill="#fff" stroke="#b6a6e3" stroke-width="3"/><path d="M215 19a16 16 0 0 1 0 32z" fill="#b6a6e3"/></svg>
        <button class="bigplay" data-act="play" aria-label="Play">${icon('play')}</button>
        <div class="kinds">${M.TYPES.filter(t => S.types[t]).map(t => `<button class="kind k-${t}" data-act="kind" data-type="${t}" aria-label="${t}">${KIND_PIC[t]}${lv(t)}</button>`).join('')}</div>
      </div>`;
  }

  // ───────────── a round ─────────────
  let R = null;      // { qs, i, focus, results: [stars] }
  let Q = null;      // the current question: { q, attempts, phase, mat, showTiles, modelled }
  const timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };

  function startRound(focus) {
    const types = focus ? [focus] : M.TYPES.filter(t => S.types[t]);
    const levels = {}; M.TYPES.forEach(t => { levels[t] = levelOf(t); });
    R = { qs: M.makeRound(types, levels, +S.roundLen || 5), i: 0, focus: focus || null, results: [] };
    startQuestion();
  }
  function stopRound() {
    timers.splice(0).forEach(clearTimeout);
    stopWriting(); dropHeld();
    if (rec) { try { rec.abort(); } catch (e) { /* stopped */ } rec = null; }
    R = null; Q = null;
    try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { /* none */ }
  }

  function freshMat(q) {
    if (q.type === 'add' || q.type === 'sub') return { kind: 'frame', frames: q.max > 10 ? 2 : 1, cells: Array(20).fill(null), color: 'r' };
    if (q.type === 'mul') return { kind: 'groups', n: q.n, plates: [] };
    if (q.type === 'div') return { kind: 'share', f: q.f, pile: q.total, plates: Array(q.f).fill(0) };
    return { kind: 'frac', shaded: new Set() };
  }

  function startQuestion() {
    const q = R.qs[R.i];
    Q = { q, attempts: 0, phase: 'ask', mat: freshMat(q), showTiles: !(S.speech && SR), modelled: false, drawing: false };
    renderPlay();
    say(q.say);
  }

  function renderPlay() {
    const q = Q.q;
    app.className = 'screen play';
    app.innerHTML = `<header class="bar">${ibtn('home', 'back', 'Back')}
        <div class="dots" aria-hidden="true">${R.qs.map((_, i) => `<i class="${i === R.i ? 'cur' : R.results[i] ? 's' + R.results[i] : ''}"></i>`).join('')}</div>
        ${ibtn('sayq', 'speaker', 'Hear it again')}</header>
      <div class="pgrid">
        <section class="card" id="card">${eqHTML(q)}<div class="model" id="model">${modelSVG(q, false)}</div></section>
        <section class="mat" id="mat"></section>
      </div>
      <footer class="answer" id="answer"></footer>`;
    renderMat();
    renderAnswer();
  }

  // ───────────── the mat (scratch pad) ─────────────
  function matTools() {
    const m = Q.mat;
    const crayon = ibtn('crayon', 'crayon', 'Crayon', '', Q.drawing ? 'on' : '');
    const clear = ibtn('clear', 'clear', 'Clear');
    if (m.kind === 'frame') return btn('add-r', dotIcon(RED), 'Add a red counter', '', 'big2') + btn('add-b', dotIcon(BLUE), 'Add a blue counter', '', 'big2') + ibtn('take', 'minus', 'Take one away', '', 'big2') + clear + crayon;
    if (m.kind === 'groups') return btn('add-g', plateIcon(m.n), 'Add a group', '', 'big2') + ibtn('take-g', 'minus', 'Take a group away', '', 'big2') + clear + crayon;
    return clear + crayon;
  }
  function matSVG() {
    const m = Q.mat, q = Q.q;
    if (m.kind === 'frame') return framesSVG(m.frames, i => (m.cells[i] ? { color: m.cells[i] === 'r' ? RED : BLUE } : null), true);
    if (m.kind === 'groups') return platesSVG(m.plates.length ? m.plates : [{ n: m.n, empty: true }], { tap: true });
    if (m.kind === 'share') return shareSVG(m.f, m.pile, m.plates, { tap: true });
    return fracSVG(q, m.shaded, { tap: true });
  }
  function renderMat() {
    const mat = $('#mat'); if (!mat || Q.phase === 'write') return;
    mat.className = 'mat' + (Q.drawing ? ' drawing' : '');
    if (!mat.querySelector('.area')) {
      mat.innerHTML = `<div class="area" id="area"><div id="matsvg"></div><canvas id="crayon"></canvas></div><div class="tools" id="mtools"></div>`;
      bindCrayon(); bindDrag();
    }
    $('#matsvg').innerHTML = matSVG();
    const svg = $('#matsvg svg'); if (svg) { svg.style.position = 'absolute'; svg.style.inset = '8px'; svg.style.width = 'calc(100% - 16px)'; svg.style.height = 'calc(100% - 16px)'; }
    $('#mtools').innerHTML = matTools();
  }
  const countFrame = () => Q.mat.cells.filter(Boolean).length;

  function matTap(t) {
    const m = Q.mat;
    if (t.dataset.cell != null) {
      const i = +t.dataset.cell;
      m.cells[i] = m.cells[i] ? null : m.color;
      sfx.tap(); say(String(countFrame()));
    } else if (t.dataset.dot != null) {
      const [p, d] = t.dataset.dot.split(':').map(Number), pl = m.plates[p]; if (!pl) return;
      if (pl.done.has(d)) pl.done.delete(d); else pl.done.add(d);
      sfx.tap(); say(String(m.plates.reduce((a, x) => a + x.done.size, 0)));
    } else if (t.dataset.back != null) {
      const j = +t.dataset.back; if (m.plates[j] > 0) { m.plates[j]--; m.pile++; sfx.tap(); }
    } else if (t.dataset.plate != null) {
      const j = +t.dataset.plate; if (m.pile > 0) { m.pile--; m.plates[j]++; sfx.tap(); say(String(m.plates[j])); }
    } else if (t.dataset.piece != null) {
      const i = +t.dataset.piece; if (m.shaded.has(i)) m.shaded.delete(i); else m.shaded.add(i);
      sfx.tap(); say(String(m.shaded.size));
    } else return;
    renderMat();
  }
  function matAct(act) {
    const m = Q.mat;
    if (act === 'add-r' || act === 'add-b') {
      m.color = act === 'add-r' ? 'r' : 'b';
      const i = m.cells.findIndex((c, k) => !c && k < m.frames * 10);
      if (i >= 0) { m.cells[i] = m.color; sfx.tap(); say(String(countFrame())); }
    } else if (act === 'take') {
      let i = -1; m.cells.forEach((c, k) => { if (c) i = k; });
      if (i >= 0) { m.cells[i] = null; sfx.tap(); say(String(countFrame())); }
    } else if (act === 'add-g') {
      if (m.plates.length < 6) { m.plates.push({ n: m.n, done: new Set() }); sfx.tap(); }
    } else if (act === 'take-g') {
      if (m.plates.length) { m.plates.pop(); sfx.tap(); }
    } else if (act === 'clear') {
      const keepDraw = Q.drawing;
      Q.mat = freshMat(Q.q); Q.drawing = keepDraw; clearCrayon();
    } else if (act === 'crayon') {
      Q.drawing = !Q.drawing;
    }
    renderMat();
  }

  // crayon: draw anything on top of the mat
  let crayonCtx = null;
  function bindCrayon() {
    const cv = $('#crayon'), area = $('#area');
    const size = () => { const r = area.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 3); cv.width = r.width * d; cv.height = r.height * d; crayonCtx = cv.getContext('2d'); crayonCtx.setTransform(d, 0, 0, d, 0, 0); };
    size();
    let drawing = null;
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    cv.addEventListener('pointerdown', e => { if (!Q || !Q.drawing || drawing) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (er) { /* fine */ } drawing = { id: e.pointerId, last: pos(e) }; });
    cv.addEventListener('pointermove', e => {
      if (!drawing || e.pointerId !== drawing.id) return; e.preventDefault();
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      (evs.length ? evs : [e]).forEach(ev => {
        const p = pos(ev);
        crayonCtx.strokeStyle = '#b6a6e3'; crayonCtx.lineWidth = 6; crayonCtx.lineCap = 'round';
        crayonCtx.beginPath(); crayonCtx.moveTo(drawing.last.x, drawing.last.y); crayonCtx.lineTo(p.x, p.y); crayonCtx.stroke();
        drawing.last = p;
      });
    });
    const end = e => { if (drawing && e.pointerId === drawing.id) drawing = null; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  }
  function clearCrayon() { const cv = $('#crayon'); if (cv && crayonCtx) crayonCtx.clearRect(0, 0, cv.width, cv.height); }

  /* Sharing mat: cookies are things she can move. Press a cookie in the pile (or anywhere in the pile's
   * tray) or on a plate, drag it, and let go over a friend to put it on their plate, or over the tray to
   * put it back. Let go anywhere else and it goes home. A press without a drag is still a tap. */
  let drag = null, dragClickBlock = 0;
  function dropTarget(x, y) {
    const el = document.elementFromPoint(x, y);
    const t = el && el.closest('#matsvg [data-plate],#matsvg [data-back],#matsvg [data-pile]');
    if (!t) return null;
    if (t.dataset.pile != null) return { pile: true };
    return { plate: +(t.dataset.plate != null ? t.dataset.plate : t.dataset.back) };
  }
  function bindDrag() {
    const area = $('#area');
    area.addEventListener('pointerdown', e => {
      if (!Q || Q.phase === 'write' || Q.drawing || Q.mat.kind !== 'share' || drag) return;
      const t = e.target.closest('#matsvg [data-pile],#matsvg [data-back]'); if (!t) return;
      const from = t.dataset.pile != null ? 'pile' : +t.dataset.back;
      if (from === 'pile' ? Q.mat.pile < 1 : Q.mat.plates[from] < 1) return;
      e.preventDefault();
      const svg = $('#matsvg svg'), k = svg.getScreenCTM() ? svg.getScreenCTM().a : 1;
      drag = { id: e.pointerId, mat: Q.mat, from, x0: e.clientX, y0: e.clientY, moving: false, size: Math.max(44, 34 * k) };
      try { area.setPointerCapture(e.pointerId); } catch (er) { /* fine */ }
    });
    area.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      e.preventDefault();
      if (!drag.moving) {
        if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 8) return;
        // lift it: take it out of where it was and show it under the finger
        drag.moving = true;
        if (drag.from === 'pile') Q.mat.pile--; else Q.mat.plates[drag.from]--;
        const el = document.createElement('div'); el.className = 'held'; el.id = 'held';
        el.style.width = el.style.height = drag.size + 'px';
        el.innerHTML = `<svg viewBox="-17 -17 34 34" aria-hidden="true">${cookie(0, 0, 15)}</svg>`;
        document.body.appendChild(el); drag.el = el;
        sfx.tap(); renderMat();
      }
      drag.el.style.transform = `translate(${e.clientX - drag.size / 2}px,${e.clientY - drag.size / 2}px)`;
      const over = dropTarget(e.clientX, e.clientY);
      document.querySelectorAll('#matsvg .over').forEach(n => n.classList.remove('over'));
      if (over && over.plate != null) { const pl = document.querySelector(`#matsvg .plate[data-pl="${over.plate}"]`); if (pl) pl.classList.add('over'); }
    });
    const end = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null;
      if (!d.moving) return; // a tap: the click handler does the rest
      dragClickBlock = Date.now();
      d.el.remove();
      const m = Q && Q.mat; if (!m || m !== d.mat) return; // the mat was cleared mid-drag
      const over = e.type === 'pointercancel' ? null : dropTarget(e.clientX, e.clientY);
      if (over && over.plate != null) { m.plates[over.plate]++; sfx.tap(); say(String(m.plates[over.plate])); }
      else if (over && over.pile) { m.pile++; sfx.tap(); }
      else if (d.from === 'pile') m.pile++;
      else m.plates[d.from]++;
      renderMat();
    };
    area.addEventListener('pointerup', end); area.addEventListener('pointercancel', end);
  }
  function dropHeld() { const h = $('#held'); if (h) h.remove(); drag = null; }

  // ───────────── answering out loud ─────────────
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;
  function renderAnswer() {
    const a = $('#answer'); if (!a) return;
    a.className = 'answer' + (Q.phase === 'ask' ? '' : ' hide');
    const mic = S.speech && SR ? `<button class="mic idle" id="mic" data-act="listen" aria-label="Say the answer"><span class="ring r1"></span><span class="ring r2"></span>${icon('mic')}</button>` : '';
    const n = Q.q.max;
    const tiles = Q.showTiles ? `<div class="tiles">${Array.from({ length: n + 1 }, (_, i) => `<button class="ntile" data-act="tile" data-n="${i}">${i}</button>`).join('')}</div>` : '';
    a.innerHTML = mic + tiles;
  }
  function listen() {
    if (!SR || Q.phase !== 'ask') return;
    const mic = $('#mic');
    if (rec) { try { rec.abort(); } catch (e) { /* already stopped */ } rec = null; mic.classList.remove('live'); return; }
    try { speechSynthesis.cancel(); } catch (e) { /* none */ }
    rec = new SR();
    rec.lang = 'en-CA'; rec.interimResults = false; rec.continuous = false; rec.maxAlternatives = 5;
    mic.classList.remove('idle'); mic.classList.add('live');
    let got = false;
    rec.onresult = ev => { got = true; const alts = Array.from(ev.results[0]).map(r => r.transcript); answer(M.matchAnswer(alts, Q.q.answer)); };
    rec.onerror = () => { };
    rec.onend = () => { rec = null; const m = $('#mic'); if (m) m.classList.remove('live'); if (!got && Q && Q.phase === 'ask') answer({ result: 'unheard' }); };
    try { rec.start(); } catch (e) { rec = null; answer({ result: 'unheard' }); }
  }

  function answer(r) {
    if (!Q || Q.phase !== 'ask') return;
    const q = Q.q, box = $('#qbox');
    if (r.result === 'unheard') {
      // she was not heard: shake the mic and show the number buttons as a back-up
      shake($('#mic'));
      if (!Q.showTiles) { Q.showTiles = true; renderAnswer(); }
      return;
    }
    if (r.result === 'right') {
      Q.phase = 'right';
      box.textContent = q.answer; box.className = 'qbox got';
      sfx.right(); say(String(q.answer));
      renderAnswer();
      later(startWriting, 1300);
      return;
    }
    Q.attempts++;
    sfx.oops();
    box.textContent = r.heard; box.className = 'qbox heard'; shake(box);
    const t = document.querySelector(`.ntile[data-n="${r.heard}"]`); if (t) t.classList.add('no');
    later(() => { if (Q && Q.phase === 'ask') { box.textContent = ''; box.className = 'qbox'; } }, 1400);
    if (Q.attempts >= 2) { Q.phase = 'model'; renderAnswer(); later(showMe, 900); }
    else { const mat = $('#mat'); mat.classList.remove('nudge'); void mat.offsetWidth; mat.classList.add('nudge'); later(() => say(Q.q.say), 600); }
  }

  // "Show me": the card shows the worked answer and counts it out loud, one by one.
  function showMe() {
    if (!Q) return;
    Q.modelled = true;
    const q = Q.q;
    $('#model').innerHTML = modelSVG(q, true);
    const items = Array.from(document.querySelectorAll('#model .cnt')).sort((a, b) => a.dataset.k - b.dataset.k);
    items.forEach((el, i) => later(() => { el.classList.add('lit'); sfx.tap(); say(String(i + 1)); }, 300 + i * 750));
    later(() => {
      const box = $('#qbox'); if (box) { box.textContent = q.answer; box.className = 'qbox got'; }
      say(String(q.answer));
      later(startWriting, 1300);
    }, 300 + items.length * 750 + 300);
  }

  // ───────────── writing the answer (Write It's engine and fading dots) ─────────────
  let W = null;
  let cv, ctx, dpr = 1, raf = 0;
  const ink = { pts: [], id: null, type: 'mouse', active: false };
  let penSeen = false, fadeInk = null, demo = null;
  const COL = { top: '#cfdcec', mid: '#dfe8f3', base: '#9dbbdc', guide: '#9fbbdc', guideSoft: 'rgba(159,187,220,0.45)', hi: '#fff9dc', start: '#7fcfae', startFar: '#bfe3d4', trail: '#7fcfae', ink: '#6f8fc0', good: '#7fcfae', ok: '#a8d18f', soft: '#f2cf8a', oops: '#eaa9a0', star: '#f2cf6b' };

  function startWriting() {
    if (!Q) return;
    Q.phase = 'write'; dropHeld();
    renderAnswer();
    const digits = String(Q.q.answer).split('');
    const mat = $('#mat');
    mat.className = 'mat';
    mat.innerHTML = `<div id="stage"><canvas id="cv"></canvas></div>
      <div class="tools">${ibtn('hint', 'watch', 'Show me', '', 'big2')}${ibtn('redo', 'replay', 'Try again', '', 'big2')}${ibtn('sayn', 'speaker', 'Say it', '', 'big2')}${ibtn('skipw', 'skip', 'Skip', '', 'big2 faint')}</div>`;
    cv = $('#cv'); ctx = cv.getContext('2d');
    W = { digits, cursor: 0, strokeIdx: 0, items: [], inst: digits.map(d => ({ guideLevel: M.guideFor(save.writes[d] || 0, S.guide), retries: 0, fails: 0, inks: [], done: false })), H: 0, w: 0, h: 0, done: false };
    bindCanvas();
    sizeWriting();
    window.addEventListener('resize', sizeWriting);
    if (W.inst[0].guideLevel >= 2) startDemo(0, W.items[0].px.length - 1);
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function stopWriting() {
    W = null; cancelAnimationFrame(raf); raf = 0; demo = null;
    window.removeEventListener('resize', sizeWriting);
  }
  function sizeWriting() {
    if (!W) return;
    const r = $('#stage').getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    W.w = Math.max(240, Math.floor(r.width)); W.h = Math.max(160, Math.floor(r.height));
    cv.width = W.w * dpr; cv.height = W.h * dpr; cv.style.width = W.w + 'px'; cv.style.height = W.h + 'px';
    const gw = W.digits.reduce((a, d) => a + GLYPHS[d].w, 0) + 0.28 * (W.digits.length - 1);
    const H = Math.floor(Math.min(230, (W.h - 40) / 1.3, (W.w - 60) / gw));
    W.H = H;
    const lay = C.layout(W.digits.map(d => ({ key: d })), GLYPHS, H, 100000, 0);
    const items = lay.lines[0].items, total = items[items.length - 1].x + items[items.length - 1].w;
    const ox = (W.w - total) / 2, oy = Math.round((W.h - H) / 2);
    W.y0 = oy;
    W.items = items.map(it => Object.assign(it, { x: it.x + ox, px: it.strokes.map(s => s.map(p => ({ x: p.x + ox, y: p.y + oy }))) }));
  }

  function startDemo(k0, k1) {
    const it = W && W.items[W.cursor]; if (!it) return;
    let t = 0; const parts = [];
    for (let k = k0; k <= k1; k++) {
      const len = C.polyLen(it.px[k]), dur = Math.min(2000, Math.max(700, len / 0.22));
      parts.push({ k, t0: t, dur }); t += dur + 350;
    }
    demo = { i: W.cursor, parts, start: performance.now(), total: t + 300 };
  }
  function effLevel(i) {
    const s = W.inst[i];
    if (s.done) return -1;
    let g = s.guideLevel;
    if (s.fails >= 2) g = Math.max(g, 2);
    if (demo && demo.i === i) g = Math.max(g, 2);
    return g;
  }
  function dottedPath(poly, width, gap) {
    ctx.beginPath(); ctx.moveTo(poly[0].x, poly[0].y);
    for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
    ctx.lineWidth = width; ctx.setLineDash([0.01, gap]); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.setLineDash([]);
  }
  function badge(p, n, big, color, pulse) {
    let r = Math.max(big ? 11 : 8, W.H * (big ? 0.075 : 0.055));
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
    const L = Math.max(10, W.H * 0.085);
    ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(a); ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-L, -L * 0.6); ctx.lineTo(-L, L * 0.6); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function trail(poly, frac, width) {
    const L = C.polyLen(poly), n = Math.max(2, Math.round(L / 4)), pts = C.resample(poly, L / n);
    const upto = Math.max(1, Math.floor(pts.length * frac));
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i <= upto && i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.strokeStyle = COL.trail; ctx.globalAlpha = 0.75; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.globalAlpha = 1;
    return pts[Math.min(upto, pts.length - 1)];
  }
  function drawStar(cx, cy, r, color) {
    ctx.save(); ctx.translate(cx - r, cy - r); ctx.scale(r / 12, r / 12); ctx.fillStyle = color; ctx.fill(new Path2D(STAR_PATH)); ctx.restore();
  }
  let last = 0;
  function loop(ts) {
    if (!W) return;
    raf = requestAnimationFrame(loop);
    if (ts - last < 30) return;
    last = ts; draw();
  }
  function draw() {
    if (!W || !ctx) return;
    const H = W.H, y0 = W.y0, now = performance.now();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W.w, W.h);
    ctx.lineCap = 'butt';
    ctx.strokeStyle = COL.top; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(8, y0); ctx.lineTo(W.w - 8, y0); ctx.stroke();
    ctx.strokeStyle = COL.mid; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(8, y0 + H / 2); ctx.lineTo(W.w - 8, y0 + H / 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = COL.base; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(8, y0 + H); ctx.lineTo(W.w - 8, y0 + H); ctx.stroke();
    const width = Math.max(3, H * 0.035), gap = Math.max(8, H * 0.075), inkW = Math.max(3.5, H * 0.045);
    W.items.forEach((it, i) => {
      const s = W.inst[i], isCur = i === W.cursor && !W.done;
      if (isCur) { ctx.fillStyle = COL.hi; ctx.fillRect(it.x - 0.12 * H, y0 - 0.12 * H, it.w + 0.24 * H, H * 1.24); }
      const g = effLevel(i);
      if (g >= 1) { ctx.strokeStyle = g >= 2 ? COL.guide : COL.guideSoft; it.px.forEach((st, si) => { if (!(isCur && si < W.strokeIdx)) dottedPath(st, width, gap); }); }
      s.inks.forEach(k => { ctx.strokeStyle = k.color; ctx.lineWidth = inkW; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); k.pts.forEach((p, j) => (j ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); });
      if (isCur && g >= 0.5) {
        it.px.forEach((st, si) => { if (si > W.strokeIdx && g >= 2) badge(st[0], si + 1, false, COL.startFar); });
        const cs = it.px[W.strokeIdx];
        if (cs) {
          const L = C.polyLen(cs);
          if (L > H * 0.12 && g >= 1) { const d = Math.min(L * 0.5, H * 0.2), a = C.pointAt(cs, d), b = C.pointAt(cs, d * 0.8); arrow(a, Math.atan2(a.y - b.y, a.x - b.x), 'rgba(127,207,174,0.9)'); }
          badge(cs[0], W.strokeIdx + 1, true, COL.start, true);
        }
      }
      if (s.done && !s.skipped) drawStar(it.x + it.w / 2, y0 + H * 1.12, Math.max(8, H * 0.07), COL.star);
    });
    if (demo) {
      const t = now - demo.start;
      if (t > demo.total || demo.i !== W.cursor) demo = null;
      else {
        const it = W.items[demo.i];
        demo.parts.forEach(pt => {
          const st = it.px[pt.k]; if (!st) return;
          const f = Math.max(0, Math.min(1, (t - pt.t0) / pt.dur));
          if (f > 0) { const head = trail(st, f, inkW * 1.15); if (f < 1) { ctx.beginPath(); ctx.arc(head.x, head.y, Math.max(8, H * 0.06), 0, 7); ctx.fillStyle = '#5fbf98'; ctx.fill(); } }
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
  function bindCanvas() {
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    cv.addEventListener('pointerdown', e => {
      if (!W || W.done) return;
      if (e.pointerType === 'pen') penSeen = true;
      if (S.palm && penSeen && e.pointerType !== 'pen') return;
      if (ink.active) return;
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
    const it = W && W.items[W.cursor]; if (!it) return;
    const s = W.inst[W.cursor], guide = it.px[W.strokeIdx];
    const tol = C.tolerance(W.H, S.difficulty, ink.type);
    const pts = ink.pts.filter((p, i, a) => i === 0 || C.dist(p, a[i - 1]) > 0.5);
    if (cancelled || pts.length < 2) { ink.pts = []; return; }
    const r = C.gradeStroke(pts, guide, tol);
    if (r.accepted) {
      s.inks.push({ pts, color: r.score >= 0.86 ? COL.good : r.score >= 0.72 ? COL.ok : COL.soft });
      ink.pts = []; sfx.stroke();
      W.strokeIdx++;
      if (W.strokeIdx >= it.px.length) finishDigit();
    } else {
      s.retries++; s.fails++;
      fadeInk = { pts, t: performance.now() }; ink.pts = [];
      if (r.reason !== 'tiny') { sfx.oops(); startDemo(W.strokeIdx, W.strokeIdx); }
    }
  }
  function finishDigit(skipped) {
    const s = W.inst[W.cursor];
    s.done = true; s.skipped = !!skipped;
    if (!skipped) { const d = W.digits[W.cursor]; save.writes[d] = (save.writes[d] || 0) + 1; persist(); sfx.glyph(); }
    W.strokeIdx = 0; W.cursor++;
    if (W.cursor >= W.items.length) { W.done = true; later(finishQuestion, 900); }
    else if (W.inst[W.cursor].guideLevel >= 2) { say(W.digits[W.cursor]); startDemo(0, W.items[W.cursor].px.length - 1); }
  }

  function finishQuestion() {
    if (!Q || !R) return;
    const q = Q.q, stars = Q.modelled ? 1 : M.starsFor(Q.attempts + 1);
    save.levels[q.type] = M.updateLevel(save.levels[q.type], q.type, Q.attempts === 0);
    save.stars += stars; persist();
    R.results[R.i] = stars;
    stopWriting();
    R.i++;
    if (R.i >= R.qs.length) endRound();
    else { startQuestion(); restCheck(); }
  }
  function endRound() {
    const mean = R.results.reduce((a, b) => a + b, 0) / R.results.length, stars = Math.max(1, Math.round(mean));
    sfx.done();
    const ov = document.createElement('div');
    ov.className = 'modal win'; ov.id = 'win';
    ov.innerHTML = `<div class="sheet"><div class="bigstars">${[1, 2, 3].map(i => `<span style="animation-delay:${(i - 1) * 0.25}s">${star(i <= stars)}</span>`).join('')}</div>
      <div class="actions">${ibtn('home', 'home', 'Home', '', 'big2')}${ibtn('again', 'play', 'Play again', '', 'big2 go')}</div></div>`;
    document.body.appendChild(ov);
    win.focus = R.focus;
  }
  const win = { focus: null };
  let sessionStart = 0, nudged = false;
  function restCheck() {
    if (nudged || Date.now() - sessionStart < 20 * 60 * 1000 || $('#rest')) return;
    nudged = true;
    const ov = document.createElement('div'); ov.className = 'modal rest'; ov.id = 'rest';
    ov.innerHTML = `<div class="sheet">${icon('sun', 'huge')}<div class="actions">${ibtn('closerest', 'play', 'Keep going', '', 'big2 go')}${ibtn('home', 'home', 'Home', '', 'big2')}</div></div>`;
    document.body.appendChild(ov);
  }

  // ───────────── taps ─────────────
  document.addEventListener('click', e => {
    if (e.target.closest('#grownup')) return;
    const b = e.target.closest('[data-act]');
    if (!b) {
      if (Date.now() - dragClickBlock < 400) return; // the click that ends a drag
      const t = e.target.closest('[data-cell],[data-dot],[data-plate],[data-back],[data-piece]'); if (t && Q && Q.phase !== 'write' && !Q.drawing) matTap(t); return;
    }
    const act = b.dataset.act;
    ['#win', '#rest'].forEach(id => { const el = $(id); if (el) el.remove(); });
    sessionStart = sessionStart || Date.now();
    switch (act) {
      case 'home': go('home'); break;
      case 'play': go('round'); break;
      case 'kind': go('round', b.dataset.type); break;
      case 'again': go('round', win.focus); break;
      case 'closerest': break;
      case 'grownup': openGrownup(); break;
      case 'sayq': if (Q) say(Q.phase === 'write' ? String(Q.q.answer) : Q.q.say); break;
      case 'listen': listen(); break;
      case 'tile': answer(+b.dataset.n === Q.q.answer ? { result: 'right' } : { result: 'wrong', heard: +b.dataset.n }); break;
      case 'add-r': case 'add-b': case 'take': case 'add-g': case 'take-g': case 'clear': case 'crayon': if (Q && Q.phase !== 'write') matAct(act); break;
      case 'hint': if (W && W.items[W.cursor]) startDemo(W.strokeIdx, W.items[W.cursor].px.length - 1); break;
      case 'redo': if (W && W.items[W.cursor]) { const s = W.inst[W.cursor]; s.inks = []; W.strokeIdx = 0; startDemo(0, W.items[W.cursor].px.length - 1); } break;
      case 'sayn': if (Q) say(String(Q.q.answer)); break;
      case 'skipw': if (W && !W.done) finishDigit(true); break;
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
  const NAMES = { add: 'Adding', sub: 'Taking away', mul: 'Groups of', div: 'Sharing', frac: 'Fractions' };
  function fillGrownup() {
    document.querySelectorAll('#grownup [data-type]').forEach(c => { c.checked = !!S.types[c.dataset.type]; });
    $('#set-levels').innerHTML = M.TYPES.map(t => `<label>${NAMES[t]} <select data-level="${t}">${Array.from({ length: M.MAX_LEVEL[t] }, (_, i) => `<option value="${i + 1}" ${levelOf(t) === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label>`).join('');
    $('#set-round').value = String(S.roundLen); $('#set-speech').checked = S.speech; $('#set-guide').value = S.guide;
    $('#set-diff').value = S.difficulty; $('#set-palm').checked = S.palm; $('#set-sound').checked = S.sound;
    $('#set-left').checked = window.HW.glyphs.getHand() === 'left';
  }
  $('#gate-go').addEventListener('click', () => {
    if ($('#gate-a').value.trim() === $('#grownup').dataset.sum) { $('#gu-gate').hidden = true; $('#gu-body').hidden = false; fillGrownup(); }
    else { $('#gate-a').value = ''; shake($('#gate-a')); }
  });
  $('#grownup').addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.type) {
      S.types[t.dataset.type] = t.checked;
      if (!M.TYPES.some(k => S.types[k])) { S.types[t.dataset.type] = true; t.checked = true; }
    } else if (t.dataset.level) {
      save.levels[t.dataset.level] = { level: +t.value, streak: 0, miss: 0 };
    } else if (t.id === 'set-round') S.roundLen = +t.value;
    else if (t.id === 'set-speech') S.speech = t.checked;
    else if (t.id === 'set-guide') S.guide = t.value;
    else if (t.id === 'set-diff') S.difficulty = t.value;
    else if (t.id === 'set-palm') S.palm = t.checked;
    else if (t.id === 'set-sound') S.sound = t.checked;
    else if (t.id === 'set-left') window.HW.glyphs.setHand(t.checked ? 'left' : 'right');
    persist();
  });
  $('#gu-close').addEventListener('click', () => { $('#grownup').hidden = true; if (screen === 'home') renderHome(); });
  $('#reset-progress').addEventListener('click', () => { if (confirm('Clear all stars, levels and writing practice?')) { save.stars = 0; save.levels = {}; save.writes = {}; persist(); $('#grownup').hidden = true; go('home'); } });

  document.addEventListener('touchmove', e => { if (e.target.closest('#stage') || e.target.closest('.mat.drawing')) e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', e => e.preventDefault());

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('../../sw.js').catch(() => { });

  // test hook
  window.CI.app = { get R() { return R; }, get Q() { return Q; }, get W() { return W; }, get demo() { return demo; }, go, save, S, spoken, answer, startRound, showMe };
  renderHome();
})();
