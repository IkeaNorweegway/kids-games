/* Count It! questions, levels and answer checking. No DOM.
 * Browser: window.CI.core.  Node: require('./core.js').  Tested in tests/test_math_core.cjs.
 *
 * Five kinds of question, each with a few levels:
 *   add  : ten frames (two columns of five). 1 sums to 5, shown | 2 sums to 10, shown | 3 sums to 10, numbers only | 4 sums 11 to 20, shown
 *   sub  : ten frames, take-away counters crossed out. Same four levels as add.
 *   mul  : groups of. 1 all groups shown, small | 2 all groups shown, up to 4 groups of 5 | 3 one group shown, she makes the rest
 *   div  : sharing cookies between friends. 1 two friends | 2 two or three friends | 3 up to four friends
 *   frac : equivalence. Colour the second shape to match the first. 1 halves to quarters (bars) | 2 thirds, quarters, eighths | 3 bigger pieces back to smaller numbers, symbols shown
 */
(function (root) {
  'use strict';

  const TYPES = ['add', 'sub', 'mul', 'div', 'frac'];
  const MAX_LEVEL = { add: 4, sub: 4, mul: 3, div: 3, frac: 3 };
  const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
  const int = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));

  const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
    'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
  const word = n => WORDS[n] || String(n);

  // Fraction pairs [num, den, newDen]: answer = num * newDen / den.
  const FRAC = {
    1: [[1, 2, 4], [2, 2, 4], [1, 2, 6], [1, 2, 8], [2, 2, 2], [1, 4, 8]],
    2: [[1, 3, 6], [2, 3, 6], [1, 4, 8], [3, 4, 8], [1, 2, 8], [3, 3, 6], [1, 2, 6]],
    3: [[2, 4, 2], [3, 6, 2], [4, 8, 2], [2, 6, 3], [4, 6, 3], [6, 8, 4], [2, 8, 4], [4, 4, 2]]
  };

  function makeQuestion(type, level, rng) {
    rng = rng || Math.random;
    level = Math.max(1, Math.min(MAX_LEVEL[type] || 1, level || 1));
    const q = { type, level };
    if (type === 'add') {
      let a, b;
      if (level === 1) { const s = int(rng, 2, 5); a = int(rng, 1, s - 1); b = s - a; }
      else if (level === 4) { a = int(rng, 6, 10); b = int(rng, Math.max(1, 11 - a), 10); }
      else { const s = int(rng, 3, 10); a = int(rng, 1, s - 1); b = s - a; }
      Object.assign(q, { a, b, answer: a + b, shown: level !== 3, frames: a + b > 10 ? 2 : 1, max: level === 4 ? 20 : 10,
        eq: [a, '+', b], say: `${word(a)} and ${word(b)} more. How many altogether?` });
    } else if (type === 'sub') {
      let a, b;
      if (level === 1) { a = int(rng, 2, 5); b = int(rng, 1, a - 1); }
      else if (level === 4) { a = int(rng, 11, 20); b = int(rng, 1, Math.min(10, a - 1)); }
      else { a = int(rng, 3, 10); b = int(rng, 1, a); }
      Object.assign(q, { a, b, answer: a - b, shown: level !== 3, frames: a > 10 ? 2 : 1, max: level === 4 ? 20 : 10,
        eq: [a, '−', b], say: `${word(a)}, take away ${word(b)}. How many are left?` });
    } else if (type === 'mul') {
      let g, n;
      if (level === 1) { g = int(rng, 2, 3); n = int(rng, 1, 3); }
      else { do { g = int(rng, 2, 4); n = int(rng, 2, 5); } while (g * n > 20); }
      Object.assign(q, { g, n, answer: g * n, shown: level !== 3, max: 20,
        eq: [g, '×', n], say: `${word(g)} groups of ${word(n)}. How many altogether?` });
    } else if (type === 'div') {
      let f, e;
      if (level === 1) { f = 2; e = int(rng, 1, 3); }
      else if (level === 2) { f = int(rng, 2, 3); e = int(rng, 1, 4); }
      else { do { f = int(rng, 2, 4); e = int(rng, 1, 5); } while (f * e > 20); }
      Object.assign(q, { total: f * e, f, answer: e, max: level === 1 ? 10 : 20,
        eq: [f * e, '÷', f], say: `Share ${word(f * e)} cookies with ${word(f)} friends. How many does each friend get?` });
    } else if (type === 'frac') {
      const [num, den, den2] = pick(rng, FRAC[level]);
      const shape = level === 1 ? 'bar' : pick(rng, ['bar', 'circle']);
      Object.assign(q, { num, den, den2, answer: num * den2 / den, shape, symbols: level === 3, max: 8,
        eq: null, say: `Colour the bottom one so it is the same as the top. How many pieces did you colour?` });
    }
    q.id = type + ':' + JSON.stringify(q.eq || [q.num, q.den, q.den2, q.shape]);
    return q;
  }

  // A round: kinds interleaved (no kind twice in a row when there is a choice), no question repeated.
  function makeRound(types, levels, n, rng) {
    rng = rng || Math.random;
    types = types.filter(t => TYPES.includes(t));
    if (!types.length) types = TYPES.slice();
    const out = [], seen = new Set();
    let bag = [];
    for (let i = 0; i < n; i++) {
      if (!bag.length) bag = types.slice().sort(() => rng() - 0.5);
      let t = bag.shift();
      if (out.length && t === out[out.length - 1].type && bag.length) { bag.push(t); t = bag.shift(); }
      let q, tries = 0;
      do { q = makeQuestion(t, levels[t] || 1, rng); tries++; } while (seen.has(q.id) && tries < 20);
      seen.add(q.id); out.push(q);
    }
    return out;
  }

  /* Spoken answers. Children's speech is noisy, so sound-alikes count ("for" = 4, "to" = 2, "ate" = 8).
   * Returns the last number said, or null. "three and two is five" gives 5. */
  const SOUNDS = {
    zero: 0, oh: 0, none: 0, nothing: 0, one: 1, won: 1, two: 2, to: 2, too: 2, tu: 2, three: 3, tree: 3, free: 3,
    four: 4, for: 4, fore: 4, five: 5, fife: 5, six: 6, sicks: 6, seven: 7, eight: 8, ate: 8, nine: 9, nein: 9,
    ten: 10, tin: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
    seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20
  };
  function parseNumber(text) {
    const toks = String(text || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean);
    let last = null;
    for (const t of toks) {
      if (/^\d+$/.test(t)) last = +t;
      else if (t in SOUNDS) {
        // "to" and "for" are only numbers when nothing better follows: "I want to say five" is 5
        last = SOUNDS[t];
      }
    }
    return last;
  }
  // alternatives: what the recogniser heard, best first. 'right' if any reading is the answer.
  function matchAnswer(alternatives, answer) {
    const nums = (alternatives || []).map(parseNumber);
    if (nums.includes(answer)) return { result: 'right', heard: answer };
    const first = nums.find(n => n !== null);
    if (first === undefined) return { result: 'unheard', heard: null };
    return { result: 'wrong', heard: first };
  }

  // Levels move up after four first-try answers in a row, and down after two misses in a row.
  function updateLevel(stat, type, firstTry) {
    const s = Object.assign({ level: 1, streak: 0, miss: 0 }, stat);
    if (firstTry) {
      s.miss = 0; s.streak++;
      if (s.streak >= 4 && s.level < MAX_LEVEL[type]) { s.level++; s.streak = 0; }
    } else {
      s.streak = 0; s.miss++;
      if (s.miss >= 2 && s.level > 1) { s.level--; s.miss = 0; }
    }
    return s;
  }

  // Writing help fades with practice, the same steps as Write It: 2 full dots, 1 faint dots, 0.5 start dot, 0 from memory.
  function guideFor(count, mode) {
    if (mode === 'dots') return 2;
    if (mode === 'faint') return count < 3 ? 2 : 1;
    return count < 3 ? 2 : count < 6 ? 1 : count < 9 ? 0.5 : 0;
  }
  const starsFor = attempts => (attempts <= 1 ? 3 : attempts === 2 ? 2 : 1);

  // Counting order for a ten frame of two columns of five: down the left column, then down the right.
  const frameCell = i => ({ frame: Math.floor(i / 10), col: Math.floor((i % 10) / 5), row: i % 5 });

  const api = { TYPES, MAX_LEVEL, WORDS, word, FRAC, makeQuestion, makeRound, parseNumber, matchAnswer, updateLevel, guideFor, starsFor, frameCell };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.CI = root.CI || {}; root.CI.core = api; }
})(typeof window !== 'undefined' ? window : globalThis);
