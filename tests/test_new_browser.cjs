// Plays the newer games in headless Chrome: node tests/test_new_browser.cjs <game|all> [screenshot-dir]
// Each game has its own Chrome port, so they can run side by side.
const os = require('os'), path = require('path');
const which = process.argv[2] || 'all', dir = process.argv[3] || os.tmpdir();
const PORT = { mazes: 9347, sounds: 9341, patterns: 9342, match: 9343, music: 9344, zoo: 9345 };
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL ' + m); } };

async function common(B, name, screens) {
  // no words on the child's screens, nothing off the page, every button at least 44 px
  await ok(await B.ev(`(document.querySelector('#app').innerText.replace(/\\p{Extended_Pictographic}|\\uFE0F/gu, '').match(/[A-Za-z]{2,}/g) || []).length`) === 0, `${name} ${screens}: no words`);
  ok(await B.ev(`document.documentElement.scrollHeight <= innerHeight + 1 && document.documentElement.scrollWidth <= innerWidth + 1`), `${name} ${screens}: no scrolling`);
  const bad = await B.ev(`[...document.querySelectorAll('#app button, #app a')].filter(e => { const r = e.getBoundingClientRect(); return getComputedStyle(e).visibility !== 'hidden' && (r.width < 43.5 || r.height < 43.5 || r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1); }).map(e => e.outerHTML.slice(0, 70)).join(' ; ')`);
  ok(!bad, `${name} ${screens}: buttons big enough and on screen: ${bad}`);
}
const SIZES = [['land', 1024, 768], ['port', 820, 1180], ['book', 1366, 657]];
async function sizes(B, name, screen) { for (const [n, w, h] of SIZES) { await B.size(w, h); await B.sleep(120); await common(B, name, screen + ' ' + n); await B.shot(path.join(dir, `${name}-${screen}-${n}.png`)); } await B.size(1024, 768); await B.sleep(100); }
const q = `GAME.K.R && GAME.K.R.qs[GAME.K.R.i]`;

