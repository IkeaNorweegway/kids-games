// Count It! questions, levels and spoken answers, no browser: node tests/test_math_core.cjs
const M = require('../games/math/core.js');
const { GLYPHS } = require('../games/math/glyphs.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL ' + m); } };
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ── every kind at every level, many times ──
for (const t of M.TYPES) {
  for (let L = 1; L <= M.MAX_LEVEL[t]; L++) {
    for (let k = 0; k < 400; k++) {
      const q = M.makeQuestion(t, L, rnd), tag = `${t} L${L} ${q.id}`;
      ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 20, tag + ' answer is a whole number 0-20: ' + q.answer);
      ok(q.answer <= q.max, tag + ' answer fits the number buttons');
      ok(String(q.answer).split('').every(d => GLYPHS[d]), tag + ' every digit can be written');
      ok(typeof q.say === 'string' && q.say.length > 10, tag + ' is spoken');
      if (t === 'add') {
        ok(q.a + q.b === q.answer && q.a >= 1 && q.b >= 1, tag + ' sum');
        ok(q.frames === (q.answer > 10 ? 2 : 1), tag + ' frames');
        if (q.frames === 2) ok(q.a <= 10 && q.b <= 10, tag + ' each part fits one frame');
        if (L === 1) ok(q.answer <= 5, tag + ' level 1 stays within 5');
        if (L <= 3) ok(q.answer <= 10, tag + ' within 10');
        if (L === 4) ok(q.answer >= 11, tag + ' level 4 crosses ten');
        ok(q.shown === (L !== 3), tag + ' counters shown except level 3');
      }
      if (t === 'sub') {
        ok(q.a - q.b === q.answer && q.b >= 1 && q.b <= q.a, tag + ' difference');
        ok(q.a <= q.frames * 10, tag + ' start number fits the frames');
        if (L === 1) ok(q.a <= 5 && q.answer >= 1, tag + ' level 1 within 5, never zero');
      }
      if (t === 'mul') {
        ok(q.g * q.n === q.answer && q.g >= 2 && q.n >= 1 && q.n <= 5, tag + ' groups of');
        ok(q.shown === (L !== 3), tag + ' level 3 shows one group');
      }
      if (t === 'div') {
        ok(q.total === q.f * q.answer && q.f >= 2 && q.answer >= 1 && q.total <= 20, tag + ' shares evenly');
        if (L === 1) ok(q.f === 2, tag + ' level 1 has two friends');
      }
      if (t === 'frac') {
        ok(q.num * q.den2 === q.answer * q.den, tag + ' equivalent: ' + `${q.num}/${q.den} = ${q.answer}/${q.den2}`);
        ok(q.answer >= 1 && q.answer <= q.den2 && q.num <= q.den, tag + ' proper amounts');
        if (L === 1) ok(q.shape === 'bar', tag + ' level 1 uses bars');
        ok(q.symbols === (L === 3), tag + ' symbols only at level 3');
      }
    }
  }
}
ok(Object.values(M.FRAC).flat().every(([n, d, d2]) => (n * d2) % d === 0), 'every fraction pair is a whole number of pieces');

// ── rounds: mixed, no repeats, no kind twice in a row when there is a choice ──
for (let k = 0; k < 200; k++) {
  const levels = { add: 2, sub: 2, mul: 1, div: 1, frac: 1 };
  const r = M.makeRound(M.TYPES, levels, 8, rnd);
  ok(r.length === 8, 'round length');
  ok(new Set(r.map(q => q.id)).size === r.length, 'no repeated question in a round');
  ok(r.every((q, i) => i === 0 || q.type !== r[i - 1].type), 'kinds interleave: ' + r.map(q => q.type).join(','));
  ok(new Set(r.slice(0, 5).map(q => q.type)).size === 5, 'first five cover all five kinds');
}
const only = M.makeRound(['div'], { div: 2 }, 5, rnd);
ok(only.every(q => q.type === 'div'), 'focus round keeps to one kind');
ok(M.makeRound([], {}, 5, rnd).length === 5, 'no kinds chosen falls back to all');

// ── spoken answers ──
const P = [['five', 5], ['5', 5], ['Five.', 5], ["it's seven", 7], ['for', 4], ['to', 2], ['ate', 8], ['tree', 3], ['twelve', 12],
  ['twenty', 20], ['zero', 0], ['three and two is five', 5], ['I want to say six', 6], ['banana', null], ['', null], ['14', 14], ['nineteen', 19]];
P.forEach(([t, n]) => ok(M.parseNumber(t) === n, `parse "${t}" -> ${n}, got ${M.parseNumber(t)}`));
ok(M.matchAnswer(['fight', 'five'], 5).result === 'right', 'any alternative that is the answer counts');
ok(M.matchAnswer(['six', 'sticks'], 5).result === 'wrong' && M.matchAnswer(['six'], 5).heard === 6, 'a clear wrong number is wrong');
ok(M.matchAnswer(['hello'], 5).result === 'unheard', 'no number heard');
ok(M.matchAnswer([], 5).result === 'unheard', 'nothing heard');

// ── levels move gently ──
let s = { level: 1 };
for (let i = 0; i < 3; i++) s = M.updateLevel(s, 'add', true);
ok(s.level === 1, 'three right does not move up yet');
s = M.updateLevel(s, 'add', true); ok(s.level === 2, 'four first-try answers in a row move up');
s = M.updateLevel(s, 'add', false); ok(s.level === 2, 'one miss stays');
s = M.updateLevel(s, 'add', true); s = M.updateLevel(s, 'add', false); ok(s.level === 2, 'misses must be in a row');
s = M.updateLevel(s, 'add', false); ok(s.level === 1, 'two misses in a row move down');
s = M.updateLevel(s, 'add', false); s = M.updateLevel(s, 'add', false); ok(s.level === 1, 'never below 1');
s = { level: 3 }; for (let i = 0; i < 12; i++) s = M.updateLevel(s, 'frac', true); ok(s.level === 3, 'never above the top level');

// ── writing help fades like Write It ──
ok([0, 1, 2].every(c => M.guideFor(c) === 2), 'first three times: full dots');
ok([3, 4, 5].every(c => M.guideFor(c) === 1), 'next three: faint dots');
ok([6, 7, 8].every(c => M.guideFor(c) === 0.5), 'next three: start dot');
ok(M.guideFor(9) === 0 && M.guideFor(40) === 0, 'then from memory');
ok(M.guideFor(30, 'dots') === 2 && M.guideFor(30, 'faint') === 1, 'grown-up can hold the help');
ok(M.starsFor(1) === 3 && M.starsFor(2) === 2 && M.starsFor(3) === 1, 'stars by tries');

// ── ten frame order: down the left column, then the right ──
ok(JSON.stringify([0, 4, 5, 9, 10].map(M.frameCell)) === JSON.stringify([{ frame: 0, col: 0, row: 0 }, { frame: 0, col: 0, row: 4 }, { frame: 0, col: 1, row: 0 }, { frame: 0, col: 1, row: 4 }, { frame: 1, col: 0, row: 0 }]), 'frame cell order');

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
