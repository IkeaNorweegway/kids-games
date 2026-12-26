/* Maze It! Eight big mazes, harder than the ones in Write It. No DOM.
 * The carving, tracking and stars come from Write It's puzzles.js; this adds the list and picks the harder mazes. */
(function (root) {
  'use strict';
  const Z = typeof module !== 'undefined' && module.exports ? require('../handwriting/puzzles.js') : root.HW.puzzles;

  // how hard a maze is: a long way through with many side turnings on it
  function hardness(m) {
    const way = Z.solveFrom(m, m.start);
    return way.length + 3 * way.filter(c => [Z.N, Z.E, Z.S, Z.W].filter(b => m.open[c] & b).length > 2).length;
  }
  // the hardest of a few mazes grown from one seed (the same seed always gives the same maze).
  // tall: stands upright, so the paths stay wide enough on an upright screen
  const TRIES = 16;
  function mazeFor(it, seed, tall) {
    let best = null, top = -1;
    for (let i = 0; i < TRIES; i++) {
      const m = Z.makeMaze(tall ? it.rows : it.cols, tall ? it.cols : it.rows, seed + i * 7919), h = hardness(m);
      if (h > top) { top = h; best = m; }
    }
    best.seed = seed;
    return best;
  }

  // Small to large. Each has someone looking for something; line is the spoken clip, seed is for the picture on the home screen.
  const LIST = [
    ['🐼', '🎋', 'panda', 13, 8], ['🦉', '🌙', 'owl', 14, 8], ['🐙', '🐚', 'octopus', 15, 9], ['🐧', '❄️', 'penguin', 16, 9],
    ['🐳', '🌊', 'whale', 17, 10], ['🦖', '🌋', 'dinosaur', 18, 10], ['🦄', '🌈', 'unicorn', 19, 11], ['🚀', '🪐', 'rocket', 20, 12]
  ];
  // slack: extra bumps allowed before a star is lost
  const MAZES = LIST.map(([who, goal, name, cols, rows], i) => ({ id: 'h' + (i + 1), cols, rows, who, goal, slack: i < 4 ? 1 : 2, seed: 545 + i * 37, line: 'mz_' + name }));

  const api = { hardness, mazeFor, MAZES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CORE = api;
})(typeof window !== 'undefined' ? window : globalThis);