const T = {
  async mazes(B) {
    await B.go('/games/mazes/'); await sizes(B, 'mazes', 'home'); await B.ev(`KIT.prefs.data.sound = false`);
    ok(await B.ev(`document.querySelectorAll('.mz').length`) === 16 && await B.ev(`document.querySelectorAll('.mz:not(.locked)').length`) === 1, 'sixteen mazes, the first one open');
    // the cells from the start to the finish; all: by way of everything still lying about, nearest first
    const route = all => B.ev(`(() => { const G = HW.pz.G, Z = HW.puzzles, m = G.maze; let at = m.start, cells = [at];
      const left = ${all} ? m.items.map(x => x.cell) : [];
      while (left.length) { const ways = left.map(c => Z.solveFrom(m, at, c)).sort((a, b) => a.length - b.length), w = ways[0]; cells.push(...w.slice(1)); at = w[w.length - 1]; left.splice(left.indexOf(at), 1); }
      cells.push(...Z.solveFrom(m, at).slice(1)); return cells; })()`);
    // moves along cell centres with the mouse
    const walk = async (cells, a, b) => {
      const go = await B.ev(`(() => { const r = document.querySelector('#cv').getBoundingClientRect(); return ${JSON.stringify(cells.slice(a, b))}.map(c => { const q = HW.pz.toPx(HW.puzzles.centre(HW.pz.G.maze, c)); return [r.left + q.x, r.top + q.y]; }); })()`);
      const m = (type, [x, y]) => B.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
      await m('mousePressed', go[0]); for (const q of go) await m('mouseMoved', q); await m('mouseReleased', go[go.length - 1]);
    };
    await B.tap('.mz.next'); ok(await B.ev(`HW.pz.G.i`) === 0 && await B.ev(`KIT.spoken.includes('mz_koala')`), 'the glowing maze opens and says who looks for what');
    ok(await B.ev(`document.querySelectorAll('.got i').length === 3 && !document.querySelector('.got i.on') && HW.pz.G.maze.inside.includes(false)`), 'a shaped maze with three things to find, none yet');
    await sizes(B, 'mazes', 'play');
    let way = await route(true);
    await walk(way, 0, 6); ok(await B.ev(`HW.pz.G.T.path.length > 1 && !HW.pz.G.T.bumps`), 'part of the way'); await B.shot(path.join(dir, 'mazes-part.png'));
    const at = await B.ev(`HW.pz.G.T.head()`); await walk(way, way.indexOf(at), 999);
    ok(await B.ev(`HW.pz.G.done && HW.pz.G.stars`) === 3 && await B.ev(`document.querySelectorAll('.got i.on').length`) === 3, 'everything found and finished: three stars');
    ok(await B.until(`!!document.querySelector('#pzwin')`), 'the stars sheet shows'); ok(await B.ev(`document.querySelectorAll('#pzwin .found i.on').length`) === 3, 'with the things found'); await B.sleep(900); await B.shot(path.join(dir, 'mazes-win.png'));
    ok(await B.ev(`JSON.parse(localStorage['mazeit-v1']).stars['s-heart']`) === 3, 'saved');
    await B.tap('#pzwin [data-act=pz-next]'); ok(await B.ev(`HW.pz.G.i`) === 1, 'next opens the second maze');
    await B.tap('[data-act=pz-hint]');
    ok(await B.ev(`(() => { const G = HW.pz.G, end = G.hint.cells[G.hint.cells.length - 1]; return end in G.maze.itemAt; })()`), 'help leads to a thing first');
    await B.sleep(1500); await B.shot(path.join(dir, 'mazes-hint.png'));
    way = await route(false); await walk(way, 0, 999);
    ok(await B.ev(`HW.pz.G.done && HW.pz.G.stars`) === 2, 'with help: two stars');
    await B.until(`!!document.querySelector('#pzwin')`); await B.tap('#pzwin [data-act=mazes]');
    ok(await B.ev(`document.querySelectorAll('.mz:not(.locked)').length`) === 3 && await B.ev(`document.querySelector('.starcount b').textContent`) === '5', 'back home: third one open, five stars');
    await B.shot(path.join(dir, 'mazes-home-after.png'));
    // straight to the finish past something off the way: it still finishes, but without the third star
    await B.tap('.mz.next'); way = await route(false); await walk(way, 0, 999);
    ok(await B.ev(`HW.pz.G.done && HW.pz.G.T.got.size < HW.pz.G.maze.items.length && !HW.pz.G.T.bumps && HW.pz.G.stars`) === 2, 'something left behind: two stars');
    await B.until(`!!document.querySelector('#pzwin')`); await B.tap('#pzwin [data-act=pz-again]');
    ok(await B.ev(`!HW.pz.G.T.got.size && !document.querySelector('.got i.on')`), 'again: everything is back');
    await B.ev(`GAME.S.unlockAll = true; GAME.home()`); ok(await B.ev(`document.querySelectorAll('.mz.locked').length`) === 0, 'the grown-up setting opens them all'); await B.shot(path.join(dir, 'mazes-home-all.png')); await B.ev(`GAME.S.unlockAll = false`);
    for (const [name, w, h] of SIZES) {
      await B.size(w, h); await B.ev(`GAME.home()`); await B.sleep(100); await B.shot(path.join(dir, `mazes-home-${name}.png`));
      for (let i = 0; i < 16; i++) {
        await B.ev(`HW.pz.play('maze', ${i}, 7)`); await B.sleep(100);
        ok(await B.ev(`HW.pz.G.geo.s`) >= (h < 700 ? 34 : 38), `maze ${i + 1}, ${name}: paths wide enough: ${await B.ev(`HW.pz.G.geo.s`)}`);
        ok(await B.ev(`HW.pz.G.maze.rows > HW.pz.G.maze.cols`) === (h > w), `maze ${i + 1} stands the way the screen does, ${name}`);
        if (i >= 14 || (name === 'land' && !(i % 2))) await B.shot(path.join(dir, `mazes-${i + 1}-${name}.png`));
        if (i < 14) continue;
        await walk(await route(true), 0, 999); ok(await B.ev(`HW.pz.G.done && HW.pz.G.stars`) === 3, `maze ${i + 1}: everything can be found and finished, ${name}`);
      }
    }
    await B.size(1024, 768);
  },
  async sounds(B) {
    await B.go('/games/sounds/'); await sizes(B, 'sounds', 'home');
    await B.ev(`KIT.prefs.data.sound = false`);       // clips end at once, so the test is quick
    await B.tap('[data-kind=first]'); await sizes(B, 'sounds', 'first');
    ok(await B.ev(`KIT.spoken.includes('p_first') && KIT.spoken.includes('ph_' + (${q}).letter)`), 'the question is spoken');
    await B.ev(`document.querySelector('.pick:not([data-w="' + (${q}).word + '"])').click()`);
    ok(await B.ev(`KIT.R.misses === 1 && !!document.querySelector('.pick.no')`), 'a wrong picture fades');
    for (let i = 0; i < 5; i++) { await B.until(`KIT.R && KIT.R.i === ${i} && !document.querySelector('.pick.yes')`); await B.tap(`[data-w="${await B.ev(`(${q}).word`)}"]`); }
    ok(await B.until(`!!document.querySelector('#win')`), 'first sounds: a round ends with stars'); ok(await B.ev(`GAME.S.stars`) === 14, 'stars: one miss costs one: ' + await B.ev(`GAME.S.stars`));
    await B.shot(path.join(dir, 'sounds-win.png'));
    await B.tap('#win [data-act=home]');
    for (const lv of [1, 3]) {
      await B.ev(`GAME.S.levels.build = { level: ${lv}, streak: 0, miss: 0 }`); await B.tap('[data-kind=build]'); await B.until(`!!GAME.B`); if (lv === 3) await sizes(B, 'sounds', 'build');
      const word = await B.ev(`(${q}).word`), tile = async l => `[data-tile="${await B.ev(`GAME.B.tiles.findIndex((t, i) => t === '${l}' && !GAME.B.used.includes(i))`)}"]`;
      const wrong = await B.ev(`GAME.B.tiles.findIndex(t => t !== '${word[0]}')`);
      await B.drag(`[data-tile="${wrong}"]`, '[data-slot="0"]'); ok(await B.ev(`GAME.B.slots[0] === null && KIT.R.misses === 1`), 'a letter does not stay in the wrong place');
      await B.drag(await tile(word[0]), '[data-slot="0"]'); ok(await B.ev(`GAME.B.slots[0]`) === word[0], 'dragging a letter into place');
      if (lv === 3) { await B.drag(await tile(word[2]), '[data-slot="2"]'); await B.tap(await tile(word[1])); }
      ok(await B.until(`KIT.R && KIT.R.i === 1`), `level ${lv}: the finished word leads on`);
      await B.tap('.bar [data-act=home]');
    }
    ok(await B.ev(`JSON.parse(localStorage['soundit-v1']).stars`) >= 14, 'saved');
  },
  async patterns(B) {
    await B.go('/games/patterns/'); await sizes(B, 'patterns', 'home'); await B.ev(`KIT.prefs.data.sound = false`);
    for (const lv of [1, 3]) {
      for (const k of ['next', 'sort', 'odd']) {
        await B.ev(`GAME.S.levels.${k} = { level: ${lv}, streak: 0, miss: 0 }`); await B.tap(`[data-kind=${k}]`); await B.until(`!!KIT.R`);
        if (lv === 3) await sizes(B, 'patterns', k);
        for (let i = 0; i < 2; i++) {
          await B.until(`KIT.R.i === ${i}`);
          if (k === 'sort') {
            if (!i) { await B.ev(`GAME.put(document.querySelector('.thing'), document.querySelectorAll('.bin')[(${q}).bins.findIndex(b => b !== (${q}).items[0][(${q}).by])])`); ok(await B.ev(`KIT.R.misses`) === 1, 'sort: wrong basket sends it back'); }
            for (let n = 0; n < 6; n++) {
              const bin = await B.ev(`(${q}).bins.indexOf((${q}).items[${n}][(${q}).by])`);
              if (n % 2) { await B.tap(`.thing[data-i="${n}"]`); await B.tap(`[data-bin="${bin}"] .tag`); } else await B.drag(`.thing[data-i="${n}"]`, `[data-bin="${bin}"]`);
              ok(await B.ev(`document.querySelector('.thing[data-i="${n}"]').closest('.bin') !== null`), `sort: thing ${n} in its basket (${n % 2 ? 'tap' : 'drag'})`);
            }
            if (lv === 3 && !i) await B.shot(path.join(dir, 'patterns-sorted.png'));
          } else {
            const a = await B.ev(k === 'odd' ? `(${q}).at` : `(${q}).choices.findIndex(c => CORE.same(c, GAME.want()))`);
            if (!i) { await B.tap(`.pick[data-i="${(a + 1) % 3}"]`); ok(await B.ev(`KIT.R.misses`) === 1, k + ': a wrong pick counts once'); }
            await B.tap(`.pick[data-i="${a}"]`); ok(await B.ev(`!!document.querySelector('.pick.yes')`), k + ': right pick');
          }
          ok(await B.until(`KIT.R && KIT.R.i === ${i + 1}`), `${k} ${lv}: moves on`);
        }
        await B.tap('.bar [data-act=home]');
      }
    }
    // level 4: growing towers, then two gaps
    await B.ev(`GAME.S.levels.next = { level: 4, streak: 0, miss: 0 }`); await B.tap('[data-kind=next]');
    const at = () => B.ev(`(${q}).choices.findIndex(c => CORE.same(c, GAME.want()))`);
    ok(await B.ev(`(${q}).how`) === 'grow' && await B.ev(`KIT.spoken[KIT.spoken.length - 1]`) === 'p_grow', 'level 4 starts with towers');
    await B.ev(`GAME.run([Object.assign(CORE.MAKE.next(4, () => 0.99, 0)), CORE.MAKE.next(4, Math.random, 1), CORE.MAKE.next(4, Math.random, 0)])`);
    ok(await B.ev(`(${q}).seq.length`) === 4, 'the highest towers'); await sizes(B, 'patterns', 'grow');
    const inside = `[...document.querySelectorAll('.pick,.bead')].every(e => { const r = e.getBoundingClientRect(); return [...e.querySelectorAll('svg')].every(s => { const b = s.getBoundingClientRect(); return b.top >= r.top - 1 && b.bottom <= r.bottom + 1 && b.left >= r.left - 1 && b.right <= r.right + 1; }); })`;
    ok(await B.ev(inside), 'towers stay inside their boxes');
    let a = await at(); await B.tap(`.pick[data-i="${(a + 1) % 3}"]`); ok(await B.ev(`KIT.R.misses`) === 1, 'grow: a wrong tower counts once');
    await B.tap(`.pick[data-i="${a}"]`); ok(await B.ev(`document.querySelector('.bead.filled svg') !== null`) && await B.ev(inside), 'grow: the right tower fills the gap'); await B.shot(path.join(dir, 'patterns-grow-done.png'));
    ok(await B.until(`KIT.R && KIT.R.i === 1`), 'grow: moves on'); await sizes(B, 'patterns', 'two');
    ok(await B.ev(`document.querySelectorAll('.bead.gap').length === 2 && document.querySelectorAll('.bead.now').length === 1`), 'two gaps, one shines');
    a = await at(); await B.tap(`.pick[data-i="${(a + 1) % 3}"]`); await B.tap(`.pick[data-i="${a}"]`);
    ok(await B.ev(`GAME.T.at === 1 && KIT.R.i === 1 && document.querySelectorAll('.bead.filled').length === 1`), 'the first gap is filled, the second one shines');
    await B.shot(path.join(dir, 'patterns-two-half.png'));
    ok(await B.until(`!document.querySelector('.pick.yes, .pick.no')`), 'the choices come back for the second gap');
    await B.tap(`.pick[data-i="${await at()}"]`); ok(await B.ev(`document.querySelectorAll('.bead.filled').length`) === 2, 'both filled');
    ok(await B.until(`KIT.R && KIT.R.i === 2`), 'two gaps: moves on'); ok(await B.ev(`KIT.R.results.join()`) === '2,2', 'one miss each');
    await B.tap(`.pick[data-i="${await at()}"]`); ok(await B.until(`!!document.querySelector('#win')`), 'stars at the end'); await B.tap('#win [data-act=home]');
    ok(await B.ev(`GAME.S.levels.next.level`) === 3, 'two misses in a row go back to level 3');
    await B.tap('[data-act=play]'); ok(await B.ev(`KIT.R.qs.map(x => x.kind).join()`) === 'next,sort,odd,next,sort,odd', 'the big button mixes all three');
  },
  async match(B) {
    await B.go('/games/match/'); await sizes(B, 'match', 'home'); await B.ev(`KIT.prefs.data.sound = false`);
    const order = `(() => { const c = GAME.B.cards; return c.map((x, i) => [i, c.findIndex((y, j) => j !== i && y.pair === x.pair)]).filter(([a, b]) => a < b); })()`;
    for (const [d, lv] of [['numbers', 1], ['numbers', 5], ['animals', 2], ['letters', 4]]) {
      await B.ev(`GAME.S.levels.${d} = ${lv}`); await B.tap(`[data-deck=${d}]`); await B.until(`!!GAME.B`);
      const pairs = await B.ev(order), up = i => B.ev(`document.querySelector('[data-i="${i}"]').classList.contains('up')`);
      ok(await up(0) === (lv === 1), `${d} ${lv}: cards start ${lv === 1 ? 'face up' : 'face down'}`);
      if (lv !== 2) await sizes(B, 'match', d + lv);
      await B.tap(`[data-i="${pairs[0][0]}"]`); await B.tap(`[data-i="${pairs[1][0]}"]`);
      ok(await B.until(`GAME.B.misses === 1`), `${d}: two that do not match`);
      ok(await B.until(`GAME.B.up.length === 0 && !GAME.B.busy`), `${d}: they turn back`); ok(await up(pairs[0][0]) === (lv === 1), `${d}: face down again`);
      for (const [n, [a, b]] of pairs.entries()) {
        await B.tap(`[data-i="${a}"]`); if (!n && lv > 1) { await B.sleep(450); await B.shot(path.join(dir, `match-${d}${lv}-one-up.png`)); } await B.tap(`[data-i="${b}"]`);
        ok(await B.until(`GAME.B.found.size === ${n + 1}`), `${d} ${lv}: pair ${n + 1} found`);
      }
      await B.sleep(450); await B.shot(path.join(dir, `match-${d}${lv}-all.png`));
      ok(await B.until(`!!document.querySelector('#win')`), `${d}: stars at the end`);
      ok(await B.ev(`GAME.S.levels.${d}`) === Math.min(5, lv + 1), `${d}: three stars move the deck up`);
      await B.tap('#win [data-act=home]');
    }
  },
  async music(B) {
    await B.go('/games/music/'); await sizes(B, 'music', 'home');
    await B.tap('[data-mode=free]'); await sizes(B, 'music', 'free');
    await B.tap('[data-act=rec]'); for (const p of [0, 2, 4]) { await B.tap(`[data-pad="${p}"]`); await B.sleep(120); }
    await B.tap('[data-act=rec]');
    ok(await B.ev(`GAME.S.song.map(x => x[0]).join()`) === '0,2,4' && await B.ev(`GAME.S.song[0][1]`) === 0, 'records a song');
    await B.tap('[data-act=playsong]'); ok(await B.until(`!!document.querySelector('.pad.hit')`), 'the song lights the pads'); ok(await B.until(`!GAME.G.playing`), 'and stops by itself');
    await B.tap('[data-act=rec]'); await B.tap('[data-act=rec]'); ok(await B.ev(`GAME.S.song.length`) === 3, 'an empty take keeps the old song');
    await B.tap('.bar [data-act=home]');
    await B.tap('[data-mode=buns]'); await sizes(B, 'music', 'tune');
    await B.ev(`GAME.press(7)`); ok(await B.ev(`GAME.G.at`) === 0, 'the tune waits for the right pad');
    const n = await B.ev(`GAME.G.tune.notes.length`);
    for (let i = 0; i < n; i++) { const p = await B.ev(`+document.querySelector('.pad.glow').dataset.pad`); await B.tap(`[data-pad="${p}"]`); }
    ok(await B.until(`!!document.querySelector('#win')`), 'a finished tune gets stars'); await B.tap('#win [data-act=home]');
    await B.ev(`KIT.prefs.data.sound = false`);
    await B.tap('[data-mode=echo]'); await sizes(B, 'music', 'echo');
    await B.until(`GAME.G.turn`); const wrong = await B.ev(`CORE.ECHO_PADS.find(p => p !== GAME.G.seq[0])`);
    await B.tap(`[data-pad="${wrong}"]`); ok(await B.ev(`KIT.R.misses === 1 && !GAME.G.turn`), 'copy me: a mistake plays the notes again');
    for (let r = 0; r < 5; r++) { await B.until(`KIT.R && KIT.R.i === ${r} && GAME.G.turn`); for (const p of await B.ev(`GAME.G.seq`)) await B.tap(`[data-pad="${p}"]`); }
    ok(await B.until(`!!document.querySelector('#win')`), 'copy me: five rounds, then stars');
  },
  async zoo(B) {
    await B.go('/games/zoo/'); await sizes(B, 'zoo', 'title'); await B.ev(`KIT.prefs.data.sound = false`);
    const at = async (x, y) => { const r = JSON.parse(await B.ev(`JSON.stringify(document.querySelector('#c').getBoundingClientRect())`)); await B.tapAt(r.left + x * r.width / 1280, r.top + y * r.height / 720); };
    const st = `__zoo.state`;
    await at(640, 535); ok(await B.until(`${st}.mode === 'pick'`), 'tap to start'); await B.sleep(100); await sizes(B, 'zoo', 'pick');
    await at(115 + 3 * 210, 400); ok(await B.until(`${st}.mode === 'play'`) && await B.ev(`${st}.hero`) === 'k4', 'tap a keeper'); await B.sleep(100); await sizes(B, 'zoo', 'play');
    await at(640, 340); ok(await B.until(`${st}.mode === 'pick'`), 'the signpost changes the keeper'); await at(115, 400); ok(await B.until(`${st}.mode === 'play' && ${st}.hero === 'k1'`), 'same game, new keeper');
    let kinds = '';
    for (let i = 0; i < 10; i++) {
      const a = await B.ev(`(() => { const a = ${st}.animals.find(a => !a.home); return [a.name, a.x, a.y]; })()`);
      await at(a[1], a[2] - 35); if (!await B.until(`!!${st}.carried`, 6000)) { ok(false, 'pick up ' + a[0]); break; }
      const c = await B.ev(`${st}.carried`), pens = await B.ev(`${st}.pens.map(p => [p.name, p.x + p.w / 2, p.y + p.h / 2])`), pen = pens.find(p => p[0] === c);
      if (!i) { await B.shot(path.join(dir, 'zoo-carry.png')); await at(...pens.find(p => p[0] !== c).slice(1)); await B.sleep(1500); ok(await B.ev(`${st}.carried`) === c, 'the wrong cage does not take it'); }
      await at(pen[1], pen[2]); if (!await B.until(`${st}.mode === 'ask'`, 6000)) { ok(false, 'take home ' + c); break; }
      const m = await B.ev(`${st}.quiz.math`), k = m ? 'math' : 'letter'; await B.sleep(760);
      if (!kinds.includes(k)) { kinds += k; await B.shot(path.join(dir, `zoo-ask-${k}.png`)); const w = await B.ev(`${st}.quiz.choices.findIndex(c => c !== ${st}.quiz.answer)`), b = await B.ev(`${st}.choiceBox(${w})`); await at(b.x + b.w / 2, b.y + b.h / 2); ok(await B.ev(`${st}.quiz.wrong.length`) === 1, k + ': a wrong answer fades'); await B.sleep(760); }
      const r = await B.ev(`${st}.quiz.choices.indexOf(${st}.quiz.answer)`), b = await B.ev(`${st}.choiceBox(${r})`); await at(b.x + b.w / 2, b.y + b.h / 2);
      ok(await B.ev(`!!${st}.quiz.done`), `animal ${i + 1}: right answer`); await B.until(`${st}.mode !== 'ask'`, 5000);
    }
    ok(kinds.includes('math') && kinds.includes('letter'), 'asks letters and adding');
    ok(await B.until(`${st}.mode === 'win'`), 'all ten home wins'); await B.sleep(300); await B.shot(path.join(dir, 'zoo-win.png'));
  }
};

