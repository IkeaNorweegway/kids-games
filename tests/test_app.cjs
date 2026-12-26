// The one app: every game is on the home page, in the offline list, and leads back home. node tests/test_app.cjs [screenshot-dir]
const fs = require('fs'), path = require('path'), os = require('os'), root = path.join(__dirname, '..'), dir = process.argv[2] || os.tmpdir();
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL ' + m); } };
const games = fs.readdirSync(path.join(root, 'games')).filter(g => fs.existsSync(path.join(root, 'games', g, 'index.html')));
const FILES = new Function('self', fs.readFileSync(path.join(root, 'sw.js'), 'utf8') + ';return FILES;')({ addEventListener() { } });
FILES.forEach(f => ok(fs.existsSync(path.join(root, f)), 'offline list: missing file ' + f));
const text = f => fs.readFileSync(path.join(root, f), 'utf8');
games.forEach(g => {
  const html = text(`games/${g}/index.html`);
  [...html.matchAll(/(?:src|href)="([^"#]+)"/g)].map(m => path.normalize(`games/${g}/` + m[1])).forEach(f => ok(FILES.includes(f), `${g}: ${f} is not in the offline list`));
  ok(html.includes('href="../../manifest.webmanifest"'), g + ': installs as the one app');
});
// this repo is public: zoo keepers go by k1 to k6, never by a name
ok([...text('games/zoo/app.js').matchAll(/id:\s*'([^']+)',\s*size:/g)].map(m => m[1]).join() === 'k1,k2,k3,k4,k5,k6', 'zoo keepers have no names');

(async () => {
  const B = await require('./chrome.cjs')(9346);
  await B.go('/');
  ok((await B.ev(`[...document.querySelectorAll('.tile')].map(a => a.getAttribute('href'))`)).sort().join() === games.map(g => `games/${g}/`).sort().join(), 'one tile per game');
  for (const [n, w, h] of [['land', 1024, 768], ['port', 820, 1180], ['book', 1366, 657]]) {
    await B.size(w, h); await B.sleep(150); await B.shot(path.join(dir, `app-home-${n}.png`));
    ok(await B.ev(`document.documentElement.scrollHeight <= innerHeight + 1`), `home fits without scrolling (${n}): ${await B.ev(`document.documentElement.scrollHeight + ' of ' + innerHeight`)}`);
  }
  await B.size(1024, 768);
  ok(await B.until(`navigator.serviceWorker.ready.then(r => !!r.active)`, 15000), 'offline cache is ready'); await B.until(`!!navigator.serviceWorker.controller`);
  B.server.close(); B.server.closeAllConnections();      // the network is gone
  for (const g of games) {
    await B.go('/'); await B.tap(`.tile[href="games/${g}/"]`);
    ok(await B.until(`location.pathname === '/games/${g}/' && document.readyState === 'complete' && !!document.querySelector('#app a[href="../../"]')`), `${g}: opens offline, with a way home`);
    await B.sleep(200); if (g === 'handwriting' || g === 'math') await B.shot(path.join(dir, `app-${g}.png`));
    await B.tap('#app a[href="../../"]'); ok(await B.until(`location.pathname === '/' && !!document.querySelector('.tile')`), `${g}: the way home works offline`);
  }
  ok(!B.errs.filter(e => !/sw\.js|ERR_/.test(e)).length, 'page errors: ' + B.errs.join(' | ')); ok(!B.outside.length, 'requests to other sites');
  B.close(); console.log(`app: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
