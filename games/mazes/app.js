/* Maze It! The home screen is the row of mazes; playing one happens on Write It's maze screen (../handwriting/puzzles-ui.js),
 * which loads after this file and takes its icons, sounds, saving and maze list from window.HW. */
(function () {
  'use strict';
  const K = window.KIT, C = window.CORE, { app, star } = K;
  const st = K.store('mazeit-v1', { stars: {}, palm: true, unlockAll: false }), S = st.data;
  const ICON = {
    next: '<path class="fill" d="M6 5v14l9-7z"/><path d="M18.5 5v14"/>',
    watch: '<path d="M3.5 18C6 6 15 5 20.5 17" stroke-dasharray="0.1 4.2"/><circle class="fill" cx="3.5" cy="18" r="2.6"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'
  };
  const icon = n => (ICON[n] ? `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>` : K.icon(n));
  const btn = (act, ic, label, extra, cls) => `<button class="rb ${cls || ''}" data-act="${act}" aria-label="${label}" ${extra || ''}>${icon(ic)}</button>`;
  const starRow = n => `<span class="stars">${[1, 2, 3].map(i => star(i <= n)).join('')}</span>`;
  const totalStars = () => Object.values(S.stars).reduce((a, b) => a + b, 0);

  function home() {
    if (window.HW.onLeave) window.HW.onLeave();
    K.stop();
    const { open, mazeThumb } = window.HW.pz;
    let glow = false;
    app.className = 'screen';
    app.innerHTML = `<header class="bar">${K.hubBtn}<span class="right"><span class="starcount">${star(true)}<b>${totalStars()}</b></span>
      <button class="gear" data-act="grownup" aria-label="Grown-ups">${K.icon('gear')}</button></span></header>
      <div class="mazes">${C.MAZES.map((it, i) => {
        const n = S.stars[it.id] || 0, ok = open('maze', i), next = ok && !n && !glow; if (next) glow = true;
        return `<button class="mz ${ok ? '' : 'locked'} ${next ? 'next' : ''}" data-act="pz-play" data-kind="maze" data-i="${i}" ${ok ? '' : 'disabled'} aria-label="Maze ${i + 1}"><span class="who emo">${it.who}<i></i>${it.goal}</span>${mazeThumb(it)}<span class="st">${ok ? starRow(n) : icon('lock')}</span></button>`;
      }).join('')}</div>`;
  }

  window.HW.puzzles = Object.assign({}, window.HW.puzzles, { MAZES: C.MAZES, mazeFor: C.mazeFor });
  window.HW.ui = {
    icon, btn, star, starRow, say: K.say, S, app, totalStars,
    sfx: Object.assign({ stroke: K.sfx.tap, get: n => { const f = 660 * Math.pow(2, n / 12); K.tone(f, 0.14, 0, 0.07); K.tone(f * 1.5, 0.22, 0.07, 0.06); } }, K.sfx),
    save: { pz: { get maze() { return S.stars; }, set maze(v) { S.stars = v; } } }, persist: st.save
  };

  K.onTap(act => {                               // the pz-... buttons belong to puzzles-ui.js
    if (act === 'mazes') home();
    else if (act === 'grownup') K.grownup({
      title: 'Maze It!', note: 'Sixteen mazes: shapes and big rectangles take turns. There are 3 things to collect on the first and 12 on the last, further down the side paths as the mazes get harder. Each try is a new maze. The dotted button shows the way to the nearest thing, then to the end. Finishing a maze opens the next one. Three stars: everything collected, at most 2 bumps (3 on the last eight) and no help.',
      rows: [
        { label: 'Open mazes', get: () => (S.unlockAll ? '1' : ''), set: v => { S.unlockAll = !!v; st.save(); }, choices: [['', 'One at a time'], ['1', 'All of them']] },
        { label: 'Ignore fingers once a pencil is used', get: () => (S.palm ? '1' : ''), set: v => { S.palm = !!v; st.save(); }, choices: [['1', 'Yes'], ['', 'No']] }
      ],
      reset: () => { S.stars = {}; st.save(); }
    }, home);
  });
  // iOS: stop the page rubber-banding under the pencil
  document.addEventListener('touchmove', e => { if (e.target.closest('#stage')) e.preventDefault(); }, { passive: false });
  window.GAME = { K, S, home };
})();
