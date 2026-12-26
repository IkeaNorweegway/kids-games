/* Pattern It! What comes next, sorting into baskets, and which one is different. */
(function () {
  'use strict';
  const K = window.KIT, C = window.CORE, { $, app, say, sfx } = K;
  const st = K.store('patternit-v1', { stars: 0, levels: {} }), S = st.data;
  const lvl = k => K.levelOf(S.levels, k);
  let kinds = C.KINDS, T = null;    // T: the sorting being done { left, held }
  const HEX = { red: '#f29e86', blue: '#7fa9dc', green: '#7fcfae', yellow: '#f2cf6b', purple: '#b6a6e3' };
  const PATH = {
    circle: '<circle cx="50" cy="50" r="42"/>', square: '<rect x="12" y="12" width="76" height="76" rx="10"/>', triangle: '<path d="M50 10L92 86H8z"/>',
    star: '<path d="M50 6l13 28 31 4-23 21 6 31-27-15-27 15 6-31L6 38l31-4z"/>', heart: '<path d="M50 88C10 60 4 40 12 25c8-15 28-14 38 3 10-17 30-18 38-3 8 15 2 35-38 63z"/>'
  };
  const pic = (it, fill) => `<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="translate(50 50) scale(${it.z ? 1 : 0.5}) translate(-50 -50)" fill="${fill || HEX[it.c]}" stroke="rgba(93,112,144,.35)" stroke-width="4" stroke-linejoin="round">${PATH[it.s]}</g></svg>`;
  const A = { s: 'circle', c: 'red', z: 1 }, B = { s: 'square', c: 'blue', z: 1 };
  const small = (it, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="${HEX[it.c]}">${PATH[it.s]}</g>`;
  const TILE = {
    next: `<svg viewBox="0 0 92 80"><path d="M0 40h92" stroke="#b9c6d8" stroke-width="3"/>${small(A, 2, 28, 0.24)}${small(B, 25, 28, 0.24)}${small(A, 48, 28, 0.24)}<circle cx="80" cy="40" r="10" fill="#fff" stroke="#8fb6e3" stroke-width="3" stroke-dasharray="5 4"/></svg>`,
    sort: `<svg viewBox="0 0 92 80">${small(A, 11, 8, 0.24)}${small(B, 57, 8, 0.24)}<path d="M4 42h36l-5 30H9zM52 42h36l-5 30H57z" fill="#fff" stroke="#b9a07c" stroke-width="3" stroke-linejoin="round"/></svg>`,
    odd: `<svg viewBox="0 0 92 80">${small(A, 14, 8, 0.28)}${small(A, 50, 8, 0.28)}${small(A, 14, 44, 0.28)}${small(B, 50, 44, 0.28)}</svg>`
  };
  const NAME = { next: 'What comes next', sort: 'Sorting', odd: 'Which is different' };

  function home() {
    K.stop();
    K.home(S.stars, C.KINDS.map((k, i) => `<button class="kind c${i + 1}" data-act="kind" data-kind="${k}" aria-label="${NAME[k]}">${TILE[k]}${K.levelDots(lvl(k), C.MAX)}</button>`).join(''));
  }
  function start(ks) {
    kinds = ks;
    K.round(C.round(ks, lvl, ks.length > 1 ? 6 : 5), show, (q, clean, stars) => { S.stars += stars; K.level(S.levels, q.kind, C.MAX, clean); st.save(); });
  }
  const q = () => K.R && K.R.qs[K.R.i];
  const ask = () => { const x = q(); if (x) say(x.kind === 'next' ? (x.gap === x.seq.length - 1 ? 'p_next' : 'p_gap') : 'p_' + x.kind); };
  function show(x) {
    app.className = 'screen play';
    let h = '';
    if (x.kind === 'next') h = `<div class="string">${x.seq.map((it, i) => `<span class="bead${i === x.gap ? ' gap' : ''}">${i === x.gap ? '' : pic(it)}</span>`).join('')}</div>
      <div class="tray">${x.choices.map((it, i) => `<button class="pick" data-act="pick" data-i="${i}" aria-label="${it.c} ${it.s}">${pic(it)}</button>`).join('')}</div>`;
    if (x.kind === 'odd') h = `<div class="tray odd">${x.items.map((it, i) => `<button class="pick" data-act="pick" data-i="${i}" aria-label="${it.z ? 'big' : 'small'} ${it.c} ${it.s}">${pic(it)}</button>`).join('')}</div>`;
    if (x.kind === 'sort') {
      T = { left: x.items.length, held: null };
      h = `<div class="tray things">${x.items.map((it, i) => `<button class="thing" data-i="${i}" aria-label="${it.z ? 'big' : 'small'} ${it.c} ${it.s}">${pic(it)}</button>`).join('')}</div>
        <div class="bins">${x.bins.map((b, i) => `<div class="bin" data-bin="${i}" role="button" aria-label="Basket"><span class="tag">${tag(x.by, b)}</span><div class="in"></div></div>`).join('')}</div>`;
    }
    app.innerHTML = K.bar() + `<div class="board" id="board">${h}</div>`;
    if (x.kind === 'sort') K.drag($('#board'), '.thing:not(.in), .bin', '.bin', (t, b) => { if (b && t.dataset.i != null) put(t, b); }, t => {
      // tapping works too: tap a thing, then its basket
      if (t.dataset.i != null) { document.querySelectorAll('.thing.held').forEach(e => e.classList.remove('held')); T.held = t; t.classList.add('held'); sfx.tap(); } else if (T.held) put(T.held, t);
    });
    ask();
  }
  // a basket's picture: a splash of colour, a grey shape, or a big and a small dot
  const tag = (by, b) => (by === 'c' ? `<svg viewBox="0 0 100 100"><path d="M50 8c12 0 14 14 24 16s20 8 16 20-2 14 0 24-12 22-24 18-16 6-28 4-14-14-24-18S4 56 10 44 8 24 24 20 38 8 50 8z" fill="${HEX[b]}"/></svg>` : pic(by === 's' ? { s: b, z: 1 } : { s: 'circle', z: b }, '#c3cedd'));
  function put(t, b) {
    const x = q(); if (!x || x.kind !== 'sort') return;
    const it = x.items[+t.dataset.i]; T.held = null; t.classList.remove('held');
    if (it[x.by] !== x.bins[+b.dataset.bin]) { K.miss(); sfx.oops(); K.shake(t); K.shake(b); return; }
    t.classList.add('in'); b.querySelector('.in').appendChild(t); sfx.tap(); T.left--;
    if (!T.left) { sfx.right(); say('yes'); K.later(K.next, 1200); }
  }
  function pick(el) {
    const x = q(); if (!x || $('.pick.yes') || el.classList.contains('no')) return;
    const i = +el.dataset.i, right = x.kind === 'odd' ? i === x.at : C.same(x.choices[i], x.answer);
    if (!right) { K.miss(); sfx.oops(); el.classList.add('no'); K.shake(el); return; }
    el.classList.add('yes');
    if (x.kind === 'next') { const g = $('.bead.gap'); g.innerHTML = pic(x.answer); g.classList.add('filled'); }
    sfx.right(); say('yes'); K.later(K.next, 1400);
  }

  K.onTap((act, el) => {
    if (act === 'home') home();
    else if (act === 'play') start(C.KINDS);
    else if (act === 'kind') start([el.dataset.kind]);
    else if (act === 'again') start(kinds);
    else if (act === 'say') ask();
    else if (act === 'pick') pick(el);
    else if (act === 'grownup') K.grownup({
      title: 'Pattern It!', note: 'What comes next: 1 two beads taking turns, 2 patterns of three, 3 longer patterns with a gap anywhere. Sorting: 1 by colour, 2 by colour or shape into three baskets, 3 by shape or size. Which is different: 1 a clear difference, 2 one difference, 3 colours that do not matter. Levels move up after 4 first-try answers and down after 2 misses.',
      rows: C.KINDS.map(k => ({ label: NAME[k] + ' level', get: () => lvl(k), set: v => { S.levels[k] = { level: +v, streak: 0, miss: 0 }; st.save(); }, choices: [[1, '1'], [2, '2'], [3, '3']] })),
      reset: () => { S.stars = 0; S.levels = {}; st.save(); }
    }, home);
  });
  window.GAME = { K, S, start, put };
  home();
})();
