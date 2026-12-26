/* Music It! Animal pads to play freely and record, a copy-me game, and tunes to follow by the light. */
(function () {
  'use strict';
  const K = window.KIT, C = window.CORE, { $, app, icon, say, sfx, btn } = K;
  const st = K.store('musicit-v1', { stars: 0, levels: {}, song: [] }), S = st.data;
  let G = null;      // { mode, tune, at, seq, turn, rec, t0, playing }

  function note(i, when) {
    const f = C.PADS[i].f;
    K.tone(f, 0.7, when, 0.16, 'triangle'); K.tone(f * 2, 0.35, when, 0.04); K.tone(f * 3, 0.15, when, 0.02);
  }
  function light(i, ms) { const p = $(`[data-pad="${i}"]`); if (!p) return; p.classList.add('hit'); K.later(() => p.classList.remove('hit'), ms || 260); }

  function home() {
    K.stop(); G = null;
    const tile = (i, mode, inner, label, lv) => `<button class="kind c${i % 5}" data-act="mode" data-mode="${mode}" aria-label="${label}">${inner}${lv || ''}</button>`;
    K.home(S.stars, tile(1, 'free', `<span class="big">${icon('note', 'mi')}</span>`, 'Play music') + tile(3, 'echo', `<span class="big">${icon('ear', 'mi')}</span>`, 'Copy me', K.levelDots(K.levelOf(S.levels, 'echo'), C.MAX))
      + C.TUNES.map((t, i) => tile(i + 4, t.id, `<span class="big emo">${t.pic}</span>`, t.name)).join(''));
  }
  const pads = list => `<div class="pads n${list.length}" id="pads">${list.map(i => `<button class="pad" data-pad="${i}" style="--c:${C.PADS[i].c}" aria-label="Note ${i + 1}"><span class="emo">${C.PADS[i].a}</span></button>`).join('')}</div>`;

  function start(mode) {
    if (mode === 'echo') return startEcho();
    K.stop();
    const tune = C.TUNES.find(t => t.id === mode);
    G = { mode, tune, at: 0, misses: 0, rec: false, playing: false };
    app.className = 'screen play';
    app.innerHTML = `<header class="bar">${btn('home', 'back', 'Back')}${tune ? `<div class="prog"><i id="prog"></i></div><span class="tpic emo">${tune.pic}</span>` : `<div class="tools">${btn('rec', 'rec', 'Record a song', 'recb')}${btn('playsong', 'play', 'Play my song', S.song.length ? 'go' : 'go off')}</div><span class="rbpad"></span>`}</header>${pads([0, 1, 2, 3, 4, 5, 6, 7])}`;
    if (tune) { say('p_follow'); guide(); }
  }
  // follow the light: the next pad glows, any other pad still plays but the tune waits
  function guide() {
    document.querySelectorAll('.pad.glow').forEach(p => p.classList.remove('glow'));
    $('#prog').style.width = 100 * G.at / G.tune.notes.length + '%';
    const p = $(`[data-pad="${G.tune.notes[G.at]}"]`); if (p) p.classList.add('glow');
  }

  // copy me: listen to a few notes, then play them back
  function startEcho() {
    const lv = K.levelOf(S.levels, 'echo');
    G = { mode: 'echo' };
    K.round(Array.from({ length: C.ROUNDS }, (_, i) => ({ seq: C.echo(C.echoLen(lv, i)) })), q => {
      G = { mode: 'echo', seq: q.seq, at: 0, turn: false };
      app.className = 'screen play';
      app.innerHTML = K.bar() + pads(C.ECHO_PADS);
      listen(K.R.i === 0);
    }, (q, clean, stars) => { S.stars += stars; K.level(S.levels, 'echo', C.MAX, clean); st.save(); });
  }
  async function listen(speak) {
    const g = G; g.turn = false; g.at = 0; $('#pads').classList.add('wait');
    if (speak && !await say('p_listen')) return;
    if (G !== g) return;
    const step = 620;
    g.seq.forEach((n, i) => K.later(() => { if (G === g) { note(n); light(n, 420); } }, 350 + i * step));
    K.later(() => { if (G !== g) return; g.turn = true; $('#pads').classList.remove('wait'); if (speak) say('p_turn'); }, 350 + g.seq.length * step);
  }

  function press(i) {
    if (!G) return;
    if (G.mode === 'echo') {
      if (!G.turn) return;
      note(i); light(i);
      if (i !== G.seq[G.at]) { K.miss(); G.turn = false; K.shake($(`[data-pad="${i}"]`)); K.later(() => listen(false), 900); return; }
      if (++G.at === G.seq.length) { G.turn = false; K.later(() => sfx.right(), 450); K.later(K.next, 1400); }
      return;
    }
    note(i); light(i);
    if (G.tune) {
      if (i !== G.tune.notes[G.at]) { G.misses++; return; }
      G.at++;
      if (G.at === G.tune.notes.length) {
        $('#prog').style.width = '100%'; document.querySelectorAll('.pad.glow').forEach(p => p.classList.remove('glow'));
        const t = G.tune; G = { mode: t.id, done: true };
        S.stars += 3; st.save(); K.later(() => K.win(3), 900);
      } else guide();
    } else if (G.rec && G.song.length < C.KEEP) G.song.push([i, Math.round(performance.now() - G.t0)]);
  }
  function record() {
    if (!G || G.mode !== 'free') return;
    if (G.playing) endSong();
    G.rec = !G.rec; $('.recb').classList.toggle('live', G.rec); $('.recb').innerHTML = icon(G.rec ? 'stop' : 'rec');
    if (G.rec) { G.song = []; G.t0 = performance.now(); return; }
    if (G.song.length) { const t = G.song[0][1]; S.song = G.song.map(([p, ms]) => [p, ms - t]); st.save(); }      // an empty take keeps the old song
    $('[data-act=playsong]').classList.toggle('off', !S.song.length);
  }
  function endSong() { K.stop(); G.playing = false; const b = $('[data-act=playsong]'); if (b) b.innerHTML = icon('play'); document.querySelectorAll('.pad.hit').forEach(p => p.classList.remove('hit')); }
  function playSong() {
    if (!G || G.mode !== 'free') return;
    if (G.rec) record();
    if (G.playing) { endSong(); return; }
    if (!S.song.length) return;
    G.playing = true; $('[data-act=playsong]').innerHTML = icon('stop');
    S.song.forEach(([p, ms]) => K.later(() => { note(p); light(p); }, 150 + ms));
    K.later(endSong, S.song[S.song.length - 1][1] + 900);
  }

  // pads sound the moment they are touched, and several can be played at once
  document.addEventListener('pointerdown', e => { const p = e.target.closest('[data-pad]'); if (p) { e.preventDefault(); press(+p.dataset.pad); } });
  document.addEventListener('keydown', e => { const p = e.target.closest && e.target.closest('[data-pad]'); if (p && !e.repeat && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); press(+p.dataset.pad); } });

  let lastMode = 'free';
  K.onTap((act, el) => {
    if (act === 'home') home();
    else if (act === 'play') start(lastMode = 'free');
    else if (act === 'mode') start(lastMode = el.dataset.mode);
    else if (act === 'again') start(lastMode);
    else if (act === 'say') { if (G && G.mode === 'echo' && G.turn) listen(false); }
    else if (act === 'rec') record();
    else if (act === 'playsong') playSong();
    else if (act === 'grownup') K.grownup({
      title: 'Music It!', note: 'Play music: eight pads from low to high. The red button records a song (one is kept, on this device) and the green one plays it. Copy me: listen, then play the notes back; a mistake plays them again. Tunes: the glowing pad is the next note, and the tune waits for it.',
      rows: [{ label: 'Copy me level', get: () => K.levelOf(S.levels, 'echo'), set: v => { S.levels.echo = { level: +v, streak: 0, miss: 0 }; st.save(); }, choices: [[1, '1 (2 to 4 notes)'], [2, '2 (3 to 5 notes)'], [3, '3 (4 to 6 notes)']] }],
      reset: () => { S.stars = 0; S.levels = {}; S.song = []; st.save(); }
    }, home);
  });
  window.GAME = { K, S, start, press, get G() { return G; } };
  home();
})();
