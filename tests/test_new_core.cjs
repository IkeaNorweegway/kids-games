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
const BITS = [Z.N, Z.E, Z.S, Z.W];
const rects = H.MAZES.filter(m => m.shape === 'rect'), shaped = H.MAZES.filter(m => m.shape !== 'rect');
ok(H.MAZES.length === 16 && uniq(H.MAZES.map(m => m.id)) && uniq(H.MAZES.map(m => m.line)), 'mazes: sixteen');
ok(rects.map(m => m.id).join() === 'h1,h2,h3,h4,h5,h6,h7,h8' && shaped.length === 8 && uniq(shaped.map(m => m.shape)), 'eight rectangles keep their ids, so saved stars carry over; eight different shapes');
ok(H.MAZES.every((m, i) => (m.shape === 'rect') === (i % 2 === 1)), 'shapes and rectangles take turns');
ok(rects.every((m, i) => !i || m.cols * m.rows > rects[i - 1].cols * rects[i - 1].rows), 'rectangles: each bigger than the one before');
ok(Z.MAZES.length === 12, 'Write It keeps its twelve mazes');
const deep = [];
H.MAZES.forEach((it, i) => {
  ok(V[it.line], 'voice ' + it.line);
  const prev = H.MAZES[i - 1];
  ok(!i || (it.loot.count >= prev.loot.count && it.loot.far >= prev.loot.far), it.id + ': never fewer things or nearer than the one before');
  ok(it.loot.kinds.length >= 3 && uniq(it.loot.kinds) && !it.loot.kinds.includes(it.goal) && !it.loot.kinds.includes(it.who), it.id + ': several kinds, none of them looks like the goal');
  let sum = 0, n = 0;
  for (let s = 1; s <= 12; s++) for (const tall of [false, true]) {
    const m = H.mazeFor(it, s * 55, tall), inside = m.inside.filter(Boolean).length, d = H.depths(m);
    let e = 0, leaks = 0;
    m.open.forEach((o, c) => [[Z.N, -m.cols], [Z.E, 1], [Z.S, m.cols], [Z.W, -1]].forEach(([b, by]) => { if (o & b) { e++; if (!m.inside[c] || !m.inside[c + by]) leaks++; } }));
    ok(e / 2 === inside - 1 && !leaks && m.cols === (tall ? it.rows : it.cols), `${it.id}: one way through, inside the shape, turned with the screen`);
    ok(m.inside.every((yes, c) => !yes || d[c] >= 0) && BITS.filter(b => m.open[m.end] & b).length === 1, `${it.id}: the finish is a dead end, so nothing hides behind it`);
    ok(m.items.length === it.loot.count && uniq(m.items.map(x => x.cell)) && m.items.every(x => m.inside[x.cell] && x.cell !== m.start && x.cell !== m.end && m.itemAt[x.cell] >= 0 && x.depth === d[x.cell]), it.id + ': all its things, each in its own cell');
    ok(m.items.filter(x => x.depth === 0).length === it.loot.onWay && new Set(m.items.map(x => x.ch)).size === Math.min(it.loot.count, it.loot.kinds.length), it.id + ': some on the way, the rest off it, mixed kinds');
    m.items.forEach(x => { sum += x.depth; n++; });
  }
  deep.push(sum / n);
  ok(JSON.stringify(H.mazeFor(it, 55)) === JSON.stringify(H.mazeFor(it, 55)), it.id + ': same seed, same maze');
  let plain = 0, hard = 0; for (let s = 0; s < 40; s++) { plain += H.hardness(Z.makeMaze(it.cols, it.rows, s * 31 + 1, H.layout(it.shape, it.cols, it.rows))); hard += H.hardness(H.mazeFor(it, s * 31 + 1)); }
  ok(hard > plain * 1.12, `${it.id}: clearly harder than plain mazes this size (${(hard / plain).toFixed(2)} times)`);
});
ok(deep.every((v, i) => !i || v > deep[i - 1] - 0.15) && deep[0] < 0.5 && deep[15] > 5, 'things lie farther off the way as the mazes get harder: ' + deep.map(v => v.toFixed(1)));
ok(H.MAZES[0].loot.count === 3 && H.MAZES[15].loot.count === 12, 'from 3 things to 12');
{ // picking things up
  const m = H.mazeFor(H.MAZES[15], 9), T = Z.mazeTracker(m), far = m.items.reduce((a, b) => (b.depth > a.depth ? b : a)), k = m.items.indexOf(far);
  const go = cells => cells.forEach(c => T.step(Z.centre(m, c)));
  const there = Z.solveFrom(m, 0, far.cell);
  T.begin(Z.centre(m, m.start)); go(there);
  ok(T.head() === far.cell && T.got.has(k) && !T.bumps, 'walking there picks it up');
  go(there.slice().reverse()); ok(T.head() === m.start && T.path.length === 1 && T.got.has(k), 'it stays picked up when the line is rubbed out');
  go(Z.solveFrom(m, m.start)); ok(T.done, 'and the finish is still reachable');
}
ok(Z.mazeStars(0, false, 2, 1) === 2 && Z.mazeStars(0, false, 2, 0) === 3 && Z.mazeStars(9, false, 2, 3) === 1, 'the third star needs everything');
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
  ok(n.gaps.length === 1 && n.gaps[0] >= n.unit.length && n.gaps[0] < n.seq.length && n.choices.filter(c => P.same(c, n.seq[n.gaps[0]])).length === 1, 'next: one right answer');
  ok(n.seq.length <= 11 && n.choices.length === 3, 'next: fits');
  ok(uniq(s.bins) && s.items.length === 6 && s.items.every(it => s.bins.includes(it[s.by])) && s.bins.every(b => s.items.some(it => it[s.by] === b)), 'sort: every thing has one basket');
  // the odd one is odd, and nothing else is the only one of its kind
  const lone = ['s', 'c', 'z'].flatMap(k => o.items.map((it, j) => (o.items.filter(x => x[k] === it[k]).length === 1 ? j : -1))).filter(j => j >= 0);
  ok(lone.length && lone.every(j => j === o.at), 'odd: exactly one is different, level ' + l);
}

