// Logic of Maze It, Sound It, Pattern It, Match It and Music It, plus the voice clips they need: node tests/test_new_core.cjs
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const G = n => require(`../games/${n}/core.js`);
const clips = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8').split('=').slice(1).join('=').trim().replace(/;$/, ''));
const V = clips('shared/voices.js'), ZV = clips('games/zoo/voices.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL ' + m); } };
const N = 400, uniq = a => new Set(a).size === a.length;

// ── Maze It ──
const H = G('mazes'), Z = require('../games/handwriting/puzzles.js');
ok(H.MAZES.length === 8 && uniq(H.MAZES.map(m => m.id)) && H.MAZES[0].cols * H.MAZES[0].rows > Math.max(...Z.MAZES.map(m => m.cols * m.rows)), 'mazes: eight, all bigger than the biggest in Write It');
ok(Z.MAZES.length === 12, 'Write It keeps its twelve mazes');
H.MAZES.forEach((it, i) => {
  const n = it.cols * it.rows;
  ok(!i || n > H.MAZES[i - 1].cols * H.MAZES[i - 1].rows, it.id + ': bigger than the one before'); ok(V[it.line], 'voice ' + it.line);
  for (let s = 1; s <= 12; s++) for (const tall of [false, true]) {
    const m = H.mazeFor(it, s * 55, tall); let e = 0; m.open.forEach(o => { e += [Z.N, Z.E, Z.S, Z.W].filter(b => o & b).length; });
    ok(e / 2 === n - 1 && Z.solveFrom(m, 0).length > 1 && m.cols === (tall ? it.rows : it.cols), `${it.id}: one way through, turned with the screen`);
  }
  ok(JSON.stringify(H.mazeFor(it, 55)) === JSON.stringify(H.mazeFor(it, 55)), it.id + ': same seed, same maze');
  let sum = 0, hard = 0; for (let s = 0; s < 40; s++) { sum += H.hardness(Z.makeMaze(it.cols, it.rows, s * 31 + 1)); hard += H.hardness(H.mazeFor(it, s * 31 + 1)); }
  ok(hard > sum * 1.15, `${it.id}: clearly harder than plain mazes this size (${(hard / sum).toFixed(2)} times)`);
});
ok(Z.mazeStars(3, false, 2) === 3 && Z.mazeStars(5, false, 2) === 2 && Z.mazeStars(0, true, 2) === 2 && Z.mazeStars(2, false) === 2, 'big mazes allow a few more bumps, small ones do not');

// ── Sound It ──
const S = G('sounds');
for (const l of [1, 2, 3]) for (let i = 0; i < N; i++) {
  const r = S.round('first', l, 5), b = S.round('build', l, 5);
  ok(r.length === 5 && uniq(r.map(q => q.letter)) && uniq(b.map(q => q.word)), 'sounds: five different questions');
  r.forEach(q => {
    ok(q.choices.length === l + 1 && uniq(q.choices) && q.choices.includes(q.word), 'first: choices');
    ok(q.choices.filter(w => S.soundOf(w[0]) === S.soundOf(q.letter)).length === 1, `first: only one right answer (${q.letter}: ${q.choices})`);
    if (l < 3) ok(q.choices.every(w => w === q.word || !S.close(w[0], q.letter)), 'first: close sounds wait for level 3');
  });
  b.forEach(q => {
    const need = q.word.split('').filter((c, k) => q.given[k] === null);
    ok(need.every(c => q.tiles.includes(c)) && q.tiles.length === [3, 3, 5][l - 1], `build: tiles for ${q.word} at ${l}: ${q.tiles}`);
    ok(uniq(q.tiles), 'build: no letter twice');
    ok(!(q.word.includes('c') && q.tiles.includes('k')), 'build: no k beside a c word');
  });
}
Object.keys(S.PIC).forEach(w => ok(V['w_' + w], 'voice for ' + w));
S.WORDS.forEach(w => ok(w.length === 3 && S.PIC[w] && uniq(w.split('')), 'word ' + w));
'abcdefghijklmnopqrstuvwxyz'.split('').forEach(l => ok(V['ph_' + l], 'sound of ' + l));

