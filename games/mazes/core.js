/* Maze It! Sixteen big mazes, harder than the ones in Write It: shapes and rectangles take turns. No DOM.
 * The carving, tracking and stars come from Write It's puzzles.js; this adds the list, the shapes and the things to collect,
 * and picks the harder mazes. */
(function (root) {
  'use strict';
  const Z = typeof module !== 'undefined' && module.exports ? require('../handwriting/puzzles.js') : root.HW.puzzles;

  /* A shape says which cells belong to the maze (u, v: the middle of a cell, 0 to 1 across and down, so every shape
   * stretches to the grid it is given and stays upright), and where the way starts and ends. */
  const off = (u, v) => Math.hypot(2 * u - 1, 2 * v - 1);      // how far from the middle
  const SHAPES = {
    rect: { from: [0, 0], to: [1, 1] },
    heart: { from: [0, 0.25], to: [1, 0.25], has: (u, v) => { const x = (u - 0.5) * 2.28, y = 1.22 - v * 2.2, a = x * x + y * y - 1; return a * a * a - x * x * y * y * y <= 0; } },
    diamond: { from: [0, 0.5], to: [1, 0.5], has: (u, v) => Math.abs(u - 0.5) + Math.abs(v - 0.5) <= 0.56 },
    cross: { from: [0, 0.5], to: [1, 0.5], has: (u, v) => Math.abs(u - 0.5) < 0.2 || Math.abs(v - 0.5) < 0.2 },
    triangle: { from: [0, 1], to: [0.5, 0], has: (u, v) => Math.abs(u - 0.5) <= 0.05 + 0.48 * v },
    circle: { from: [0, 0.5], to: [1, 0.5], has: (u, v) => off(u, v) <= 1.04 },
    tree: { from: [0.5, 1], to: [0.5, 0], has: (u, v) => (v < 0.76 ? Math.abs(u - 0.5) <= 0.08 + 0.6 * v : Math.abs(u - 0.5) <= 0.14) },
    ring: { from: [0, 0.5], to: [1, 0.5], has: (u, v) => off(u, v) <= 1.08 && off(u, v) >= 0.4 },
    castle: { from: [0, 1], to: [1, 0], has: (u, v) => v > 0.27 || u < 0.22 || u > 0.78 || Math.abs(u - 0.5) < 0.12 }
  };

  // Small to large. Each has someone looking for something; name is in the spoken clip, kinds are the things lying about.
  const LIST = [
    ['s-heart', '🐨', '🎈', 'koala', 'heart', 12, 10, '🍓🍒🌸'],
    ['h1', '🐼', '🎋', 'panda', 'rect', 13, 8, '🍎🍐🍇'],
    ['s-diamond', '🦋', '🌻', 'butterfly', 'diamond', 14, 11, '🌸🌼🌷'],
    ['h2', '🦉', '🌙', 'owl', 'rect', 14, 8, '🍄🐛🌰'],
    ['s-cross', '🤖', '🔋', 'robot', 'cross', 14, 11, '🔩🔧💡'],
    ['h3', '🐙', '🐚', 'octopus', 'rect', 15, 9, '🐠🦀💎'],
    ['s-triangle', '🐐', '🚩', 'goat', 'triangle', 16, 11, '🥕🍀🌽'],
    ['h4', '🐧', '❄️', 'penguin', 'rect', 16, 9, '🐟🦐⛄'],
    ['s-circle', '🐸', '🌷', 'frog', 'circle', 14, 11, '🐛🐞🦋🐌'],
    ['h5', '🐳', '🌊', 'whale', 'rect', 17, 10, '🐚🐠🦑🐡'],
    ['s-tree', '🦔', '🍄', 'hedgehog', 'tree', 16, 13, '🍎🌰🍂🐞'],
    ['h6', '🦖', '🌋', 'dinosaur', 'rect', 18, 10, '🥚🌿🦴🌴'],
    ['s-ring', '🦀', '🏖️', 'crab', 'ring', 16, 13, '🐚🥥🍦⚽'],
    ['h7', '🦄', '🌈', 'unicorn', 'rect', 19, 11, '💎🍭🧁🎀🌟'],
    ['s-castle', '🐲', '👑', 'dragon', 'castle', 17, 13, '💎🔑💰💍🏆'],
    ['h8', '🚀', '🪐', 'rocket', 'rect', 20, 12, '🌙🌟👽🔭🌍']
  ];
  /* How much to collect and how far from the way, from the first maze to the last:
   * count 3 to 12; onWay of them lie on the way itself (2, later 1); the rest are near to far steps down a side path. */
  function loot(i, kinds) {
    const t = i / (LIST.length - 1), count = 3 + Math.round(9 * t);
    return { count, onWay: Math.round(count * (0.67 - 0.57 * t)), near: 1 + Math.floor(i / 4), far: 1 + Math.round(9 * t), kinds: Array.from(kinds) };
  }
  // slack: extra bumps allowed before a star is lost
  const MAZES = LIST.map(([id, who, goal, name, shape, cols, rows, kinds], i) => ({ id, shape, cols, rows, who, goal, loot: loot(i, kinds), slack: i < 8 ? 1 : 2, seed: 545 + i * 37, line: 'mz_' + name }));

  // the cells of a shape on a grid, and the cells nearest to where it starts and ends
  function layout(shape, cols, rows) {
    const S = SHAPES[shape], inside = [];
    for (let c = 0; c < cols * rows; c++) inside.push(!S.has || S.has((c % cols + 0.5) / cols, (Math.floor(c / cols) + 0.5) / rows));
    const nearest = ([u, v]) => {
      let best = -1, low = Infinity;
      inside.forEach((yes, c) => { const d = Math.hypot((c % cols + 0.5) / cols - u, (Math.floor(c / cols) + 0.5) / rows - v); if (yes && d < low) { low = d; best = c; } });
      return best;
    };
    return { inside, start: nearest(S.from), end: nearest(S.to), leafEnd: true };
  }

  const ways = (m, c) => [Z.N, Z.E, Z.S, Z.W].filter(b => m.open[c] & b).length;
  const next = (m, c) => [[Z.N, -m.cols], [Z.E, 1], [Z.S, m.cols], [Z.W, -1]].filter(([b]) => m.open[c] & b).map(([, d]) => c + d);
  // how hard a maze is: a long way through with many side turnings on it
  function hardness(m) {
    const way = Z.solveFrom(m, m.start);
    return way.length + 3 * way.filter(c => ways(m, c) > 2).length;
  }
  // how many steps each cell is from the way through
  function depths(m) {
    const d = new Array(m.open.length).fill(-1), q = Z.solveFrom(m, m.start);
    q.forEach(c => { d[c] = 0; });
    for (let i = 0; i < q.length; i++) for (const n of next(m, q[i])) if (d[n] < 0) { d[n] = d[q[i]] + 1; q.push(n); }
    return d;
  }

  // where the things lie: a few along the way, the rest down side paths, spread out, mostly at dead ends
  function scatter(m, plan, rand) {
    const way = Z.solveFrom(m, m.start), depth = depths(m), items = [], taken = new Set([m.start, m.end]);
    const gap = c => Math.min(...[...taken].map(t => Math.abs(c % m.cols - t % m.cols) + Math.abs(Math.floor(c / m.cols) - Math.floor(t / m.cols))));
    const put = c => { taken.add(c); items.push({ cell: c, depth: depth[c] }); };
    for (let k = 0; k < plan.onWay; k++) {
      const at = (k + 1) * (way.length - 1) / (plan.onWay + 1);
      const best = way.map((c, i) => [c, Math.abs(i - at)]).filter(([c]) => !taken.has(c)).sort((a, b) => a[1] - b[1])[0];
      if (best) put(best[0]);
    }
    const n = plan.count - items.length;
    for (let k = 0; k < n; k++) {                              // the farthest first, while the deep ends are still free
      const want = n > 1 ? Math.round(plan.far - (plan.far - plan.near) * k / (n - 1)) : plan.far;
      let best = -1, top = -Infinity;
      depth.forEach((d, c) => {
        if (d < 1 || taken.has(c)) return;
        const g = gap(c), score = -4 * Math.abs(d - want) + Math.min(g, 5) - (g < 2 ? 20 : 0) + (ways(m, c) === 1 ? 3 : 0) + rand();
        if (score > top) { top = score; best = c; }
      });
      if (best >= 0) put(best);
    }
    const kinds = plan.kinds.slice();
    for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    items.forEach((it, i) => { it.ch = kinds[i % kinds.length]; });
    return items;
  }

  // the hardest of a few mazes grown from one seed (the same seed always gives the same maze), with its things.
  // tall: the grid stands upright, so the paths stay wide enough on an upright screen
  const TRIES = 16;
  function mazeFor(it, seed, tall) {
    const cols = tall ? it.rows : it.cols, rows = tall ? it.cols : it.rows, shape = layout(it.shape, cols, rows);
    let best = null, top = -1;
    for (let i = 0; i < TRIES; i++) {
      const m = Z.makeMaze(cols, rows, seed + i * 7919, shape), h = hardness(m);
      if (h > top) { top = h; best = m; }
    }
    best.seed = seed;
    best.items = scatter(best, it.loot, Z.rng(seed * 31 + 7));
    best.itemAt = {};
    best.items.forEach((x, i) => { best.itemAt[x.cell] = i; });
    return best;
  }

  const api = { hardness, depths, layout, mazeFor, SHAPES, MAZES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CORE = api;
})(typeof window !== 'undefined' ? window : globalThis);
