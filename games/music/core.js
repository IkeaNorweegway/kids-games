/* Music It! notes, tunes and the copy-me game. No DOM. Pads are numbered 0 to 7: do re mi fa so la ti do. */
(function (root) {
  'use strict';
  const PADS = [
    { a: '🐻', f: 261.63, c: '#f7c1b2' }, { a: '🐶', f: 293.66, c: '#f9d3ae' }, { a: '🐱', f: 329.63, c: '#f8e3a1' }, { a: '🐸', f: 349.23, c: '#c9e7b5' },
    { a: '🐰', f: 392.00, c: '#b5e3d3' }, { a: '🐵', f: 440.00, c: '#b9d8f3' }, { a: '🐭', f: 493.88, c: '#cdc8f1' }, { a: '🐥', f: 523.25, c: '#edc4e4' }
  ];
  // traditional tunes, one digit per note
  const TUNES = [
    { id: 'buns', pic: '🍞', name: 'Hot Cross Buns', n: '210 210 0000 1111 210' },
    { id: 'lamb', pic: '🐑', name: 'Mary Had a Little Lamb', n: '2101222 111 244 2101222 211 210' },
    { id: 'star', pic: '⭐', name: 'Twinkle Twinkle', n: '0044554 3322110 4433221 4433221 0044554 3322110' },
    { id: 'boat', pic: '🚣', name: 'Row Your Boat', n: '00012 21234 777444222000 43210' }
  ].map(t => Object.assign(t, { notes: t.n.replace(/ /g, '').split('').map(Number) }));
  const ECHO_PADS = [0, 2, 4, 7], ROUNDS = 5;         // four pads that always sound good together
  const echo = (len, rand) => { const r = rand || Math.random, s = []; while (s.length < len) { const p = ECHO_PADS[Math.floor(r() * 4)]; if (p !== s[s.length - 1] || r() < 0.2) s.push(p); } return s; };
  const echoLen = (level, i) => level + 1 + Math.floor(i / 2);       // level 1: 2 2 3 3 4 notes
  const MAX = 3, KEEP = 300;
  const api = { PADS, TUNES, ECHO_PADS, ROUNDS, MAX, KEEP, echo, echoLen };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CORE = api;
})(typeof window !== 'undefined' ? window : globalThis);
