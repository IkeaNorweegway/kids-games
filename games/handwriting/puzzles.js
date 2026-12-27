/* Mazes and connect-the-dots: pencil-control warm-ups beside the letters. No DOM.
 * Browser: window.HW.puzzles.  Node: require('./puzzles.js').  Tested in tests/test_puzzles_core.cjs.
 * Maze units: one cell = 1, so (x, y) runs from 0 to cols and 0 to rows.  Picture units: a 100 x 100 box. */
(function (root) {
  'use strict';

  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function distSeg(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
    if (!l2) return dist(p, a);
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  }
  // small seeded random generator, so a maze can be rebuilt from its seed (tests, thumbnails)
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // ───────────── mazes ─────────────
  const N = 1, E = 2, S = 4, W = 8;
  const DIRS = [[N, 0, -1, S], [E, 1, 0, W], [S, 0, 1, N], [W, -1, 0, E]];

  // A perfect maze (exactly one way through) carved by a depth-first walk. Start top-left, finish bottom-right.
  // shape (Maze It): inside says which cells belong to the maze (they must all touch), start and end move the two ends,
  // leafEnd keeps the finish a dead end, so every cell can be visited before reaching it.
  function makeMaze(cols, rows, seed, shape) {
    const { inside = null, start = 0, end = cols * rows - 1, leafEnd = false } = shape || {};
    const rand = rng(seed == null ? 1 : seed);
    const open = new Array(cols * rows).fill(0), seen = new Array(cols * rows).fill(false);
    const stack = [start]; seen[start] = true;
    while (stack.length) {
      const c = stack[stack.length - 1], x = c % cols, y = Math.floor(c / cols);
      const opts = leafEnd && c === end ? [] : DIRS.filter(([, dx, dy]) => { const nx = x + dx, ny = y + dy; return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen[ny * cols + nx] && (!inside || inside[ny * cols + nx]); });
      if (!opts.length) { stack.pop(); continue; }
      const [bit, dx, dy, back] = opts[Math.floor(rand() * opts.length)];
      const n = (y + dy) * cols + x + dx;
      open[c] |= bit; open[n] |= back; seen[n] = true; stack.push(n);
    }
    return { cols, rows, open, inside, start, end, seed };
  }
  // can you walk straight from cell a to cell b (neighbours with no wall between)?
  function passable(m, a, b) {
    const ax = a % m.cols, ay = Math.floor(a / m.cols), bx = b % m.cols, by = Math.floor(b / m.cols);
    for (const [bit, dx, dy] of DIRS) if (ax + dx === bx && ay + dy === by) return !!(m.open[a] & bit);
    return false;
  }
  // shortest way from one cell to the finish (or to another cell), as a list of cells
  function solveFrom(m, from, to) {
    if (to == null) to = m.end;
    const prev = new Array(m.open.length).fill(-1), q = [from]; prev[from] = from;
    while (q.length) {
      const c = q.shift(); if (c === to) break;
      const x = c % m.cols, y = Math.floor(c / m.cols);
      for (const [bit, dx, dy] of DIRS) {
        if (!(m.open[c] & bit)) continue;
        const n = (y + dy) * m.cols + x + dx;
        if (prev[n] < 0) { prev[n] = c; q.push(n); }
      }
    }
    const path = [to];
    while (path[0] !== from) path.unshift(prev[path[0]]);
    return path;
  }
  const centre = (m, c) => ({ x: c % m.cols + 0.5, y: Math.floor(c / m.cols) + 0.5 });

  /* Follows the pencil through the maze. path = the cells walked so far, in order.
   * Walking back along the path rubs it out; a wall stops the line until the pencil comes back to where it was.
   * got: the things picked up (m.items, m.itemAt); they stay picked up when the line is rubbed out. */
  function mazeTracker(m, margin) {
    margin = margin == null ? 0.18 : margin;
    const T = { path: [m.start], got: new Set(), bumps: 0, blocked: false, ink: [], last: null, down: false, done: false };
    const head = () => T.path[T.path.length - 1];
    function cellAt(p) {
      const h = head(), hx = h % m.cols, hy = Math.floor(h / m.cols);
      // a little give around the cell she is in, so cutting a corner is not a bump
      if (p.x >= hx - margin && p.x <= hx + 1 + margin && p.y >= hy - margin && p.y <= hy + 1 + margin) return h;
      const x = Math.floor(p.x), y = Math.floor(p.y);
      return x < 0 || y < 0 || x >= m.cols || y >= m.rows ? -1 : y * m.cols + x;
    }
    function trim(n) { T.path.length = n; T.ink = T.ink.filter(q => q.k < n); }
    function one(p) {
      const c = cellAt(p), h = head();
      if (T.blocked) { if (c !== h) return 'blocked'; T.blocked = false; T.ink.push({ x: p.x, y: p.y, k: T.path.length - 1, b: true }); return 'ok'; }
      if (c === h) { T.ink.push({ x: p.x, y: p.y, k: T.path.length - 1 }); return 'ok'; }
      if (c >= 0 && passable(m, h, c)) {
        const at = T.path.indexOf(c);
        if (at >= 0) trim(at + 1); else T.path.push(c);
        if (m.itemAt && c in m.itemAt) T.got.add(m.itemAt[c]);
        T.ink.push({ x: p.x, y: p.y, k: T.path.length - 1 });
        if (c === m.end) { T.done = true; return 'done'; }
        return 'ok';
      }
      T.blocked = true; T.bumps++;
      return 'bump';
    }
    // pencil down: only on the line she has already made (or the start), which rubs out anything after it
    T.begin = p => {
      if (T.done) return false;
      const c = cellAt(p), at = T.path.indexOf(c);
      if (at < 0) return false;
      trim(at + 1);
      T.blocked = false; T.down = true; T.last = p;
      T.ink.push({ x: p.x, y: p.y, k: at, b: true });
      return true;
    };
    // pencil moves: fill in small steps so a fast line cannot jump a wall
    T.step = p => {
      if (!T.down || T.done) return null;
      const a = T.last || p, n = Math.max(1, Math.ceil(dist(a, p) / 0.12));
      let out = 'ok';
      for (let i = 1; i <= n; i++) {
        const r = one({ x: a.x + (p.x - a.x) * i / n, y: a.y + (p.y - a.y) * i / n });
        if (r === 'bump' || r === 'done') out = r; else if (r === 'blocked' && out === 'ok') out = 'blocked';
        if (r === 'done') break;
      }
      T.last = p;
      return out;
    };
    T.end = () => { T.down = false; T.last = null; T.blocked = false; };
    T.head = head;
    return T;
  }
  // slack: extra bumps allowed on big mazes (Maze It); missed: things left behind there
  const mazeStars = (bumps, hinted, slack, missed) => Math.min(hinted || missed ? 2 : 3, bumps <= 1 + (slack || 0) ? 3 : bumps <= 4 + 2 * (slack || 0) ? 2 : 1);
  const mazeFor = (it, seed) => makeMaze(it.cols, it.rows, seed);     // Maze It puts its own list and its own mazeFor here

  // Twelve mazes, small to large. Each has an animal looking for something; the seed is for its picture on the path.
  const THEMES = [
    ['🐝', '🌸', 'bee', 'flower'], ['🐰', '🥕', 'bunny', 'carrot'], ['🐭', '🧀', 'mouse', 'cheese'], ['🐶', '🦴', 'puppy', 'bone'],
    ['🐱', '🐟', 'kitty', 'fish'], ['🐻', '🍯', 'bear', 'honey'], ['🐿️', '🌰', 'squirrel', 'acorn'], ['🐞', '🍃', 'ladybug', 'leaf'],
    ['🐥', '🌽', 'chick', 'corn'], ['🐢', '🍓', 'turtle', 'strawberry'], ['🐵', '🍌', 'monkey', 'banana'], ['🦊', '🍎', 'fox', 'apple']
  ];
  const SIZES = [[3, 2], [3, 3], [4, 3], [4, 4], [5, 4], [6, 4], [6, 5], [7, 5], [8, 5], [8, 6], [10, 6], [12, 7]];
  const MAZES = SIZES.map(([cols, rows], i) => {
    const [who, goal, whoName, goalName] = THEMES[i];
    return { id: 'm' + (i + 1), cols, rows, who, goal, seed: 101 + i * 37, line: `Help the ${whoName} find the ${goalName}.` };
  });

  // ───────────── connect the dots ─────────────
  /* Draw from dot to dot in number order. Each line must head for the next dot; wandering far off it fades that line.
   * Touching a dot that is not next does nothing. */
  function dotsTracker(pic, hit, stray) {
    const P = pic.pts.map(([x, y]) => ({ x, y })), n = P.length, segs = pic.closed ? n : n - 1;
    const T = { cur: -1, seg: 0, segs, strays: 0, fails: new Array(segs).fill(0), ink: [], down: false, done: false, hit: hit || 7, stray: stray || 11 };
    T.target = () => (T.cur + 1) % n;
    T.begin = p => {
      if (T.done) return false;
      const at = T.cur < 0 ? 0 : T.cur;
      if (dist(p, P[at]) > T.hit * 1.3) return false;
      T.down = true; T.ink = [p];
      if (T.cur < 0) { T.cur = 0; return 'start'; }
      return true;
    };
    T.step = p => {
      if (!T.down || T.done) return null;
      T.ink.push(p);
      const a = P[T.cur], b = P[T.target()];
      if (dist(p, b) <= T.hit) {
        T.cur = T.target(); T.seg++; T.ink = [p];
        if (T.seg >= T.segs) { T.done = true; T.down = false; return 'done'; }
        return 'reach';
      }
      if (dist(p, a) <= T.hit * 1.3) return 'ok';
      if (distSeg(p, a, b) > T.stray) { T.down = false; T.strays++; T.fails[T.seg]++; return 'stray'; }
      return 'ok';
    };
    T.end = () => { T.down = false; T.ink = []; };
    return T;
  }
  const dotsStars = (strays, hinted) => Math.min(hinted ? 2 : 3, strays <= 1 ? 3 : strays <= 4 ? 2 : 1);

  // star and sun points, worked out once
  const ring = (n, cx, cy, rOut, rIn, turn) => Array.from({ length: n * 2 }, (_, k) => {
    const a = -Math.PI / 2 + (turn || 0) + k * Math.PI / n, r = k % 2 ? rIn : rOut;
    return [Math.round((cx + r * Math.cos(a)) * 10) / 10, Math.round((cy + r * Math.sin(a)) * 10) / 10];
  });
  const circle = (cx, cy, r, k) => Array.from({ length: (k || 12) + 1 }, (_, i) => [cx + r * Math.cos(i * 2 * Math.PI / (k || 12)), cy + r * Math.sin(i * 2 * Math.PI / (k || 12))]);

  /* Pictures in order of dot count. guide: faint lines between the dots (early pictures only).
   * extras: lines (lists of points) and {dot:[x, y]} drawn in once the picture is finished. name: said aloud at the end. */
  const PICTURES = [
    { id: 'tent', name: 'A tent!', color: '#f6c9a8', guide: true, closed: true, pts: [[50, 12], [90, 85], [10, 85]], extras: [[[40, 85], [50, 60], [60, 85]]] },
    { id: 'kite', name: 'A kite!', color: '#cfc3ee', guide: true, closed: true, pts: [[50, 8], [82, 42], [50, 78], [18, 42]], extras: [[[50, 8], [50, 78]], [[18, 42], [82, 42]], [[50, 78], [44, 86], [56, 91], [47, 98]]] },
    { id: 'house', name: 'A house!', color: '#f7dc95', guide: true, closed: true, pts: [[20, 48], [50, 14], [80, 48], [80, 90], [20, 90]], extras: [[[42, 90], [42, 68], [58, 68], [58, 90]], [[28, 56], [36, 56], [36, 64], [28, 64], [28, 56]]] },
    { id: 'cat', name: 'A cat!', color: '#f5cfaa', guide: true, closed: true, pts: [[22, 90], [16, 48], [22, 10], [42, 30], [58, 30], [78, 10], [84, 48], [78, 90]],
      extras: [{ dot: [38, 52] }, { dot: [62, 52] }, [[46, 63], [54, 63], [50, 69], [46, 63]], [[32, 66], [12, 62]], [[32, 71], [12, 75]], [[68, 66], [88, 62]], [[68, 71], [88, 75]]] },
    { id: 'crown', name: 'A crown!', color: '#f6d77a', guide: true, closed: true, pts: [[10, 82], [10, 30], [28, 54], [39, 22], [50, 50], [61, 22], [72, 54], [90, 30], [90, 82]], extras: [{ dot: [30, 70] }, { dot: [50, 70] }, { dot: [70, 70] }] },
    { id: 'fish', name: 'A fish!', color: '#a9dbec', closed: true, pts: [[8, 50], [26, 32], [50, 24], [70, 36], [90, 22], [90, 78], [70, 64], [50, 76], [26, 68]], extras: [{ dot: [24, 46] }, [[40, 38], [45, 50], [40, 62]]] },
    { id: 'star', name: 'A star!', color: '#f6d77a', closed: true, pts: ring(5, 50, 54, 45, 19) },
    { id: 'heart', name: 'A heart!', color: '#f5b3c0', closed: true, pts: [[50, 30], [62, 14], [80, 12], [93, 28], [88, 50], [50, 88], [12, 50], [7, 28], [20, 12], [38, 14]] },
    { id: 'rocket', name: 'A rocket!', color: '#cdd9ec', closed: true, pts: [[50, 5], [64, 22], [66, 60], [80, 78], [80, 94], [64, 84], [36, 84], [20, 94], [20, 78], [34, 60], [36, 22]], extras: [circle(50, 40, 7), [[42, 84], [50, 98], [58, 84]]] },
    { id: 'umbrella', name: 'An umbrella!', color: '#b2dec8', closed: true, pts: [[8, 50], [14, 30], [30, 14], [50, 8], [70, 14], [86, 30], [92, 50], [78, 42], [64, 50], [50, 42], [36, 50], [22, 42]], extras: [[[50, 42], [50, 86], [48, 92], [42, 94], [36, 90]]] },
    { id: 'tree', name: 'A tree!', color: '#a8d69a', closed: true, pts: [[50, 5], [72, 30], [57, 30], [80, 56], [61, 56], [86, 80], [57, 80], [57, 96], [43, 96], [43, 80], [14, 80], [39, 56], [20, 56], [43, 30], [28, 30]], extras: [{ dot: [50, 22] }, { dot: [44, 46] }, { dot: [60, 66] }, { dot: [36, 70] }] },
    { id: 'butterfly', name: 'A butterfly!', color: '#f5bedd', closed: true, pts: [[50, 25], [68, 8], [90, 12], [92, 38], [70, 50], [88, 66], [82, 88], [60, 84], [50, 65], [40, 84], [18, 88], [12, 66], [30, 50], [8, 38], [10, 12], [32, 8]], extras: [[[50, 22], [50, 82]], [[48, 22], [42, 6]], [[52, 22], [58, 6]]] },
    { id: 'sun', name: 'The sun!', color: '#f8dc8a', closed: true, pts: ring(10, 50, 50, 45, 28), extras: [{ dot: [42, 45] }, { dot: [58, 45] }, [[40, 56], [45, 61], [50, 62], [55, 61], [60, 56]]] }
  ];

  const api = { rng, makeMaze, mazeFor, passable, solveFrom, centre, mazeTracker, mazeStars, MAZES, dotsTracker, dotsStars, PICTURES, dist, distSeg, N, E, S, W };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.HW = root.HW || {}; root.HW.puzzles = api; }
})(typeof window !== 'undefined' ? window : globalThis);