// ── Pattern It ──
const P = G('patterns');
for (const l of [1, 2, 3]) for (let i = 0; i < N; i++) {
  const n = P.MAKE.next(l, Math.random), s = P.MAKE.sort(l, Math.random), o = P.MAKE.odd(l, Math.random);
  ok(n.seq.every((it, k) => k < n.unit.length || P.same(it, n.seq[k - n.unit.length])), 'next: repeats');
  ok(n.gap >= n.unit.length && n.gap < n.seq.length && P.same(n.answer, n.seq[n.gap]) && n.choices.filter(c => P.same(c, n.answer)).length === 1, 'next: one right answer');
  ok(n.seq.length <= 11 && n.choices.length === 3, 'next: fits');
  ok(uniq(s.bins) && s.items.length === 6 && s.items.every(it => s.bins.includes(it[s.by])) && s.bins.every(b => s.items.some(it => it[s.by] === b)), 'sort: every thing has one basket');
  // the odd one is odd, and nothing else is the only one of its kind
  const lone = ['s', 'c', 'z'].flatMap(k => o.items.map((it, j) => (o.items.filter(x => x[k] === it[k]).length === 1 ? j : -1))).filter(j => j >= 0);
  ok(lone.length && lone.every(j => j === o.at), 'odd: exactly one is different, level ' + l);
}

// ── Match It ──
const M = G('match');
for (const d of M.DECKS) for (let l = 1; l <= M.MAX; l++) for (let i = 0; i < 200; i++) {
  const b = M.board(d, l);
  ok(b.cards.length === M.LEVELS[l - 1].pairs * 2, `${d} ${l}: number of cards`);
  for (let p = 0; p < b.pairs; p++) { const c = b.cards.filter(x => x.pair === p); ok(c.length === 2 && c[0].v === c[1].v && c[0].face !== c[1].face, `${d}: a pair is two different faces of one thing`); }
  const vals = [...new Set(b.cards.map(c => c.v))]; ok(vals.length === b.pairs, `${d}: no thing twice`);
  if (d === 'letters') (l >= 4 ? M.NEVER : M.NEVER.concat(M.LATER)).forEach(g => ok(vals.filter(v => g.includes(v)).length <= 1, `letters ${l}: ${g} kept apart`));
  if (d === 'numbers') ok(vals.every(v => v >= 0 && v <= 10), 'numbers 0 to 10');
}
{ const seen = new Set(); for (let i = 0; i < 300; i++) M.board('numbers', 5).cards.forEach(c => seen.add(c.v)); ok(seen.size === 11, 'every number from 0 to 10 turns up'); }
Object.keys(M.ANIMALS).forEach(a => ok(V['an_' + a] && V['w_' + a], 'voices for ' + a));
Object.entries(M.KEY).forEach(([l, w]) => ok(V['w_' + w] && (l === 'x' ? w.endsWith('x') : w[0] === l), 'key word for ' + l));
for (let i = 0; i <= 10; i++) ok(V['n_' + i], 'voice for number ' + i);
[6, 8, 12, 16].forEach(n => [true, false].forEach(w => ok(n % M.columns(n, w) === 0, 'cards fill the grid')));

// ── Music It ──
const U = G('music');
ok(U.PADS.length === 8 && U.PADS.every((p, i) => !i || p.f > U.PADS[i - 1].f), 'pads go from low to high');
U.TUNES.forEach(t => ok(t.notes.length > 10 && t.notes.every(n => n >= 0 && n < 8), 'tune ' + t.id));
for (let i = 0; i < N; i++) { const e = U.echo(5); ok(e.length === 5 && e.every(n => U.ECHO_PADS.includes(n)), 'copy-me notes'); }
ok([0, 1, 2, 3, 4].map(i => U.echoLen(1, i)).join() === '2,2,3,3,4', 'copy-me grows slowly');

// ── voices ──
['p_first', 'p_build', 'p_next', 'p_gap', 'p_sort', 'p_odd', 'p_match', 'p_listen', 'p_turn', 'p_follow', 'yes', 'done'].forEach(k => ok(V[k], 'prompt ' + k));
const animals = [...fs.readFileSync(path.join(root, 'games/zoo/app.js'), 'utf8').match(/const ZOO = \{([\s\S]*?)\}/)[1].matchAll(/(\w+):'/g)].map(m => m[1]);
ok(animals.length === 14, 'zoo animals');
animals.forEach(a => ['got_', 'let_', 'yeslet_'].forEach(k => ok(ZV[k + a], 'zoo voice ' + k + a)));
for (let a = 1; a < 10; a++) for (let b = 1; a + b <= 10; b++) ok(ZV[`add_${a}_${b}`] && ZV[`yesadd_${a}_${b}`], `zoo voice ${a}+${b}`);
['start', 'pick', 'go', 'goto', 'try', 'win'].forEach(k => ok(ZV[k], 'zoo voice ' + k));

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
