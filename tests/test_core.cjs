// Handwriting grading and layout, no DOM: node tests/test_core.cjs
const { GLYPHS, RIGHT, LEFT, setHand, getHand, GROUPS, LEVELS, lessons } = require('../games/handwriting/glyphs.js');
const C = require('../games/handwriting/core.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL ' + m); } };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const px = (strokes, H) => strokes.map(s => s.map(p => ({ x: 50 + p[0] * H, y: 50 + p[1] * H })));
const jitter = (poly, amp) => poly.map(p => ({ x: p.x + (rnd() - 0.5) * 2 * amp, y: p.y + (rnd() - 0.5) * 2 * amp }));
const dense = poly => C.resample(poly, 3);

// ── data ──
const keys = Object.keys(GLYPHS);
ok(keys.length >= 26 + 26 + 10 + 8, 'all letters, numbers and shapes exist: ' + keys.length);
for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789') ok(GLYPHS[c], 'glyph ' + c);
ok(GROUPS.every(g => g.keys.every(k => GLYPHS[k])), 'every lesson key has a glyph');
const allLetters = new Set(GROUPS.flatMap(g => g.keys));
for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789') ok(allLetters.has(c), c + ' is taught in a lesson');
ok(lessons.length === 5 * 12 + 1, 'lesson count ' + lessons.length);
ok(LEVELS.every((l, i) => i === 0 || l.H < LEVELS[i - 1].H), 'levels get smaller');
ok(lessons.every(l => l.keys.length >= 3), 'each lesson has at least 3 glyphs');
for (const k of keys) {
  const g = GLYPHS[k];
  ok(g.strokes.every(s => s.length >= 2), k + ' strokes have 2+ points');
  ok(g.strokes.flat().every(p => p[0] >= 0 && p[0] <= 1.1 && p[1] >= -0.05 && p[1] <= 1.6), k + ' stays inside the box');
}

// ── grading: tracing every glyph at every size ──
for (const L of LEVELS) {
  for (const k of keys) {
    const g = GLYPHS[k];
    const guide = px(g.strokes, L.H);
    const tol = C.tolerance(L.H, 'normal', 'pen');
    guide.forEach((gs, i) => {
      const perfect = dense(gs);
      const r = C.gradeStroke(perfect, gs, tol);
      ok(r.accepted && r.score >= 0.9, `perfect trace ${k}#${i} L${L.n}: ${JSON.stringify(r)}`);
      const wob = C.gradeStroke(dense(jitter(gs, tol * 0.35)), gs, tol);
      ok(wob.accepted, `slightly wobbly trace accepted ${k}#${i} L${L.n}: ${JSON.stringify(wob)}`);
      // far off to the side
      const off = C.gradeStroke(dense(gs.map(p => ({ x: p.x + tol * 4, y: p.y + tol * 3 }))), gs, tol);
      ok(!off.accepted, `far-off trace rejected ${k}#${i} L${L.n}`);
      // wrong direction (skip dots and closed loops that look the same either way... loops are caught by heading)
      const len = C.polyLen(gs);
      if (len > tol * 3) {
        const rev = C.gradeStroke(dense(gs.slice().reverse()), gs, tol);
        const closed = C.dist(gs[0], gs[gs.length - 1]) < tol * 2;
        ok(!rev.accepted, `reversed trace rejected ${k}#${i} L${L.n} (closed=${closed}) ${JSON.stringify(rev)}`);
      }
      // half only
      if (len > tol * 6) {
        const half = C.gradeStroke(dense(C.resample(gs, 3).slice(0, Math.floor(C.resample(gs, 3).length * 0.4))), gs, tol);
        ok(!half.accepted, `partial trace rejected ${k}#${i} L${L.n}`);
      }
    });
  }
}
// scribble in the box should not be accepted
{
  const H = 150, g = px(GLYPHS.L.strokes, H)[0], tol = C.tolerance(H, 'normal', 'pen');
  const scribble = []; for (let i = 0; i < 80; i++) scribble.push({ x: 50 + rnd() * 120, y: 50 + rnd() * 150 });
  ok(!C.gradeStroke(scribble, g, tol).accepted, 'random scribble rejected');
  ok(!C.gradeStroke([{ x: 60, y: 60 }, { x: 61, y: 60 }], g, tol).accepted, 'a tiny tap is not a stroke');
}
// a tap on a dot
{
  const H = 100, tol = C.tolerance(H, 'normal', 'pen'), dotG = px(GLYPHS.i.strokes, H)[1];
  const c = { x: (dotG[0].x + dotG[1].x) / 2, y: (dotG[0].y + dotG[1].y) / 2 };
  ok(C.gradeStroke([c], dotG, tol).accepted, 'tapping on the dot is accepted');
  ok(!C.gradeStroke([{ x: c.x + tol * 6, y: c.y }], dotG, tol).accepted, 'tapping far from the dot is not');
}
// stars
ok(C.starsFor(0.95) === 3 && C.starsFor(0.75) === 2 && C.starsFor(0.4) === 1, 'stars');
ok(C.glyphScore([0.9, 0.9], 0) > C.glyphScore([0.9, 0.9], 3), 'retries cost a little');
// finger gets a wider band than the pencil
ok(C.tolerance(48, 'normal', 'touch') > C.tolerance(48, 'normal', 'pen'), 'finger band wider');
ok(C.tolerance(220, 'easy') > C.tolerance(220, 'strict'), 'easy band wider than strict');

