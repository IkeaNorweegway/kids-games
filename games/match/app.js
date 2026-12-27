/* Match It! Three decks: digit and ten frame, animal sound and animal, letter sound and letter. */
(function () {
  'use strict';
  const K = window.KIT, C = window.CORE, { $, app, icon, say, sfx, btn } = K;
  const st = K.store('matchit-v1', { stars: 0, levels: {}, last: 2 }), S = st.data;
  const lvl = d => S.levels[d] || 1;
  let B = null;       // the board { ...core board, up: [card indexes turned over], found: Set, misses, busy }

  // ten frame, two columns of five, filled down the left side first (same as Count It)
  const frame = n => `<svg viewBox="0 0 104 244" aria-hidden="true"><rect x="6" y="6" width="92" height="232" rx="10" fill="#fbfcfe" stroke="#b8cbe3" stroke-width="5"/><path d="M52 6v232M6 52.4h92M6 98.8h92M6 145.2h92M6 191.6h92" stroke="#d6e1ee" stroke-width="3.5"/>${Array.from({ length: n }, (_, i) => `<circle cx="${i < 5 ? 29 : 75}" cy="${29.2 + (i % 5) * 46.4}" r="16" fill="${i < 5 ? '#f29e86' : '#7fa9dc'}"/>`).join('')}</svg>`;
  const DECK = {
    numbers: ['Numbers and ten frames', `<span class="duo"><b>3</b>${frame(3)}</span>`],
    animals: ['Animal sounds', `<span class="duo">${icon('speaker')}<b class="emo">🐮</b></span>`],
    letters: ['Letter sounds', `<span class="duo">${icon('speaker')}<b>a</b></span>`]
  };
  function home() {
    K.stop(); B = null;
    K.home(S.stars, C.DECKS.map((d, i) => `<button class="kind c${i + 1}" data-act="deck" data-deck="${d}" aria-label="${DECK[d][0]}">${DECK[d][1]}${K.levelDots(lvl(d), C.MAX)}</button>`).join(''));
  }
  const face = c => ({ digit: () => `<b>${c.v}</b>`, letter: () => `<b>${c.v}</b>`, frame: () => frame(c.v), pic: () => `<b class="emo">${C.ANIMALS[c.v]}</b>`, sound: () => icon('speaker') }[c.face]());
  // what a card says when it is turned over. The ten frame stays quiet, so she counts it herself
  const voice = c => (c.face === 'digit' ? ['n_' + c.v] : c.face === 'sound' ? [(B.deck === 'animals' ? 'an_' : 'ph_') + c.v] : []);
  const both = v => (B.deck === 'numbers' ? ['n_' + v] : B.deck === 'animals' ? ['an_' + v, 'w_' + v] : ['ph_' + v, 'w_' + C.KEY[v]]);

  function start(deck) {
    K.stop(); S.last = C.DECKS.indexOf(deck); st.save();
    B = Object.assign(C.board(deck, lvl(deck)), { up: [], found: new Set(), misses: 0, busy: false });
    app.className = 'screen play';
    app.innerHTML = `<header class="bar">${btn('home', 'back', 'Back')}<div class="dots">${Array(B.pairs).fill('<i></i>').join('')}</div>${btn('say', 'speaker', 'Hear it again')}</header>
      <div class="table" id="table">${B.cards.map((c, i) => `<button class="mc ${B.open ? 'up' : ''} f-${c.face}" data-act="card" data-i="${i}" aria-label="Card ${i + 1}"><span class="in"><span class="bk">${K.star(true)}</span><span class="fr">${face(c)}</span></span></button>`).join('')}</div>`;
    size(); say('p_match');
  }
  function size() {
    const t = $('#table'); if (!t || !B) return;
    const w = t.clientWidth - 24, h = t.clientHeight - 24, n = B.cards.length, cols = C.columns(n, w > h), rows = n / cols, gap = 14;
    const s = Math.floor(Math.min((w - gap * (cols - 1)) / cols, (h - gap * (rows - 1)) / rows, 240));
    t.style.gridTemplateColumns = `repeat(${cols},${s}px)`; t.style.gridAutoRows = s + 'px'; t.style.setProperty('--s', s + 'px');
  }
  window.addEventListener('resize', size);
  const el = i => $(`[data-i="${i}"]`);
  const mark = (i, cls, on) => { const e = el(i); if (e) e.classList.toggle(cls, on); };

  async function flip(i) {
    const b = B; if (!b || b.busy || b.found.has(b.cards[i].pair)) return;
    if (b.up.includes(i)) { say(...voice(b.cards[i])); return; }       // tap a turned card to hear it again
    b.up.push(i); mark(i, b.open ? 'sel' : 'up', true); sfx.tap();
    if (b.up.length < 2) { say(...voice(b.cards[i])); return; }
    b.busy = true;
    const [x, y] = b.up.map(k => b.cards[k]);
    await say(...voice(b.cards[i])); if (B !== b) return;
    if (x.pair === y.pair) {
      b.found.add(x.pair); b.up.forEach(k => { mark(k, 'sel', false); mark(k, 'ok', true); });
      const d = document.querySelectorAll('.dots i')[b.found.size - 1]; if (d) d.className = 's3';
      sfx.right(); b.up = [];
      const last = b.found.size === b.pairs; b.busy = last;
      await say(...both(x.v)); if (B !== b || !last) return;
      const stars = C.stars(b.misses, b); S.stars += stars;
      S.levels[b.deck] = Math.max(1, Math.min(C.MAX, lvl(b.deck) + (stars === 3 ? 1 : stars === 1 ? -1 : 0))); st.save();
      K.later(() => K.win(stars), 500);
    } else {
      b.misses++;
      if (b.open) { sfx.oops(); b.up.forEach(k => { mark(k, 'sel', false); K.shake(el(k)); }); b.up = []; b.busy = false; return; }
      K.later(() => { b.up.forEach(k => mark(k, 'up', false)); b.up = []; b.busy = false; }, 1300);
    }
  }

  K.onTap((act, e) => {
    if (act === 'home') home();
    else if (act === 'play') start(C.DECKS[(S.last + 1) % 3]);
    else if (act === 'deck') start(e.dataset.deck);
    else if (act === 'again') start(C.DECKS[S.last]);
    else if (act === 'say') { if (B && !B.busy) { if (B.up.length) say(...voice(B.cards[B.up[0]])); else say('p_match'); } }
    else if (act === 'card') flip(+e.dataset.i);
    else if (act === 'grownup') K.grownup({
      title: 'Match It!', note: 'Numbers: a digit goes with its ten frame, 0 to 10. Animals: a sound goes with its animal. Letters: a sound goes with its letter. Level 1 has 3 pairs, all face up. Levels 2 to 5 are memory games with 3, 4, 6 and 8 pairs. Three stars move a deck up a level and one star moves it down. <a href="credits.html">Who recorded the animal sounds</a>',
      rows: C.DECKS.map(d => ({ label: DECK[d][0] + ' level', get: () => lvl(d), set: v => { S.levels[d] = +v; st.save(); }, choices: C.LEVELS.map((_, i) => [i + 1, String(i + 1)]) })),
      reset: () => { S.stars = 0; S.levels = {}; st.save(); }
    }, home);
  });
  window.GAME = { K, S, start, flip, get B() { return B; } };
  home();
})();