// level 4: growing towers and two gaps, taking turns
ok(P.MAX.next === 4 && P.MAX.sort === 3 && P.MAX.odd === 3, 'levels per game');
ok(P.round(['next'], () => 4, 5).map(x => x.how).join() === 'grow,two,grow,two,grow', 'level 4 takes turns'); ok(new Set(P.round(P.KINDS, () => 3, 6).map(x => x.how)).has('one'), 'level 3 is as before');
{ const steps = new Set(), spots = new Set();
  for (let i = 0; i < 4000; i++) {
    const g = P.MAKE.next(4, Math.random, 0), t = P.MAKE.next(4, Math.random, 1), n = g.seq.map(x => x.n), a = n[g.gaps[0]], c = g.choices.map(x => x.n);
    steps.add(g.by); spots.add([...c].sort((x, y) => x - y).indexOf(a));
    ok(n.every((v, k) => !k || v - n[k - 1] === g.by) && n[0] >= 1 && g.gaps.length === 1 && g.gaps[0] >= 1, 'grow: even steps, the first tower shows');
    ok(c.length === 3 && uniq(c) && c.includes(a) && [...c, ...n].every(v => v >= 1 && v <= P.TOP), `grow: one right answer: ${n} / ${c}`);
    ok(t.gaps.length === 2 && t.gaps[0] >= t.unit.length && t.gaps[1] > t.gaps[0] && t.gaps[1] < t.seq.length && t.seq.length <= 11, 'two gaps after the first repeat');
    ok(t.choices.length === 3 && t.gaps.every(k => t.choices.filter(x => P.same(x, t.seq[k])).length === 1) && t.seq.every((it, k) => k < t.unit.length || P.same(it, t.seq[k - t.unit.length])), 'two gaps: each has one right bead');
    // by trying all nine fillings: no other one also repeats
    const reps = s => { for (let p = 1; p <= s.length / 2; p++) if (s.every((it, k) => k < p || P.same(it, s[k - p]))) return true; return false; };
    let ways = 0; for (const x of t.choices) for (const y of t.choices) { const s = t.seq.slice(); s[t.gaps[0]] = x; s[t.gaps[1]] = y; if (reps(s)) ways++; }
    ok(ways === 1, 'two gaps: only one way to fill them, found ' + ways);
  }
  ok(steps.size === 2 && spots.size === 3, 'grows by one and by two; the answer can be the smallest, middle or biggest'); }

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
{ const cr = fs.readFileSync(path.join(root, 'games/match/credits.html'), 'utf8'); Object.keys(M.ANIMALS).forEach(a => ok(cr.toLowerCase().includes(`<b>${a}</b>: `), 'credit for the sound of ' + a)); }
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
['p_first', 'p_build', 'p_next', 'p_gap', 'p_gap2', 'p_grow', 'p_sort', 'p_odd', 'p_match', 'p_listen', 'p_turn', 'p_follow', 'yes', 'done'].forEach(k => ok(V[k], 'prompt ' + k));
const animals = [...fs.readFileSync(path.join(root, 'games/zoo/app.js'), 'utf8').match(/const ZOO = \{([\s\S]*?)\}/)[1].matchAll(/(\w+):'/g)].map(m => m[1]);
ok(animals.length === 14, 'zoo animals');
animals.forEach(a => ['got_', 'let_', 'yeslet_'].forEach(k => ok(ZV[k + a], 'zoo voice ' + k + a)));
for (let a = 1; a < 10; a++) for (let b = 1; a + b <= 10; b++) ok(ZV[`add_${a}_${b}`] && ZV[`yesadd_${a}_${b}`], `zoo voice ${a}+${b}`);
['start', 'pick', 'go', 'goto', 'try', 'win'].forEach(k => ok(ZV[k], 'zoo voice ' + k));

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