// ── layout ──
{
  const { items, skipped } = C.textItems('The cat sat. Is it big? Yes! ☺', GLYPHS, 2);
  ok(skipped.length === 1 && skipped[0] === '☺', 'unknown characters are skipped and reported');
  const lay = C.layout(items, GLYPHS, 60, 600);
  ok(lay.lines.length >= 2, 'long sentence wraps');
  ok(lay.lines.every(l => l.items.every(it => it.x + it.w <= 600)), 'nothing runs off the page');
  ok(lay.lines.every((l, i) => i === 0 || l.y > lay.lines[i - 1].y), 'lines go down the page');
  const lines = lay.lines.map(l => l.items.map(i => i.key).join(''));
  ok(lines.join('') === 'Thecatsat.Isitbig?Yes!', 'all characters are laid out in order: ' + lines.join('|'));
  const lw = C.layout(C.lessonItems(['L', 'I'], [2, 1, 0]).slice(), GLYPHS, 150, 1000);
  ok(lw.lines.length === 2 && lw.lines.every(l => l.items.length === 3), 'lesson rows are one line per glyph');
  const huge = C.layout(C.textItems('Supercalifragilisticexpialidocious', GLYPHS, 2).items, GLYPHS, 100, 400);
  ok(huge.lines.length >= 2 && huge.lines.every(l => l.items.every(it => it.x + it.w <= 400)), 'a very long word still breaks to fit');
}

// ── left hand: same shapes, across lines right to left, circles clockwise ──
{
  ok(getHand() === 'right' && GLYPHS.T.strokes[1][0][0] < GLYPHS.T.strokes[1][1][0], 'right hand by default');
  const H = 150, tol = C.tolerance(H, 'normal', 'pen');
  const g1 = (set, k, i) => px(set[k].strokes, H)[i];
  const inkOf = poly => dense(poly);
  const revInk = poly => dense(poly.slice().reverse());
  // every glyph traces perfectly in the left set too, and covers the same picture
  for (const k of Object.keys(LEFT)) {
    px(LEFT[k].strokes, H).forEach((gs, i) => { const r = C.gradeStroke(dense(gs), gs, tol); ok(r.accepted, `left perfect trace ${k}#${i}`); });
    ok(Math.abs(LEFT[k].w - RIGHT[k].w) < 1e-9, k + ' left glyph is the same width');
    const pts = s => s.strokes.flat();
    const far = pts(LEFT[k]).every(p => pts(RIGHT[k]).some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.05 + 0.04));
    ok(far, k + ' left glyph draws the same shape');
  }
  // no left stroke runs straight across left to right
  for (const k of Object.keys(LEFT)) LEFT[k].strokes.forEach((s, i) => {
    const flat = s.every(p => Math.abs(p[1] - s[0][1]) < 1e-9);
    ok(!flat || s[s.length - 1][0] < s[0][0], `left ${k}#${i} across line goes right to left`);
  });
  // a right-to-left crossbar: passes in the left set, is a direction miss in the right set
  for (const [k, i] of [['T', 1], ['t', 1], ['f', 1], ['A', 2], ['H', 2], ['E', 1], ['shape:cross', 1], ['5', 1]]) {
    const rtl = revInk(g1(RIGHT, k, i));
    ok(C.gradeStroke(rtl, g1(LEFT, k, i), tol).accepted, `left: ${k} bar right to left accepted`);
    ok(!C.gradeStroke(rtl, g1(RIGHT, k, i), tol).accepted, `right: ${k} bar right to left still caught`);
  }
  // a clockwise circle: passes in the left set, caught in the right set
  for (const k of ['o', 'O', '0', 'shape:circle']) {
    const ccw = g1(RIGHT, k, 0), cwInk = inkOf(g1(LEFT, k, 0));
    ok(C.gradeStroke(cwInk, g1(LEFT, k, 0), tol).accepted, `left: ${k} clockwise accepted`);
    ok(!C.gradeStroke(cwInk, ccw, tol).accepted, `right: ${k} clockwise still caught`);
    ok(!C.gradeStroke(inkOf(ccw), g1(LEFT, k, 0), tol).accepted, `left: ${k} anticlockwise caught`);
  }
  // setHand swaps the shared table in place
  setHand('left'); ok(getHand() === 'left' && GLYPHS.T === LEFT.T && GLYPHS.o === LEFT.o, 'setHand left swaps GLYPHS');
  setHand('right'); ok(GLYPHS.T === RIGHT.T, 'setHand right swaps back');
}
console.log(`pass ${pass}  fail ${fail}`);
process.exit(fail ? 1 : 0);
