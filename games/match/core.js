/* Match It! decks and boards. No DOM. A card is { pair, face, v }: two cards with the same pair go together. */
(function (root) {
  'use strict';
  const ANIMALS = { cow: '🐮', dog: '🐶', cat: '🐱', duck: '🦆', pig: '🐷', sheep: '🐑', horse: '🐴', rooster: '🐓', lion: '🦁', frog: '🐸', bee: '🐝', snake: '🐍', mouse: '🐭', owl: '🦉' };
  // the word said with each letter's sound once the pair is found
  const KEY = { a: 'apple', b: 'bear', c: 'cat', d: 'dog', e: 'egg', f: 'fish', g: 'goat', h: 'hat', i: 'insect', j: 'juice', k: 'key', l: 'lion', m: 'moon', n: 'nose', o: 'octopus', p: 'pig', q: 'queen', r: 'rabbit', s: 'sun', t: 'turtle', u: 'umbrella', v: 'violin', w: 'whale', x: 'fox', y: 'yo-yo', z: 'zebra' };
  const DECKS = ['numbers', 'animals', 'letters'];
  // level 1 is played with every card face up; after that it is a memory game that grows
  const LEVELS = [{ pairs: 3, open: true }, { pairs: 3 }, { pairs: 4 }, { pairs: 6 }, { pairs: 8 }], MAX = LEVELS.length;
  // letters that sound alike never share a board; letters that are easily mixed up wait until the bigger boards
  const NEVER = ['ckq'], LATER = ['ei', 'bdp', 'mn', 'fv', 'sz', 'uoa', 'td', 'gjc'];
  const mix = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function choose(deck, n, level, r) {
    if (deck === 'numbers') return mix(Array.from({ length: 11 }, (_, i) => i), r).slice(0, n);
    if (deck === 'animals') return mix(Object.keys(ANIMALS), r).slice(0, n);
    const apart = level >= 4 ? NEVER : NEVER.concat(LATER), out = [];
    for (const l of mix(Object.keys(KEY), r)) {
      if (out.length === n) break;
      if (!apart.some(g => g.includes(l) && out.some(o => g.includes(o)))) out.push(l);
    }
    return out;
  }
  const FACES = { numbers: ['digit', 'frame'], animals: ['sound', 'pic'], letters: ['sound', 'letter'] };
  function board(deck, level, rand) {
    const r = rand || Math.random, L = LEVELS[level - 1], vals = choose(deck, L.pairs, level, r);
    return { deck, level, open: !!L.open, pairs: L.pairs, cards: mix(vals.flatMap((v, i) => FACES[deck].map(face => ({ pair: i, face, v }))), r) };
  }
  const stars = (misses, b) => (misses <= (b.open ? 1 : b.pairs) ? 3 : misses <= (b.open ? 3 : b.pairs * 2) ? 2 : 1);
  // columns that suit the shape of the screen
  const columns = (n, wide) => (n === 16 ? 4 : n === 12 ? (wide ? 4 : 3) : n === 8 ? (wide ? 4 : 2) : wide ? 3 : 2);
  const api = { ANIMALS, KEY, DECKS, LEVELS, MAX, NEVER, LATER, board, stars, columns };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CORE = api;
})(typeof window !== 'undefined' ? window : globalThis);
