// Headless Chrome check of the handwriting app: node tests/test_browser.cjs [screenshot-dir]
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
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'hwchrome-'));
  const chrome = spawn('google-chrome', ['--headless=new', '--remote-debugging-port=9333', '--no-sandbox', '--disable-gpu', '--user-data-dir=' + prof, '--window-size=1024,768', 'about:blank'], { stdio: 'ignore', detached: true, env: chromeEnv(prof) });
  tidyOnExit(chrome, prof);
  killChrome = () => tidy(chrome, prof);
  let targets;
  for (let i = 0; i < 50; i++) { try { targets = await (await fetch('http://127.0.0.1:9333/json')).json(); if (targets.length) break; } catch (e) { /* wait */ } await sleep(200); }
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

  const rect = async () => JSON.parse(await ev(`JSON.stringify(document.querySelector('#cv').getBoundingClientRect())`));
  const mouse = (type, x, y, extra) => send('Input.dispatchMouseEvent', Object.assign({ type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'pen' }, extra || {}));
  async function traceStroke(poly, rc, opt) {
    opt = opt || {};
    const pts = opt.reverse ? poly.slice().reverse() : poly;
    const dense = [];
    for (let i = 1; i < pts.length; i++) for (let t = 0; t < 1; t += 0.25) dense.push({ x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t + (opt.dx || 0), y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * t + (opt.dy || 0) });
    dense.push({ x: pts[pts.length - 1].x + (opt.dx || 0), y: pts[pts.length - 1].y + (opt.dy || 0) });
    await mouse('mousePressed', rc.left + dense[0].x, rc.top + dense[0].y);
    for (const p of dense) await mouse('mouseMoved', rc.left + p.x, rc.top + p.y);
    await mouse('mouseReleased', rc.left + dense[dense.length - 1].x, rc.top + dense[dense.length - 1].y);
    await sleep(40);
  }
  const state = async () => JSON.parse(await ev(`JSON.stringify((()=>{const P=HW.app.P;return P?{cursor:P.cursor,strokeIdx:P.strokeIdx,n:P.flat.length,done:P.done,H:P.H,page:P.page,lines:P.lay.lines.length,stars:P.inst.map(s=>s.stars),fails:P.inst.map(s=>s.fails)}:null})())`));
  const px = async (i, si) => JSON.parse(await ev(`JSON.stringify(HW.app.P.flat[${i}].px[${si}])`));

  const noWords = async where => { const t = await ev(`(()=>{const a=document.querySelector('#app').cloneNode(true);a.querySelectorAll('textarea,.pill').forEach(e=>e.remove());return a.innerText})()`); ok(t.replace(/[\d\s]/g, '') === '', 'no words on the ' + where + ' screen: ' + JSON.stringify(t.trim().slice(0, 60))); };
  ok(await ev(`!!document.querySelector('.bigplay')`), 'home screen shows the big play button');
  await noWords('home');
  await shot('01-home');
  await ev(`HW.app.go('free')`); await sleep(80); await noWords('pick a letter'); await shot('01b-free');
  await ev(`HW.app.go('sentence')`); await sleep(80); await noWords('sentence'); await shot('01c-sentence');
  await ev(`HW.app.go('home')`); await sleep(80);
  await ev(`document.querySelector('[data-act=map]').click()`); await sleep(100);
  ok(await ev(`document.querySelectorAll('.lesson').length`) === 61, 'map lists 61 lessons');
  ok(await ev(`document.querySelectorAll('.lesson:not(.locked)').length`) === 1, 'only the first lesson is open');
  await noWords('map');
  await shot('02-map');

  // Level 1 shapes: trace the first copy (line), perfectly, with the pencil
  await ev(`HW.app.startLesson('L1-shapes')`); await sleep(150);
  let rc = await rect(); let st = await state();
  ok(st && st.n === 8 * 3, 'shapes lesson has 8 rows x 3 copies: ' + (st && st.n));
  ok(await ev(`!!HW.app.demo`), 'a new letter starts with a demonstration');
  await noWords('tracing');
  await shot('03-shapes-start');
  // wrong: start far from the dot -> rejected, cursor stays
  let g = await px(0, 0);
  await traceStroke(g, rc, { dx: 120, dy: 20 });
  st = await state(); ok(st.cursor === 0 && st.fails[0] === 1, 'off-line stroke rejected');
  ok(await ev(`!!HW.app.demo`), 'a rejected stroke replays the demonstration');
  // wrong direction
  await traceStroke(g, rc, { reverse: true });
  st = await state(); ok(st.cursor === 0 && st.fails[0] === 2, 'backwards stroke rejected');
  await shot('04-after-oops');
  // right
  await traceStroke(g, rc);
  st = await state(); ok(st.cursor === 1 && st.stars[0] >= 1, 'good stroke accepted, moved to next copy: ' + JSON.stringify(st));
  // palm rejection: a touch pointer after the pen is ignored
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: rc.left + 100, y: rc.top + 100 }] });
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  st = await state(); ok(st.cursor === 1, 'palm touch ignored after pencil');

  // a multi-stroke letter: cross has 2 strokes
  for (let i = 1; i < 24; i++) {   // finish through the 8 shapes by tracing each exactly
    st = await state(); if (st.cursor >= 24) break;
    const it = JSON.parse(await ev(`JSON.stringify(HW.app.P.flat[HW.app.P.cursor].px.length)`));
    const cur = st.cursor; rc = await rect();
    for (let s = 0; s < it; s++) { const gg = await px(cur, s); await traceStroke(gg, rc); }
    const after = await state();
    ok(after.cursor === cur + 1 || after.done, 'copy ' + cur + ' advanced');
    if (after.page !== st.page) rc = await rect();
  }
  await sleep(1000);
  st = await state(); ok(st.done, 'lesson reaches the end');
  ok(await ev(`!!document.querySelector('#win .bigstars')`), 'win dialog appears');
  await shot('05-win');
  ok(await ev(`document.querySelector('#win').innerText.trim()`) === '', 'win dialog has no words');
  const stars = await ev(`HW.app.save.stars['L1-shapes']`); ok(stars === 3, 'perfect tracing earns 3 stars, got ' + stars);
  ok(await ev(`HW.app.save.stars['L1-shapes']>=1 && JSON.parse(localStorage.getItem('writeit-v1')).stars['L1-shapes']>=1`), 'stars are saved');
  await ev(`document.querySelector('#win [data-act=map]').click()`); await sleep(100);
  ok(await ev(`document.querySelectorAll('.lesson:not(.locked)').length`) === 2, 'finishing a lesson opens the next');

  // the big play button continues to the next lesson with no grown-up help
  await ev(`HW.app.go('home')`); await sleep(80);
  await ev(`document.querySelector('.bigplay').click()`); await sleep(150);
  ok(await ev(`HW.app.P && HW.app.P.spec.lessonId`) === 'L1-cap1', 'play goes straight to the next lesson');

  // sentence mode at a small size, tracing a whole sentence
  await ev(`HW.app.go('sentence')`); await sleep(100);
  await ev(`(()=>{const t=document.querySelector('#txt');t.value='The big cat sat.';t.dispatchEvent(new Event('input'))})()`);
  await ev(`HW.app.draft.level=4; document.querySelector('[data-act=trace]').click()`); await sleep(200);
  st = await state(); ok(st.n === 13, 'sentence has 13 glyphs: ' + st.n);
  await shot('06-sentence');
  rc = await rect();
  for (let n = 0; n < 13; n++) {
    st = await state(); if (st.done) break;
    const cur = st.cursor, cnt = JSON.parse(await ev(`JSON.stringify(HW.app.P.flat[${cur}].px.length)`));
    for (let s = 0; s < cnt; s++) { const gg = await px(cur, s); await traceStroke(gg, rc); }
  }
  await sleep(900);
  st = await state(); ok(st.done && st.stars.every(x => x >= 2), 'whole sentence traced with 2+ stars each: ' + JSON.stringify(st.stars));
  await shot('07-sentence-done');

  // layout at a phone-ish/other iPad size and a long sentence that needs pages
  await ev(`document.querySelector('#win [data-act=sentence]').click()`); await sleep(100);
  await ev(`(()=>{const t=document.querySelector('#txt');t.value='My name is Sam and I like to play outside with my dog every day after school.';t.dispatchEvent(new Event('input'))})()`);
  await ev(`HW.app.draft.level=3; document.querySelector('[data-act=trace]').click()`); await sleep(200);
  st = await state(); ok(st.lines >= 3 && st.H === 100, 'long sentence wraps onto several lines at level 3 (lines ' + st.lines + ', H ' + st.H + ')');
  await send('Emulation.setDeviceMetricsOverride', { width: 820, height: 1180, deviceScaleFactor: 2, mobile: false }); await sleep(300);
  st = await state(); ok(st && st.n > 0, 'still running after rotating to portrait');
  await shot('08-portrait');
  await send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 768, deviceScaleFactor: 2, mobile: false }); await sleep(200);

  // tiny level fits
  await ev(`HW.app.startLesson('L1-cap1')`); await sleep(100);
  await shot('09-giant-L');
  // grown-up gate
  await ev(`document.querySelector('[data-act=grownup]') ? 1 : HW.app.go('home')`); await sleep(100);
  await ev(`document.querySelector('[data-act=grownup]').click()`); await sleep(100);
  await ev(`document.querySelector('#gate-a').value='1'; document.querySelector('#gate-go').click()`);
  ok(await ev(`document.querySelector('#gu-body').hidden`), 'wrong grown-up answer keeps settings closed');
  await ev(`document.querySelector('#gate-a').value=document.querySelector('#grownup').dataset.sum; document.querySelector('#gate-go').click()`);
  ok(!(await ev(`document.querySelector('#gu-body').hidden`)), 'right answer opens settings');
  await shot('10-grownup');

  ok(errs.length === 0, 'no console errors: ' + errs.join(' | '));
  console.log(`pass ${pass}  fail ${fail}`);
  ws.close(); killChrome(); server.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('CRASH', e); killChrome(); process.exit(2); });
