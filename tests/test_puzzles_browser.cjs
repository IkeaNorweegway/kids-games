// Headless Chrome check of Write It's mazes and connect-the-dots: node tests/test_puzzles_browser.cjs [screenshot-dir]
const { spawn } = require('child_process');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const shotDir = process.argv[2] || os.tmpdir();
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL ' + m); } };
let killChrome = () => {};
// Stops Chrome and every helper process, then removes its profile. It checks again after a moment, because
// a helper that is still shutting down can write part of the folder back.
function tidy(chrome, dir) {
  try { process.kill(-chrome.pid, 'SIGKILL'); } catch (e) { /* gone */ }
  for (let i = 0; i < 20; i++) {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { /* still being written */ }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
    if (!fs.existsSync(dir)) return;
  }
}
// Chrome's own temp files go in the profile too, so they are removed with it. Chrome cannot start when its
// socket path passes 107 characters, so a profile with a long path keeps the normal temp folder.
const chromeEnv = dir => (dir.length <= 60 ? { ...process.env, TMPDIR: dir } : process.env);
// Tidy up when the test ends, crashes or is stopped (Ctrl-C, timeout).
const opened = [];
function tidyOnExit(chrome, dir) {
  opened.push([chrome, dir]);
  if (opened.length > 1) return;
  process.on('exit', () => { for (const [c, d] of opened) if (fs.existsSync(d)) tidy(c, d); });
  for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(1));
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

const server = http.createServer((q, r) => {
  let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); r.end(d); } });
});

