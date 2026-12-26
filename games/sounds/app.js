/* Sound It! Hear a letter sound and find the picture that starts with it; put letters together into a word. */
(function () {
  'use strict';
  const K = window.KIT, C = window.CORE, { $, app, icon, say, sfx } = K;
  const st = K.store('soundit-v1', { stars: 0, levels: {}, last: 'build' });
  const S = st.data, KINDS = ['first', 'build'];
  let kind = 'first', B = null;     // B: the word being built { slots, used }

  const PICS = { first: `<span class="duo emo">👂🍎</span>`, build: `<span class="abc"><b>c</b><b>a</b><b>t</b></span>` };
  function home() {
    K.stop();
    K.home(S.stars, KINDS.map((k, i) => `<button class="kind c${i + 1}" data-act="kind" data-kind="${k}" aria-label="${k === 'first' ? 'First sounds' : 'Make words'}">${PICS[k]}${K.levelDots(K.levelOf(S.levels, k), C.MAX)}</button>`).join(''));
  }
  function start(k) {
    kind = k; S.last = k; st.save();
    K.round(C.round(k, K.levelOf(S.levels, k), 5), show, (q, clean, stars) => { S.stars += stars; K.level(S.levels, q.kind, C.MAX, clean); st.save(); });
  }
  const q = () => K.R && K.R.qs[K.R.i];
  function ask(full) {
    const x = q(); if (!x) return;
    if (x.kind === 'first') say(...(full ? ['p_first'] : []), 'ph_' + x.letter, 'ph_' + x.letter);
    else say(...(full ? ['p_build'] : []), 'w_' + x.word);
  }
  function show(x) {
    app.className = 'screen play';
    if (x.kind === 'first') {
      app.innerHTML = K.bar() + `<div class="board"><button class="letter" data-act="say" aria-label="Hear the sound">${x.letter}${icon('speaker')}</button>
        <div class="tray">${x.choices.map(w => `<button class="pick emo" data-act="pick" data-w="${w}" aria-label="${w}">${C.PIC[w]}</button>`).join('')}</div></div>`;
    } else {
      B = { slots: x.given.slice(), tiles: x.tiles, used: [], busy: false };
      app.innerHTML = K.bar() + `<div class="board" id="build"><button class="pick emo word" data-act="say" aria-label="Hear the word">${C.PIC[x.word]}</button>
        <div class="slots">${x.word.split('').map((_, i) => `<span class="slot" data-slot="${i}"></span>`).join('')}</div>
        <div class="tray" id="tiles">${x.tiles.map((l, i) => `<button class="tile" data-tile="${i}" aria-label="${l}">${l}</button>`).join('')}</div></div>`;
      paint();
      K.drag($('#build'), '.tile', '.slot', (t, s) => { if (s) place(+t.dataset.tile, +s.dataset.slot); }, t => place(+t.dataset.tile, B.slots.indexOf(null)));
    }
    ask(K.R.i === 0);
  }
  function paint() {
    B.slots.forEach((l, i) => { const s = $(`[data-slot="${i}"]`); s.textContent = l || ''; s.classList.toggle('full', !!l); });
    B.tiles.forEach((_, i) => { $(`[data-tile="${i}"]`).classList.toggle('gone', B.used.includes(i)); });
  }
  // a letter only stays in its own place, so the word can never end up wrong
  async function place(tile, slot) {
    const x = q(); if (!x || !B || B.busy || B.used.includes(tile) || slot < 0 || B.slots[slot]) return;
    const l = B.tiles[tile];
    if (x.word[slot] !== l) { K.miss(); sfx.oops(); K.shake($(`[data-slot="${slot}"]`)); say('ph_' + l, 'w_' + x.word); return; }
    B.slots[slot] = l; B.used.push(tile); paint(); sfx.tap();
    if (B.slots.includes(null)) { say('ph_' + l); return; }
    B.busy = true;
    // blend: each sound in turn, then the whole word
    for (let i = 0; i < 3; i++) {
      const s = $(`[data-slot="${i}"]`); if (!s) return;
      s.classList.add('lit'); if (!await say('ph_' + x.word[i])) return; s.classList.remove('lit');
    }
    document.querySelectorAll('.slot').forEach(s => s.classList.add('lit'));
    sfx.right(); $('.word').classList.add('yes');
    if (await say('w_' + x.word)) K.later(K.next, 700);
  }
  async function pick(el) {
    const x = q(); if (!x || x.kind !== 'first' || $('.pick.yes') || el.classList.contains('no')) return;
    const w = el.dataset.w;
    if (w === x.word) { el.classList.add('yes'); sfx.right(); if (await say('ph_' + x.letter, 'w_' + w)) K.later(K.next, 600); return; }
    K.miss(); el.classList.add('no'); K.shake(el); sfx.oops();
    say('w_' + w, 'ph_' + x.letter);
  }

  K.onTap((act, el) => {
    if (act === 'home') home();
    else if (act === 'play') start(S.last === 'first' ? 'build' : 'first');      // take turns between the two
    else if (act === 'kind') start(el.dataset.kind);
    else if (act === 'again') start(kind);
    else if (act === 'say') { if (!(B && B.busy && q() && q().kind === 'build') && !$('.pick.yes')) ask(false); }
    else if (act === 'pick') pick(el);
    else if (act === 'grownup') {
      const lv = (k, label) => ({ label, get: () => K.levelOf(S.levels, k), set: v => { S.levels[k] = { level: +v, streak: 0, miss: 0 }; st.save(); }, choices: [[1, '1'], [2, '2'], [3, '3']] });
      K.grownup({ title: 'Sound It!', note: 'First sounds: 1 two pictures and six common sounds, 2 three pictures and twelve sounds, 3 four pictures and every sound, close ones too. Words: 1 find the first letter, 2 put three letters in order, 3 with two extra letters. Levels move up after 4 first-try answers and down after 2 misses.', rows: [lv('first', 'First sounds level'), lv('build', 'Words level')], reset: () => { S.stars = 0; S.levels = {}; st.save(); } }, home);
    }
  });
  window.GAME = { K, S, start, place, get B() { return B; } };
  home();
})();
