// Mazes and connect-the-dots logic, no browser: node tests/test_puzzles_core.cjs
const Z = require('../games/handwriting/puzzles.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL ' + m); } };

// every maze is perfect: all cells joined, exactly cells-1 openings, the same seed gives the same maze
Z.MAZES.forEach(it => {
  for (const seed of [it.seed, 7, 12345]) {
    const m = Z.makeMaze(it.cols, it.rows, seed);
    let edges = 0; m.open.forEach(o => { edges += [Z.N, Z.E, Z.S, Z.W].filter(b => o & b).length; });
    ok(edges / 2 === it.cols * it.rows - 1, `${it.id} seed ${seed}: a perfect maze has cells-1 openings`);
    const seen = new Set([0]), q = [0];
    while (q.length) { const c = q.shift(); for (let n = 0; n < m.open.length; n++) if (!seen.has(n) && Z.passable(m, c, n)) { seen.add(n); q.push(n); } }
    ok(seen.size === m.open.length, `${it.id} seed ${seed}: every cell can be reached`);
  }
  ok(JSON.stringify(Z.makeMaze(it.cols, it.rows, it.seed).open) === JSON.stringify(Z.makeMaze(it.cols, it.rows, it.seed).open), it.id + ': same seed, same maze');
});
ok(Z.MAZES.every((m, i) => i === 0 || m.cols * m.rows >= Z.MAZES[i - 1].cols * Z.MAZES[i - 1].rows), 'mazes get bigger along the path');

// walking the solution through cell centres finishes with no bumps
function walk(T, pts) { T.begin(pts[0]); let r; for (const p of pts.slice(1)) { r = T.step(p); if (r === 'done') break; } T.end(); return r; }
const m = Z.makeMaze(6, 4, 99), sol = Z.solveFrom(m, m.start);
let T = Z.mazeTracker(m);
ok(walk(T, sol.map(c => Z.centre(m, c))) === 'done' && T.done && T.bumps === 0, 'tracing the way through finishes the maze with no bumps');
ok(Z.mazeStars(T.bumps, false) === 3 && Z.mazeStars(0, true) === 2 && Z.mazeStars(9, false) === 1, 'maze stars: clean 3, after a hint at most 2, lots of bumps 1');

// straight through a wall: one bump, the path does not move past it
T = Z.mazeTracker(m);
const s0 = Z.centre(m, 0);
const blockedDir = [[1, 0], [0, 1]].find(([dx, dy]) => !Z.passable(m, 0, dy * m.cols + dx));
if (blockedDir) {
  T.begin(s0); T.step({ x: s0.x + blockedDir[0], y: s0.y + blockedDir[1] });
  ok(T.bumps === 1 && T.path.length === 1 && T.blocked, 'a wall stops the line and counts one bump');
  T.step({ x: s0.x + blockedDir[0] * 1.2, y: s0.y + blockedDir[1] * 1.2 });
  ok(T.bumps === 1, 'staying past the wall is still one bump');
  T.step(s0);
  ok(!T.blocked, 'coming back to the line carries on');
} else ok(false, 'test maze should have a wall next to the start');

// going back along the path rubs it out
T = Z.mazeTracker(m);
const half = sol.slice(0, 4).map(c => Z.centre(m, c));
T.begin(half[0]); half.slice(1).forEach(p => T.step(p));
ok(T.path.length === 4, 'four cells walked');
T.step(half[1]);
ok(T.path.length === 2 && T.ink.every(q => q.k < 2), 'walking back rubs the path out to there');
T.end();
ok(!T.begin({ x: m.cols - 0.5, y: m.rows - 0.5 }), 'pencil down away from her line does nothing');
ok(T.begin(half[0]) && T.path.length === 1, 'pencil down on an earlier part of her line starts again from there');

// a corner cut close to the turn is not a bump
const turnAt = sol.findIndex((c, i) => i > 0 && i < sol.length - 1 && (sol[i - 1] % m.cols === c % m.cols) !== (c % m.cols === sol[i + 1] % m.cols));
if (turnAt > 0) {
  T = Z.mazeTracker(m);
  const pts = sol.slice(0, turnAt + 2).map(c => Z.centre(m, c));
  const a = pts[turnAt - 1], b = pts[turnAt], c = pts[turnAt + 1];
  const cut = { x: b.x + (a.x - b.x) * 0.2 + (c.x - b.x) * 0.2, y: b.y + (a.y - b.y) * 0.2 + (c.y - b.y) * 0.2 };
  walk(T, pts.slice(0, turnAt).concat([cut, c]));
  ok(T.bumps === 0, 'rounding a corner a little does not count as a bump');
}

// pictures: in dot-count order, consecutive dots far enough apart to tell apart, names and colours set
ok(Z.PICTURES.every((p, i) => i === 0 || p.pts.length >= Z.PICTURES[i - 1].pts.length), 'pictures get more dots along the path');
ok(Z.PICTURES[Z.PICTURES.length - 1].pts.length === 20, 'the last picture goes to 20');
Z.PICTURES.forEach(p => {
  const P = p.pts.map(([x, y]) => ({ x, y }));
  let minGap = Infinity; for (let k = 0; k < P.length - (p.closed ? 0 : 1); k++) minGap = Math.min(minGap, Z.dist(P[k], P[(k + 1) % P.length]));
  ok(minGap >= 13, `${p.id}: next dots at least 13 apart (${minGap.toFixed(1)})`);
  let close = Infinity; for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) close = Math.min(close, Z.dist(P[a], P[b]));
  ok(close >= 12, `${p.id}: no two dots crowd each other (${close.toFixed(1)})`);
  ok(P.every(q => q.x >= 0 && q.x <= 100 && q.y >= 0 && q.y <= 100), p.id + ': inside the box');
  ok(p.name && p.color, p.id + ': has a name and colour');
  // drawing straight from dot to dot finishes it, no strays
  const D = Z.dotsTracker(p, 7, 11);
  ok(D.begin(P[0]) === 'start', p.id + ': starting on dot 1');
  let r;
  for (let k = 0; k < D.segs; k++) { const a = P[k], b = P[(k + 1) % P.length]; for (let t = 0.1; t <= 1.001; t += 0.1) { const q = D.step({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }); if (q) r = q; } }
  ok(r === 'done' && D.done && D.strays === 0, p.id + ': dot to dot finishes with no strays');
});

// connect the dots: wrong start, wandering, skipping
const pic = Z.PICTURES[2], P = pic.pts.map(([x, y]) => ({ x, y }));
let D = Z.dotsTracker(pic, 7, 11);
ok(!D.begin(P[1]), 'starting on dot 2 does nothing');
D.begin(P[0]);
ok(D.step({ x: 90, y: 95 }) === 'stray' && D.strays === 1 && D.fails[0] === 1 && !D.down, 'wandering far off the line fades it and counts once');
ok(D.cur === 0 && !D.begin(P[2]) && D.begin(P[0]), 'carry on from the last dot reached, not from another');
D.step(P[1]);
ok(D.cur === 1 && D.seg === 1, 'reaching dot 2 joins 1 to 2');
ok(Z.dotsStars(0, false) === 3 && Z.dotsStars(3, false) === 2 && Z.dotsStars(0, true) === 2 && Z.dotsStars(8, false) === 1, 'dot stars');

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
