/* Copied from games/handwriting/glyphs.js (Write It) so this game stays self-contained. Only the digits are used here. */
/* Stroke data for every glyph. Works in the browser (window.HW.glyphs) and in node (module.exports).
 *
 * Coordinates are in units of the capital height H.  x runs left to right from 0.
 * y: 0 = top line, 0.5 = middle line, 1 = baseline, 1.5 = bottom of descenders.
 * Every glyph is a list of strokes, drawn in order, and each stroke is a list of [x, y] points.
 * Every stroke is drawn top-to-bottom or left-to-right (circles start at the top and go anticlockwise),
 * one consistent order across the whole set.  The left-hand set (LEFT, chosen in the grown-up panel) pulls every
 * across line right to left and draws circles and bowls clockwise.  A "dot" stroke is a very short line (i, j, ., !, ?).
 */
(function (root) {
  'use strict';

  // arc(cx, cy, rx, ry, a0, a1): points along an ellipse. Angles in degrees, 0 = right, 90 = down (screen).
  function arc(cx, cy, rx, ry, a0, a1) {
    const n = Math.max(8, Math.ceil(Math.abs(a1 - a0) / 12));
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180;
      pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
    }
    return pts;
  }
  const join = (...parts) => [].concat(...parts);
  const dot = (x, y) => [[x, y - 0.012], [x, y + 0.012]];

  const G = {};

  // ---------- warm-up shapes (the pre-writing order) ----------
  const SHAPES = {
    line: [[[0.2, 0], [0.2, 1]]],
    sleep: [[[0, 0.5], [0.8, 0.5]]],
    circle: [arc(0.4, 0.5, 0.4, 0.5, -90, -450)],
    cross: [[[0.4, 0], [0.4, 1]], [[0, 0.5], [0.8, 0.5]]],
    square: [[[0, 0], [0.8, 0], [0.8, 1], [0, 1], [0, 0]]],
    slant: [[[0.8, 0], [0, 1]]],
    xshape: [[[0, 0], [0.8, 1]], [[0.8, 0], [0, 1]]],
    triangle: [[[0.4, 0], [0, 1], [0.8, 1], [0.4, 0]]]
  };

  // ---------- capitals ----------
  G.A = [[[0.35, 0], [0, 1]], [[0.35, 0], [0.7, 1]], [[0.12, 0.65], [0.58, 0.65]]];
  G.B = [[[0, 0], [0, 1]],
    join([[0, 0], [0.3, 0]], arc(0.3, 0.25, 0.25, 0.25, -90, 90), [[0, 0.5]]),
    join([[0, 0.5], [0.35, 0.5]], arc(0.35, 0.75, 0.27, 0.25, -90, 90), [[0, 1]])];
  G.C = [arc(0.38, 0.5, 0.38, 0.5, -40, -320)];
  G.D = [[[0, 0], [0, 1]], join([[0, 0], [0.2, 0]], arc(0.2, 0.5, 0.45, 0.5, -90, 90), [[0, 1]])];
  G.E = [[[0, 0], [0, 1]], [[0, 0], [0.6, 0]], [[0, 0.5], [0.5, 0.5]], [[0, 1], [0.6, 1]]];
  G.F = [[[0, 0], [0, 1]], [[0, 0], [0.6, 0]], [[0, 0.5], [0.5, 0.5]]];
  G.G = [arc(0.38, 0.5, 0.38, 0.5, -40, -360), [[0.76, 0.5], [0.42, 0.5]]];
  G.H = [[[0, 0], [0, 1]], [[0.65, 0], [0.65, 1]], [[0, 0.5], [0.65, 0.5]]];
  G.I = [[[0.2, 0], [0.2, 1]], [[0, 0], [0.4, 0]], [[0, 1], [0.4, 1]]];
  G.J = [join([[0.4, 0], [0.4, 0.75]], arc(0.2, 0.75, 0.2, 0.25, 0, 150))];
  G.K = [[[0, 0], [0, 1]], [[0.6, 0], [0, 0.6]], [[0.2, 0.4], [0.65, 1]]];
  G.L = [[[0, 0], [0, 1]], [[0, 1], [0.55, 1]]];
  G.M = [[[0, 0], [0, 1]], [[0, 0], [0.4, 0.7], [0.8, 0]], [[0.8, 0], [0.8, 1]]];
  G.N = [[[0, 0], [0, 1]], [[0, 0], [0.65, 1]], [[0.65, 1], [0.65, 0]]];
  G.O = [arc(0.4, 0.5, 0.4, 0.5, -90, -450)];
  G.P = [[[0, 0], [0, 1]], join([[0, 0], [0.3, 0]], arc(0.3, 0.27, 0.28, 0.27, -90, 90), [[0, 0.54]])];
  G.Q = [arc(0.4, 0.5, 0.4, 0.5, -90, -450), [[0.5, 0.75], [0.8, 1.08]]];
  G.R = [[[0, 0], [0, 1]], join([[0, 0], [0.3, 0]], arc(0.3, 0.27, 0.28, 0.27, -90, 90), [[0, 0.54]]), [[0.25, 0.54], [0.62, 1]]];
  G.S = [join(arc(0.33, 0.25, 0.3, 0.25, -30, -270), arc(0.33, 0.75, 0.33, 0.25, -90, 150))];
  G.T = [[[0.35, 0], [0.35, 1]], [[0, 0], [0.7, 0]]];
  G.U = [join([[0, 0], [0, 0.7]], arc(0.32, 0.7, 0.32, 0.3, 180, 0), [[0.64, 0]])];
  G.V = [[[0, 0], [0.4, 1], [0.8, 0]]];
  G.W = [[[0, 0], [0.2, 1], [0.4, 0.4], [0.6, 1], [0.8, 0]]];
  G.X = [[[0, 0], [0.7, 1]], [[0.7, 0], [0, 1]]];
  G.Y = [[[0, 0], [0.35, 0.5]], [[0.7, 0], [0.35, 0.5], [0.35, 1]]];
  G.Z = [[[0, 0], [0.65, 0], [0, 1], [0.65, 1]]];

  // ---------- lowercase (x-height from 0.5 to 1) ----------
  const bowl = () => arc(0.3, 0.75, 0.3, 0.25, -90, -450);            // anticlockwise from the top (o)
  const abowl = () => arc(0.3, 0.75, 0.3, 0.25, -30, -390);           // anticlockwise from 1 o'clock (a, d, g, q)
  G.a = [abowl(), [[0.6, 0.5], [0.6, 1]]];
  G.b = [[[0, 0], [0, 1]], arc(0.3, 0.75, 0.3, 0.25, 180, 540)];
  G.c = [arc(0.3, 0.75, 0.3, 0.25, -40, -320)];
  G.d = [abowl(), [[0.6, 0], [0.6, 1]]];
  G.e = [join([[0, 0.75], [0.6, 0.75]], arc(0.3, 0.75, 0.3, 0.25, 0, -320))];
  G.f = [join(arc(0.45, 0.2, 0.25, 0.2, -30, -180), [[0.2, 1]]), [[0, 0.5], [0.45, 0.5]]];
  G.g = [abowl(), join([[0.6, 0.5], [0.6, 1.25]], arc(0.3, 1.25, 0.3, 0.2, 0, 160))];
  G.h = [[[0, 0], [0, 1]], join(arc(0.3, 0.75, 0.3, 0.25, 180, 360), [[0.6, 1]])];
  G.i = [[[0.1, 0.5], [0.1, 1]], dot(0.1, 0.28)];
  G.j = [join([[0.1, 0.5], [0.1, 1.25]], arc(-0.1, 1.25, 0.2, 0.2, 0, 120)), dot(0.1, 0.28)];
  G.k = [[[0, 0], [0, 1]], [[0.5, 0.5], [0, 0.8]], [[0.15, 0.72], [0.55, 1]]];
  G.l = [[[0.1, 0], [0.1, 1]]];
  G.m = [[[0, 0.5], [0, 1]], join(arc(0.2, 0.7, 0.2, 0.2, 180, 360), [[0.4, 1]]), join(arc(0.6, 0.7, 0.2, 0.2, 180, 360), [[0.8, 1]])];
  G.n = [[[0, 0.5], [0, 1]], join(arc(0.28, 0.75, 0.28, 0.25, 180, 360), [[0.56, 1]])];
  G.o = [bowl()];
  G.p = [[[0, 0.5], [0, 1.5]], arc(0.3, 0.75, 0.3, 0.25, 180, 540)];
  G.q = [abowl(), [[0.6, 0.5], [0.6, 1.5]]];
  G.r = [[[0, 0.5], [0, 1]], arc(0.28, 0.75, 0.28, 0.25, 180, 290)];
  G.s = [join(arc(0.25, 0.625, 0.22, 0.125, -30, -270), arc(0.25, 0.875, 0.25, 0.125, -90, 150))];
  G.t = [join([[0.2, 0.2], [0.2, 0.88]], arc(0.4, 0.88, 0.2, 0.12, 180, 90)), [[0, 0.5], [0.45, 0.5]]];
  G.u = [join([[0, 0.5], [0, 0.8]], arc(0.28, 0.8, 0.28, 0.2, 180, 0), [[0.56, 0.5]]), [[0.56, 0.5], [0.56, 1]]];
  G.v = [[[0, 0.5], [0.3, 1], [0.6, 0.5]]];
  G.w = [[[0, 0.5], [0.17, 1], [0.35, 0.6], [0.53, 1], [0.7, 0.5]]];
  G.x = [[[0, 0.5], [0.55, 1]], [[0.55, 0.5], [0, 1]]];
  G.y = [[[0, 0.5], [0.28, 1]], [[0.56, 0.5], [0.3, 1.05], [0.08, 1.5]]];
  G.z = [[[0, 0.5], [0.5, 0.5], [0, 1], [0.5, 1]]];

  // ---------- numbers ----------
  G['0'] = [arc(0.3, 0.5, 0.3, 0.5, -90, -450)];
  G['1'] = [[[0.05, 0.2], [0.3, 0], [0.3, 1]]];
  G['2'] = [join(arc(0.3, 0.28, 0.3, 0.28, -160, 30), [[0, 1], [0.62, 1]])];
  G['3'] = [join(arc(0.28, 0.25, 0.28, 0.25, -150, 90), arc(0.28, 0.75, 0.32, 0.25, -90, 150))];
  G['4'] = [[[0.45, 0], [0, 0.65], [0.65, 0.65]], [[0.45, 0], [0.45, 1]]];
  G['5'] = [join([[0.02, 0], [0, 0.45]], arc(0.3, 0.72, 0.32, 0.28, -130, 140)), [[0.02, 0], [0.55, 0]]];
  G['6'] = [join([[0.5, 0.02], [0.12, 0.45], [0, 0.7]], arc(0.3, 0.7, 0.3, 0.3, 180, -180))];
  G['7'] = [[[0, 0], [0.6, 0], [0.2, 1]]];
  G['8'] = [join(arc(0.3, 0.25, 0.25, 0.25, -45, -270), arc(0.3, 0.75, 0.3, 0.25, -90, 260))];
  G['9'] = [join(arc(0.3, 0.3, 0.3, 0.3, 0, -360), [[0.6, 0.3], [0.55, 0.7], [0.2, 1]])];

  // ---------- punctuation for sentences ----------
  G['.'] = [dot(0.1, 0.95)];
  G[','] = [[[0.1, 0.9], [0.02, 1.12]]];
  G['!'] = [[[0.1, 0], [0.1, 0.65]], dot(0.1, 0.95)];
  G['?'] = [join(arc(0.3, 0.22, 0.28, 0.22, -170, 60), [[0.3, 0.62]]), dot(0.3, 0.95)];
  G["'"] = [[[0.1, 0], [0.05, 0.25]]];
  G['-'] = [[[0, 0.6], [0.35, 0.6]]];

  // ---------- left-hand version ----------
  // Same letter shapes, but every across line is pulled right to left, and circles and bowls go clockwise.
  // Strokes that run straight across are reversed below; these glyphs need their strokes split or redrawn.
  const cw = (cx, cy, rx, ry) => arc(cx, cy, rx, ry, -90, 270);              // clockwise from the top
  const cwBowl = () => arc(0.3, 0.75, 0.3, 0.25, -150, 210);                 // clockwise from 11 o'clock (a, d, g, q)
  const rev = s => s.slice().reverse();
  const LEFT_OVERRIDES = {
    C: [rev(G.C[0])], c: [rev(G.c[0])],
    O: [cw(0.4, 0.5, 0.4, 0.5)], o: [cw(0.3, 0.75, 0.3, 0.25)], '0': [cw(0.3, 0.5, 0.3, 0.5)],
    Q: [cw(0.4, 0.5, 0.4, 0.5), G.Q[1]],
    a: [cwBowl(), G.a[1]], d: [cwBowl(), G.d[1]], g: [cwBowl(), G.g[1]], q: [cwBowl(), G.q[1]],
    e: [[[0.6, 0.75], [0, 0.75]], arc(0.3, 0.75, 0.3, 0.25, 0, -320)],
    Z: [[[0.65, 0], [0, 0]], [[0.65, 0], [0, 1]], [[0.65, 1], [0, 1]]],
    z: [[[0.5, 0.5], [0, 0.5]], [[0.5, 0.5], [0, 1]], [[0.5, 1], [0, 1]]],
    '7': [[[0.6, 0], [0, 0]], [[0.6, 0], [0.2, 1]]],
    '4': [[[0.45, 0], [0, 0.65]], [[0.65, 0.65], [0, 0.65]], [[0.45, 0], [0.45, 1]]]
  };
  const SHAPE_OVERRIDES = { circle: [cw(0.4, 0.5, 0.4, 0.5)] };
  const flat = s => s.length > 1 && s.every(p => Math.abs(p[1] - s[0][1]) < 1e-9) && s[s.length - 1][0] > s[0][0];
  const leftOf = (table, overrides) => {
    const out = {};
    Object.keys(table).forEach(k => { out[k] = overrides[k] || table[k].map(s => (flat(s) ? rev(s) : s)); });
    return out;
  };
  const G_LEFT = leftOf(G, LEFT_OVERRIDES), SHAPES_LEFT = leftOf(SHAPES, SHAPE_OVERRIDES);

  // Normalise: shift so the glyph starts at x = 0, work out its width.
  let target = {};
  function add(key, strokes) {
    let minX = Infinity, maxX = -Infinity, maxY = -Infinity;
    strokes.forEach(s => s.forEach(p => { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); maxY = Math.max(maxY, p[1]); }));
    const w = Math.max(maxX - minX, 0.2);
    target[key] = {
      key,
      w,
      desc: maxY > 1.05,
      strokes: strokes.map(s => s.map(p => [p[0] - minX, p[1]]))
    };
  }
  function build(glyphs, shapes) {
    target = {};
    Object.keys(glyphs).forEach(k => add(k, glyphs[k]));
    Object.keys(shapes).forEach(k => add('shape:' + k, shapes[k]));
    return target;
  }
  const RIGHT = build(G, SHAPES), LEFT = build(G_LEFT, SHAPES_LEFT);

  // GLYPHS is one shared table that every screen reads; setHand swaps its contents in place.
  // The hand is saved under one key shared by every game on this site, so Write It and Count It agree.
  const HAND_KEY = 'kids-games-hand';
  const GLYPHS = {};
  let hand = 'right';
  function setHand(h) {
    hand = h === 'left' ? 'left' : 'right';
    Object.assign(GLYPHS, hand === 'left' ? LEFT : RIGHT);
    try { if (typeof window !== 'undefined') window.localStorage.setItem(HAND_KEY, hand); } catch (e) { /* no storage (node, private mode): the choice lasts this visit */ }
  }
  let saved = 'right';
  try { if (typeof window !== 'undefined') saved = window.localStorage.getItem(HAND_KEY) || 'right'; } catch (e) { /* no storage */ }
  hand = saved === 'left' ? 'left' : 'right';
  Object.assign(GLYPHS, hand === 'left' ? LEFT : RIGHT);

  // ---------- lessons: what to practise, in teaching order ----------
  const SHAPE_NAMES = { 'shape:line': 'line', 'shape:sleep': 'sleeping line', 'shape:circle': 'circle', 'shape:cross': 'cross', 'shape:square': 'square', 'shape:slant': 'slanted line', 'shape:xshape': 'X', 'shape:triangle': 'triangle' };
  const GROUPS = [
    { id: 'shapes', kind: 'Shapes', name: 'Warm-up shapes', keys: ['shape:line', 'shape:sleep', 'shape:circle', 'shape:cross', 'shape:square', 'shape:slant', 'shape:xshape', 'shape:triangle'], onlyFirstLevel: true },
    { id: 'cap1', kind: 'Capitals', name: 'Straight lines', keys: 'L I T H E F'.split(' ') },
    { id: 'cap2', kind: 'Capitals', name: 'Lines and curves', keys: 'U J D P B R'.split(' ') },
    { id: 'cap3', kind: 'Capitals', name: 'Round letters', keys: 'C O Q G S'.split(' ') },
    { id: 'cap4', kind: 'Capitals', name: 'Slanted lines', keys: 'A V W X Y Z K M N'.split(' ') },
    { id: 'low1', kind: 'Lowercase', name: 'Lines and tails', keys: 'l i t u j y'.split(' ') },
    { id: 'low2', kind: 'Lowercase', name: 'Round letters', keys: 'c o a d g q'.split(' ') },
    { id: 'low3', kind: 'Lowercase', name: 'Curvy letters', keys: 'e s f'.split(' ') },
    { id: 'low4', kind: 'Lowercase', name: 'Humps and bumps', keys: 'h n m r b p k'.split(' ') },
    { id: 'low5', kind: 'Lowercase', name: 'Slanted lines', keys: 'v w x z'.split(' ') },
    { id: 'num1', kind: 'Numbers', name: 'Lines', keys: '1 4 7'.split(' ') },
    { id: 'num2', kind: 'Numbers', name: 'Circles', keys: '0 6 9'.split(' ') },
    { id: 'num3', kind: 'Numbers', name: 'Curves', keys: '2 3 5 8'.split(' ') }
  ];

  // Size levels: capital height in CSS pixels, and how the row of copies fades (2 full dots, 1 faint dots, 0 from memory).
  const LEVELS = [
    { n: 1, name: 'Giant', H: 220, fade: [2, 1, 0] },
    { n: 2, name: 'Big', H: 150, fade: [2, 2, 1, 0] },
    { n: 3, name: 'Medium', H: 100, fade: [2, 2, 1, 1, 0] },
    { n: 4, name: 'Small', H: 68, fade: [2, 2, 1, 1, 0, 0] },
    { n: 5, name: 'Tiny', H: 48, fade: [2, 2, 1, 1, 1, 0, 0, 0] }
  ];

  const lessons = [];
  LEVELS.forEach(L => GROUPS.forEach(g => {
    if (g.onlyFirstLevel && L.n > 1) return;
    lessons.push({
      id: 'L' + L.n + '-' + g.id,
      level: L.n, group: g.id, kind: g.kind,
      title: g.name, keys: g.keys
    });
  }));

  function nameOf(key) {
    if (SHAPE_NAMES[key]) return SHAPE_NAMES[key];
    return key;
  }

  const api = { GLYPHS, RIGHT, LEFT, GROUPS, LEVELS, lessons, nameOf, arc, setHand, getHand: () => hand };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.HW = root.HW || {}; root.HW.glyphs = api; }
})(typeof window !== 'undefined' ? window : globalThis);