(async () => {
  const names = which === 'all' ? Object.keys(T) : [which];
  await Promise.all(names.map(async n => {
    const B = await require('./chrome.cjs')(PORT[n]);
    try {
      await T[n](B);
      // the grown-up gate
      await B.go(`/games/${n}/`); await B.tap('[data-act=grownup]'); await B.ev(`document.querySelector('#gate-go').click()`);
      ok(await B.ev(`!!document.querySelector('#gate-a')`), n + ': the gate stays shut without the answer');
      await B.ev(`(() => { const [a, b] = document.querySelector('#gate-q').textContent.split('+').map(Number); document.querySelector('#gate-a').value = a + b; document.querySelector('#gate-go').click(); })()`);
      ok(await B.ev(`!!document.querySelector('#gu-close')`), n + ': the grown-up panel opens'); await B.shot(path.join(dir, n + '-grownup.png')); await B.ev(`document.querySelector('#gu-close').click()`);
    } catch (e) { ok(false, n + ' stopped: ' + e.message); await B.shot(path.join(dir, n + '-stopped.png')).catch(() => { }); }
    ok(!B.errs.length, n + ': page errors: ' + B.errs.join(' | ')); ok(!B.outside.length, n + ': requests to other sites: ' + B.outside.join());
    B.close();
  }));
  console.log(`${which}: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
