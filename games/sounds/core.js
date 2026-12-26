/* Sound It! questions. No DOM. Tested in tests/test_new_core.cjs. */
(function (root) {
  'use strict';
  const PIC = {
    apple: '🍎', ant: '🐜', alligator: '🐊', bear: '🐻', ball: '⚽', banana: '🍌', bus: '🚌', cat: '🐱', car: '🚗', corn: '🌽', carrot: '🥕', cow: '🐮',
    dog: '🐶', duck: '🦆', door: '🚪', dolphin: '🐬', egg: '🥚', elephant: '🐘', fish: '🐟', frog: '🐸', fox: '🦊', fire: '🔥', goat: '🐐', guitar: '🎸', gorilla: '🦍',
    hat: '🎩', horse: '🐴', house: '🏠', hippo: '🦛', juice: '🧃', key: '🔑', kite: '🪁', lion: '🦁', leaf: '🍃', lemon: '🍋', ladybug: '🐞',
    moon: '🌙', mouse: '🐭', monkey: '🐵', milk: '🥛', nose: '👃', nut: '🥜', octopus: '🐙', pig: '🐷', panda: '🐼', pizza: '🍕', penguin: '🐧',
    rabbit: '🐰', rainbow: '🌈', rocket: '🚀', robot: '🤖', sun: '☀️', sock: '🧦', sandwich: '🥪', turtle: '🐢', tiger: '🐯', tent: '⛺', tomato: '🍅',
    umbrella: '☂️', van: '🚐', violin: '🎻', volcano: '🌋', whale: '🐳', watermelon: '🍉', 'yo-yo': '🪀', zebra: '🦓',
    bed: '🛏️', bat: '🦇', bug: '🐛', cup: '🥤', pen: '🖊️', web: '🕸️', map: '🗺️', box: '📦', bag: '👜', leg: '🦵', rat: '🐀', hen: '🐔'
  };
  // c and k make the same sound, so they never compete with each other
  const soundOf = l => (l === 'k' ? 'c' : l);
  const BY = {};
  Object.keys(PIC).forEach(w => { (BY[w[0]] = BY[w[0]] || []).push(w); });
  const EASY = 'smbtfp'.split(''), MORE = EASY.concat('cdhlrn'.split('')), ALL = Object.keys(BY);
  // letters whose sounds or shapes are easily mixed up: kept apart until level 3
  const CLOSE = ['bdp', 'mn', 'fv', 'sz', 'td', 'cg'];
  const close = (a, b) => CLOSE.some(g => g.includes(a) && g.includes(b));
  const WORDS = 'cat dog pig bus sun hat bed bat fox bug cup pen van nut web map box bag leg rat hen'.split(' ');
  const MAX = 3;

  const pickFrom = (a, r) => a[Math.floor(r() * a.length)];
  const mix = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // hear a sound, find the picture that starts with it
  function first(level, r, not) {
    const pool = (level === 1 ? EASY : level === 2 ? MORE : ALL).filter(l => !(not || []).includes(l));
    const letter = pickFrom(pool, r), word = pickFrom(BY[letter], r), n = level + 1;
    const others = [];
    for (const l of mix(ALL, r)) {
      if (others.length === n - 1) break;
      if (soundOf(l) === soundOf(letter) || others.some(w => soundOf(w[0]) === soundOf(l)) || (level < 3 && close(l, letter))) continue;
      others.push(pickFrom(BY[l], r));
    }
    return { kind: 'first', letter, word, choices: mix([word].concat(others), r) };
  }
  // make a three-letter word. given = letters already in place; tiles = what she can choose from
  function build(level, r, not) {
    const word = pickFrom(WORDS.filter(w => !(not || []).includes(w)), r), letters = word.split('');
    const given = level === 1 ? [null, letters[1], letters[2]] : [null, null, null];
    const extra = mix('abcdeghmnoprstu'.split('').filter(l => !letters.includes(l) && !(word.includes('c') && l === 'k')), r).slice(0, level === 2 ? 0 : 2);
    return { kind: 'build', word, given, tiles: mix((level === 1 ? [letters[0]] : letters).concat(extra), r) };
  }
  function round(kind, level, n, rand) {
    const r = rand || Math.random, out = [];
    for (let i = 0; i < n; i++) out.push(kind === 'first' ? first(level, r, out.map(q => q.letter)) : build(level, r, out.map(q => q.word)));
    return out;
  }
  const api = { PIC, BY, WORDS, MAX, soundOf, close, first, build, round };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CORE = api;
})(typeof window !== 'undefined' ? window : globalThis);
