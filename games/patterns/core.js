/* Pattern It! questions. No DOM. An item is { s: shape, c: colour, z: size (1 big, 0 small) }; a tower also has n, how many are in it. */
(function (root) {
  'use strict';
  const SHAPES = ['circle', 'square', 'triangle', 'star', 'heart'], COLORS = ['red', 'blue', 'green', 'yellow', 'purple'], MAX = { next: 4, sort: 3, odd: 3 };
  const mix = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const one = (a, r) => a[Math.floor(r() * a.length)];
  const same = (a, b) => a.s === b.s && a.c === b.c && a.z === b.z && a.n === b.n;

  // beads on a string with one missing: at the end, or (level 3) anywhere after the first repeat
  function next(level, r, i) {
    if (level === 4) return i % 2 ? two(r) : grow(r);
    const unit = one(level === 1 ? ['AB'] : level === 2 ? ['AAB', 'ABB', 'ABC'] : ['AABB', 'ABC', 'ABB', 'ABAC'], r);
    const sh = mix(SHAPES, r), co = mix(COLORS, r), kinds = [0, 1, 2].map(i => ({ s: sh[i], c: co[i], z: 1 }));
    const len = unit.length === 2 ? 6 + Math.floor(r() * 2) : unit.length * 2 + 1 + Math.floor(r() * 3);      // so the answer is not always the first bead
    const seq = Array.from({ length: len }, (_, i) => kinds['ABC'.indexOf(unit[i % unit.length])]);
    const gap = level === 3 && r() < 0.6 ? unit.length + Math.floor(r() * (len - unit.length)) : len - 1;
    return { kind: 'next', how: 'one', unit, seq, gaps: [gap], choices: mix(kinds, r) };
  }
  // level 4: a longer string with two beads missing. The first repeat is always whole
  function two(r) {
    for (;;) {
      const unit = one(['ABC', 'AAB', 'ABB', 'AABB', 'ABAC'], r), sh = mix(SHAPES, r), co = mix(COLORS, r), kinds = [0, 1, 2].map(i => ({ s: sh[i], c: co[i], z: 1 }));
      const u = unit.length, len = u * 2 + 2 + Math.floor(r() * 2), seq = Array.from({ length: len }, (_, i) => kinds['ABC'.indexOf(unit[i % u])]);
      const gaps = mix(Array.from({ length: len - u }, (_, i) => u + i), r).slice(0, 2).sort((a, b) => a - b);
      if (clear(seq, gaps)) return { kind: 'next', how: 'two', unit, seq, gaps, choices: mix(kinds, r) };
    }
  }
  // is there only one way to fill the gaps? Tries every repeat length that fits the beads that show
  function clear(seq, gaps) {
    for (let p = 1; p <= seq.length / 2; p++) {
      const seen = {};
      const fits = seq.every((it, i) => { if (gaps.includes(i)) return true; const o = seen[i % p]; seen[i % p] = it; return !o || same(o, it); });
      if (fits && !gaps.every(g => seen[g % p] && same(seen[g % p], seq[g]))) return false;
    }
    return true;
  }
  // level 4: towers that grow by one (five of them) or by two (four of them), one missing, never the first. No tower is higher than TOP
  const TOP = 8;
  function grow(r) {
    const by = r() < 0.6 ? 1 : 2, from = 1 + Math.floor(r() * (by === 1 ? 3 : 2)), it = { s: one(SHAPES, r), c: one(COLORS, r), z: 1 };
    const seq = Array.from({ length: by === 1 ? 5 : 4 }, (_, i) => Object.assign({}, it, { n: from + i * by })), gap = r() < 0.5 ? seq.length - 1 : 1 + Math.floor(r() * (seq.length - 2));
    const n = seq[gap].n, near = mix([-2, -1, 1, 2].filter(d => n + d >= 1 && n + d <= TOP), r).slice(0, 2);
    return { kind: 'next', how: 'grow', by, seq, gaps: [gap], choices: mix([n].concat(near.map(d => n + d)).map(k => Object.assign({}, it, { n: k })), r) };
  }
  // baskets: every thing goes in the basket that shares its colour, shape or size
  function sort(level, r) {
    const by = level === 1 ? 'c' : level === 2 ? one(['s', 'c'], r) : one(['s', 'z'], r);
    const bins = by === 'z' ? [1, 0] : mix(by === 'c' ? COLORS : SHAPES, r).slice(0, level === 1 ? 2 : 3);
    const s = one(SHAPES, r), c = one(COLORS, r), each = bins.length === 2 ? 3 : 2;
    const items = [];
    bins.forEach(b => { for (let i = 0; i < each; i++) items.push(Object.assign({ s: level === 1 ? s : one(SHAPES, r), c: level === 1 ? c : one(COLORS, r), z: 1 }, { [by]: b })); });
    return { kind: 'sort', by, bins, items: mix(items, r) };
  }
  // all alike but one. Level 3 adds a second difference that does not single anything out
  function odd(level, r) {
    const sh = mix(SHAPES, r), co = mix(COLORS, r), n = level === 1 ? 3 : level === 2 ? 4 : 5, at = Math.floor(r() * n);
    const items = Array.from({ length: n }, () => ({ s: sh[0], c: co[0], z: 1 }));
    let by = 'both';
    if (level === 1) items[at] = { s: sh[1], c: co[1], z: 1 };
    else if (level === 2) { by = one(['s', 'c', 'z'], r); items[at] = Object.assign({}, items[at], { [by]: by === 's' ? sh[1] : by === 'c' ? co[1] : 0 }); }
    else { by = one(['s', 'z'], r); mix([0, 0, 0, 1, 1], r).forEach((k, i) => { items[i].c = co[k]; }); items[at][by] = by === 's' ? sh[1] : 0; }
    return { kind: 'odd', by, items, at };
  }
  const MAKE = { next, sort, odd }, KINDS = Object.keys(MAKE);
  const round = (kinds, levelOf, n, rand) => Array.from({ length: n }, (_, i) => MAKE[kinds[i % kinds.length]](levelOf(kinds[i % kinds.length]), rand || Math.random, i));
  const api = { SHAPES, COLORS, MAX, TOP, KINDS, MAKE, same, clear, round };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CORE = api;
})(typeof window !== 'undefined' ? window : globalThis);