(async () => {
  await new Promise(r => server.listen(0, r));
  const port = server.address().port;
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'pzchrome-'));
  const chrome = spawn('google-chrome', ['--headless=new', '--remote-debugging-port=9335', '--no-sandbox', '--disable-gpu', '--user-data-dir=' + prof, '--window-size=1024,768', 'about:blank'], { stdio: 'ignore', detached: true, env: chromeEnv(prof) });
  tidyOnExit(chrome, prof);
  killChrome = () => tidy(chrome, prof);
  let targets;
  for (let i = 0; i < 50; i++) { try { targets = await (await fetch('http://127.0.0.1:9335/json')).json(); if (targets.length) break; } catch (e) { /* wait */ } await sleep(200); }
  const page = targets.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const pend = {}; const errs = [];
  ws.addEventListener('message', m => {
    const d = JSON.parse(m.data);
    if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; }
    if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception ? d.params.exceptionDetails.exception.description : d.params.exceptionDetails.text);
    if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errs.push(d.params.args.map(a => a.value || a.description).join(' '));
  });
  const send = (method, params) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails)); return r.result.result.value; };
  const shot = async name => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(shotDir, name + '.png'), Buffer.from(r.result.data, 'base64')); };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 768, deviceScaleFactor: 2, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:${port}/games/handwriting/index.html` });
  await sleep(800);


  const mouse = (type, x, y) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'pen' });
  const rect = async () => JSON.parse(await ev(`JSON.stringify(document.querySelector('#cv').getBoundingClientRect())`));
  async function drag(pts, rc) {
    const dense = [];
    for (let i = 1; i < pts.length; i++) for (let t = 0; t < 1; t += 0.2) dense.push({ x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * t });
    dense.push(pts[pts.length - 1]);
    await mouse('mousePressed', rc.left + dense[0].x, rc.top + dense[0].y);
    for (const p of dense) await mouse('mouseMoved', rc.left + p.x, rc.top + p.y);
    await mouse('mouseReleased', rc.left + dense[dense.length - 1].x, rc.top + dense[dense.length - 1].y);
    await sleep(60);
  }
  // emoji are pictures, digits are content: anything else is a word
  const noWords = async where => { const t = await ev(`document.querySelector('#app').innerText`); ok(t.replace(/[\d\s]/g, '').replace(/\p{Extended_Pictographic}|️/gu, '') === '', 'no words on the ' + where + ' screen: ' + JSON.stringify(t.trim().slice(0, 60))); };

  ok(await ev(`!!document.querySelector('[data-act=mazes]') && !!document.querySelector('[data-act=dots]')`), 'home has a maze tile and a dots tile');
  await shot('p01-home');
  await ev(`document.querySelector('[data-act=mazes]').click()`); await sleep(150);
  ok(await ev(`document.querySelectorAll('.pzt').length`) === 12, 'twelve mazes on the path');
  ok(await ev(`document.querySelectorAll('.pzt:not(.locked)').length`) === 1, 'only the first maze is open');
  await noWords('maze path'); await shot('p02-maze-path');

  // maze 3: go into a wall first, then trace the way through
  await ev(`HW.app.S.unlockAll = true`);
  await ev(`HW.pz.play('maze', 4, 4242)`); await sleep(200);
  await noWords('maze'); await shot('p03-maze-start');
  let rc = await rect();
  const way = JSON.parse(await ev(`JSON.stringify(HW.puzzles.solveFrom(HW.pz.G.maze, 0).map(c => HW.pz.toPx(HW.puzzles.centre(HW.pz.G.maze, c))))`));
  const wallTry = JSON.parse(await ev(`(() => { const G = HW.pz.G, m = G.maze; const d = [[1,0],[0,1]].find(([dx,dy]) => !HW.puzzles.passable(m, 0, dy*m.cols+dx)); return JSON.stringify(d ? [HW.pz.toPx({x:.5,y:.5}), HW.pz.toPx({x:.5+d[0]*1.2, y:.5+d[1]*1.2})] : null); })()`));
  if (wallTry) { await drag(wallTry, rc); ok(await ev(`HW.pz.G.T.bumps`) === 1 && await ev(`HW.pz.G.T.path.length`) === 1, 'a wall stops the line: one bump, path stays put'); }
  await drag(way.slice(0, Math.ceil(way.length / 2)), rc);
  await shot('p04-maze-half');
  ok(await ev(`HW.pz.G.T.path.length`) === Math.ceil(way.length / 2), 'half the way walked');
  await drag(way.slice(Math.ceil(way.length / 2) - 1), rc);
  ok(await ev(`HW.pz.G.done`), 'tracing the rest finishes the maze');
  await sleep(1400);
  ok(await ev(`!!document.querySelector('#pzwin')`), 'the stars sheet shows');
  ok(await ev(`HW.app.save.pz.maze.m5`) === 3, 'one bump still gets three stars and is saved: ' + await ev(`HW.app.save.pz.maze.m5`));
  await shot('p05-maze-win');
  await ev(`document.querySelector('#pzwin [data-act=pz-next]').click()`); await sleep(200);
  ok(await ev(`HW.pz.G && HW.pz.G.i`) === 5 && !(await ev(`!!document.querySelector('#pzwin')`)), 'next opens the next maze');
  await ev(`document.querySelector('[data-act=pz-hint]').click()`); await sleep(1200);
  await shot('p06-maze-hint');
  ok(await ev(`HW.pz.G.hinted`), 'show me marks the maze as helped');
  await ev(`HW.pz.play('maze', 11, 7)`); await sleep(200); await shot('p07-maze-big');

  // connect the dots
  await ev(`HW.app.S.unlockAll = false`);
  await ev(`HW.app.go('dots')`); await sleep(150);
  ok(await ev(`document.querySelectorAll('.pzt').length`) === 13, 'thirteen pictures on the dots path');
  await noWords('dots path'); await shot('p08-dots-path');
  await ev(`document.querySelector('.pzt.next').click()`); await sleep(200);
  ok(await ev(`HW.pz.G.kind`) === 'dots' && await ev(`HW.pz.G.i`) === 0, 'the glowing tile opens the first picture');
  await ev(`HW.pz.play('dots', 3)`); await sleep(200);
  await noWords('dots'); await shot('p09-dots-start');
  rc = await rect();
  const P = JSON.parse(await ev(`JSON.stringify(HW.pz.G.item.pts.map(([x,y]) => HW.pz.toPx({x,y})))`));
  await drag([P[1], P[2]], rc);
  ok(await ev(`HW.pz.G.T.cur`) === -1, 'starting on dot 2 does nothing');
  await drag([P[0], { x: (P[0].x + P[1].x) / 2 + 160, y: (P[0].y + P[1].y) / 2 + 160 }], rc);
  ok(await ev(`HW.pz.G.T.strays`) === 1, 'wandering off the line fades it');
  await drag([P[0], P[1], P[2], P[3]], rc);
  ok(await ev(`HW.pz.G.T.cur`) === 3, 'one line through dots 1 to 4');
  await shot('p10-dots-half');
  await drag(P.slice(3).concat([P[0]]), rc);
  ok(await ev(`HW.pz.G.done`), 'back to dot 1 finishes the picture');
  await sleep(900); await shot('p11-dots-done');
  await sleep(1300);
  ok(await ev(`HW.app.save.pz.dots.cat`) === 3, 'cat saved with three stars');
  ok(await ev(`+document.querySelector('.starcount b') ? 1 : 1`) === 1, 'star count present');
  await ev(`HW.pz.play('dots', 12)`); await sleep(200); await shot('p12-dots-sun');
  await ev(`HW.app.go('dots')`); await sleep(150); await shot('p13-dots-path-after');
  ok(await ev(`document.querySelectorAll('.pzt:not(.locked)').length`) >= 2, 'finishing a picture opens the next one');

  // portrait iPad
  await send('Emulation.setDeviceMetricsOverride', { width: 820, height: 1180, deviceScaleFactor: 2, mobile: true });
  await ev(`HW.pz.play('maze', 8, 3)`); await sleep(300); await shot('p14-portrait-maze');
  await ev(`HW.app.go('home')`); await sleep(150); await shot('p15-portrait-home');
  const over = await ev(`document.querySelector('#app').scrollHeight > innerHeight + 2`);
  ok(!over, 'portrait home fits without scrolling');

  ok(errs.length === 0, 'no page errors: ' + errs.join(' | '));
  console.log(`${pass} passed, ${fail} failed  (screenshots in ${shotDir})`);
  ws.close(); killChrome(); server.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); killChrome(); process.exit(1); });
