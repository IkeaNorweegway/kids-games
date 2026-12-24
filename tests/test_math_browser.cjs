// Headless Chrome check of Count It!: node tests/test_math_browser.cjs [screenshot-dir]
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
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : f.endsWith('.html') ? 'text/html' : f.endsWith('.svg') ? 'image/svg+xml' : 'application/octet-stream' }); r.end(d); } });
});

(async () => {
  await new Promise(r => server.listen(0, r));
  const port = server.address().port;
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'cichrome-'));
  const chrome = spawn('google-chrome', ['--headless=new', '--remote-debugging-port=9334', '--no-sandbox', '--disable-gpu', '--user-data-dir=' + prof, '--window-size=1024,768', 'about:blank'], { stdio: 'ignore', detached: true, env: chromeEnv(prof) });
  tidyOnExit(chrome, prof);
  killChrome = () => tidy(chrome, prof);
  let targets;
  for (let i = 0; i < 50; i++) { try { targets = await (await fetch('http://127.0.0.1:9334/json')).json(); if (targets.length) break; } catch (e) { /* wait */ } await sleep(200); }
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
  const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await send('Runtime.enable'); await send('Page.enable');
  await size(1024, 768);
  await send('Page.navigate', { url: `http://127.0.0.1:${port}/games/math/index.html` });
  await sleep(800);
  await ev(`localStorage.clear(); CI.app.S.speech = true; true`);

  const click = sel => ev(`(()=>{const b=document.querySelector(${JSON.stringify(sel)}); if(!b) return false; b.dispatchEvent(new MouseEvent('click',{bubbles:true})); return true})()`);
  const noWords = async where => { const t = await ev(`(()=>{const a=document.querySelector('#app').cloneNode(true);return a.innerText})()`); ok(t.replace(/[\d\s+−×÷=?]/g, '') === '', 'no words on the ' + where + ' screen: ' + JSON.stringify(t.trim().slice(0, 60))); };
  const fits = async where => {
    const r = JSON.parse(await ev(`JSON.stringify({sh:document.documentElement.scrollHeight,ih:innerHeight,sw:document.documentElement.scrollWidth,iw:innerWidth,ans:(document.querySelector('#answer')||{getBoundingClientRect:()=>({bottom:0})}).getBoundingClientRect().bottom,small:[...document.querySelectorAll('#app button')].filter(b=>{const r=b.getBoundingClientRect();return r.width&&(r.width<44||r.height<44)}).length,clipped:[...document.querySelectorAll('.card,.mat')].map(e=>e.getBoundingClientRect().height).filter(h=>h<120).length})`));
    ok(r.sh <= r.ih && r.sw <= r.iw, `${where}: no scrolling (${r.sw}x${r.sh} in ${r.iw}x${r.ih})`);
    ok(r.ans <= r.ih, `${where}: answer bar on screen`);
    ok(r.small === 0, `${where}: every button at least 44px (${r.small} small)`);
    ok(r.clipped === 0, `${where}: card and mat have room`);
  };
  const mouse = (type, x, y) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'pen' });
  async function traceStroke(poly, rc) {
    const dense = [];
    for (let i = 1; i < poly.length; i++) for (let t = 0; t < 1; t += 0.25) dense.push({ x: poly[i - 1].x + (poly[i].x - poly[i - 1].x) * t, y: poly[i - 1].y + (poly[i].y - poly[i - 1].y) * t });
    dense.push(poly[poly.length - 1]);
    await mouse('mousePressed', rc.left + dense[0].x, rc.top + dense[0].y);
    for (const p of dense) await mouse('mouseMoved', rc.left + p.x, rc.top + p.y);
    await mouse('mouseReleased', rc.left + dense[dense.length - 1].x, rc.top + dense[dense.length - 1].y);
    await sleep(30);
  }
  const Qs = async () => JSON.parse(await ev(`JSON.stringify((()=>{const Q=CI.app.Q,R=CI.app.R;return Q?{type:Q.q.type,level:Q.q.level,answer:Q.q.answer,phase:Q.phase,attempts:Q.attempts,i:R?R.i:null,n:R?R.qs.length:null,tiles:Q.showTiles,q:Q.q}:null})())`));
  async function waitPhase(p, ms) { for (let t = 0; t < (ms || 8000); t += 100) { const q = await Qs(); if (q && q.phase === p) return true; await sleep(100); } return false; }
  async function writeAnswer() {
    ok(await waitPhase('write'), 'writing starts after the answer');
    await sleep(100);
    const rc = JSON.parse(await ev(`JSON.stringify(document.querySelector('#cv').getBoundingClientRect())`));
    const items = JSON.parse(await ev(`JSON.stringify(CI.app.W.items.map(i=>i.px))`));
    for (const strokes of items) for (const st of strokes) await traceStroke(st, rc);
    ok(await ev(`!CI.app.W || CI.app.W.done`), 'tracing every digit finishes the writing');
  }
  async function answerRight(q) { await ev(`CI.app.answer({result:'right'})`); }

  // ── home ──
  ok(await ev(`!!document.querySelector('.bigplay')`), 'home shows the big play button');
  ok(await ev(`document.querySelectorAll('.kind').length`) === 5, 'home shows the five kinds');
  await noWords('home'); await fits('home'); await shot('ci-home');

  // ── a full mixed round ──
  await click('.bigplay'); await sleep(200);
  let q = await Qs();
  ok(q && q.n === 5 && q.i === 0, 'play starts a round of five');
  ok(await ev(`CI.app.spoken.at(-1)`) === q.q.say, 'the question is read aloud');
  ok(await ev(`!!document.querySelector('#mic')`) && !q.tiles, 'answer by speaking: the mic shows, number buttons wait');
  const typesSeen = new Set();
  for (let k = 0; k < 5; k++) {
    q = await Qs();
    typesSeen.add(q.type);
    await noWords('play (' + q.type + ')'); await fits('play ' + q.type + ' 1024x768');
    // the mat works for each kind
    if (q.type === 'add' || q.type === 'sub') {
      await click('[data-act="add-r"]'); await click('[data-act="add-r"]'); await click('[data-act="add-b"]');
      ok(await ev(`CI.app.Q.mat.cells.filter(Boolean).length`) === 3, 'ten frame: + adds counters');
      ok(await ev(`CI.app.spoken.at(-1)`) === '3', 'ten frame: the count is said');
      await click('[data-act="take"]'); ok(await ev(`CI.app.Q.mat.cells.filter(Boolean).length`) === 2, 'ten frame: − takes one away');
      await click('#matsvg [data-cell="7"]'); ok(await ev(`CI.app.Q.mat.cells[7]`) !== null, 'ten frame: tap a box to fill it');
      ok(await ev(`(()=>{const v=document.querySelector('#matsvg svg').viewBox.baseVal;return v.height/v.width*(CI.app.Q.mat.frames)})()`) > 1, 'ten frame is two columns of five (tall)');
    } else if (q.type === 'mul') {
      await click('[data-act="add-g"]'); await click('[data-act="add-g"]');
      ok(await ev(`CI.app.Q.mat.plates.length`) === 2, 'groups: add another group');
      await click('#matsvg [data-dot="1:0"]'); ok(await ev(`CI.app.spoken.at(-1)`) === '1', 'groups: tap to count');
      await click('[data-act="take-g"]'); ok(await ev(`CI.app.Q.mat.plates.length`) === 1, 'groups: take a group away');
    } else if (q.type === 'div') {
      await click('#matsvg [data-plate="0"]'); await click('#matsvg [data-plate="1"]');
      ok(await ev(`CI.app.Q.mat.plates[0]===1&&CI.app.Q.mat.plates[1]===1&&CI.app.Q.mat.pile===CI.app.Q.q.total-2`), 'sharing: tap a friend to give one cookie');
      await click('#matsvg [data-back="0"]'); ok(await ev(`CI.app.Q.mat.plates[0]`) === 0, 'sharing: tap a cookie to take it back');
      // drag: real pointer moves, pile -> friend 1, friend 1 -> friend 0, friend 0 -> back to the pile
      const at = async sel => JSON.parse(await ev(`(()=>{const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return JSON.stringify({x:r.left+r.width/2,y:r.top+r.height/2})})()`));
      const dragTo = async (a, b) => {
        await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: a.x, y: a.y, button: 'left', buttons: 1, clickCount: 1 });
        for (let s2 = 1; s2 <= 8; s2++) await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: a.x + (b.x - a.x) * s2 / 8, y: a.y + (b.y - a.y) * s2 / 8, button: 'left', buttons: 1 });
        await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: b.x, y: b.y, button: 'left', buttons: 0, clickCount: 1 });
        await sleep(60);
      };
      const st = () => ev(`JSON.stringify([CI.app.Q.mat.pile,...CI.app.Q.mat.plates])`);
      const before = JSON.parse(await st());
      await dragTo(await at('#matsvg .grab[data-pile]'), await at('#matsvg .plate[data-pl="1"]'));
      let now = JSON.parse(await st());
      ok(now[0] === before[0] - 1 && now[2] === before[2] + 1 && now[1] === before[1], 'sharing: drag a cookie from the pile onto a friend\'s plate ' + JSON.stringify([before, now]));
      ok(await ev(`CI.app.spoken.at(-1)`) === String(now[2]), 'sharing: the plate\'s count is said after a drop');
      ok(await ev(`!document.querySelector('#held')`), 'sharing: the held cookie is gone after the drop');
      await dragTo(await at('#matsvg [data-back="1"]'), await at('#matsvg .plate[data-pl="0"]'));
      now = JSON.parse(await st()); ok(now[1] === before[1] + 1 && now[2] === before[2], 'sharing: drag a cookie from one plate to another');
      await dragTo(await at('#matsvg [data-back="0"]'), await at('#matsvg .pilezone'));
      now = JSON.parse(await st()); ok(now[0] === before[0] && now[1] === before[1], 'sharing: drag a cookie back to the pile');
      await dragTo(await at('#matsvg .grab[data-pile]'), { x: 2, y: 2 });
      now = JSON.parse(await st()); ok(JSON.stringify(now) === JSON.stringify(before), 'sharing: let go outside the mat and the cookie goes home');
    } else if (q.type === 'frac') {
      await click('#matsvg [data-piece="0"]'); ok(await ev(`CI.app.Q.mat.shaded.size`) === 1, 'fractions: tap a piece to colour it');
      ok(await ev(`document.querySelectorAll('#matsvg .piece.ref.on').length`) === q.q.num, 'fractions: the top shows the amount to match');
    }
    await click('[data-act="crayon"]'); ok(await ev(`document.querySelector('#mat').classList.contains('drawing')`), 'crayon turns on');
    await click('[data-act="crayon"]');
    await shot(`ci-${q.type}-1024`);
    if (k === 0) {
      // not heard: number buttons appear as a back-up
      await ev(`CI.app.answer({result:'unheard'})`); await sleep(50);
      ok(await ev(`document.querySelectorAll('.ntile').length`) === q.q.max + 1, 'not heard: number buttons appear');
      await fits('play with number buttons');
      const wrong = q.answer === 0 ? 1 : 0;
      await click(`.ntile[data-n="${wrong}"]`);
      q = await Qs(); ok(q.attempts === 1 && q.phase === 'ask', 'a wrong answer gives another go');
      ok(await ev(`document.querySelector('#qbox').textContent`) === String(wrong), 'the heard number is shown, softly');
      await click(`.ntile[data-n="${q.answer}"]`);
    } else if (k === 1) {
      // two misses: the app counts it out on the card
      await ev(`CI.app.answer({result:'wrong',heard:${q.answer + 1}})`); await ev(`CI.app.answer({result:'wrong',heard:${q.answer + 1}})`);
      ok((await Qs()).phase === 'model', 'two misses: show me');
      await sleep(1600);
      ok(await ev(`document.querySelectorAll('#model .cnt').length`) === q.answer, 'show me counts exactly the answer (' + q.type + ')');
      ok(await ev(`document.querySelectorAll('#model .cnt.lit').length`) >= 1, 'show me lights them up one by one');
      await shot(`ci-showme-${q.type}`);
    } else await answerRight(q);
    await waitPhase('write');
    ok(await ev(`document.querySelector('#qbox').textContent`) === String(q.answer), 'the answer goes in the box');
    const guide = await ev(`CI.app.W.inst[0].guideLevel`);
    ok(guide === 2, 'first time writing a number: full dots (' + guide + ')');
    await fits('writing ' + q.type); await noWords('writing');
    if (k === 0) await shot('ci-writing-1024');
    await writeAnswer();
    await sleep(1200);
  }
  ok(typesSeen.size === 5, 'a round of five covers every kind: ' + [...typesSeen]);
  ok(await ev(`!!document.querySelector('#win')`), 'round ends with the stars');
  const saved = JSON.parse(await ev(`localStorage.getItem('countit-v1')`));
  ok(saved.stars >= 5, 'stars saved: ' + saved.stars);
  ok(Object.values(saved.writes).reduce((a, b) => a + b, 0) >= 5, 'writing practice is counted per number');
  await shot('ci-win');

  // ── writing help fades with practice ──
  await ev(`CI.app.save.writes = {"0":0,"1":3,"2":6,"3":9,"4":9,"5":9,"6":9,"7":9,"8":9,"9":9}; true`);
  await click('[data-act="home"]'); await sleep(100);
  await click('.kind.k-div'); await sleep(200);
  q = await Qs(); ok(q.type === 'div', 'a kind tile starts a round of that kind');
  await answerRight(q); await waitPhase('write');
  const g = await ev(`CI.app.W.inst[0].guideLevel`), d = String(q.answer)[0];
  const want = { 0: 2, 1: 1, 2: 0.5 }[d] ?? 0;
  ok(g === want, `digit ${d} written before gets guide ${want} (got ${g})`);
  await shot('ci-writing-faded');

  // ── portrait iPad ──
  await size(820, 1180); await click('[data-act="home"]'); await sleep(150);
  await fits('home portrait');
  for (const t of ['add', 'mul', 'div', 'frac', 'sub']) {
    await click(`.kind.k-${t}`); await sleep(250);
    await fits(`play ${t} 820x1180`); await shot(`ci-${t}-portrait`);
    if (t === 'frac') { await answerRight(); await waitPhase('write'); await sleep(100); await fits('writing portrait'); await shot('ci-writing-portrait'); }
    await click('[data-act="home"]'); await sleep(100);
  }
  // levels: level 4 adding uses two frames
  await size(1024, 768);
  await ev(`CI.app.save.levels.add={level:4,streak:0,miss:0}; true`);
  await click('.kind.k-add'); await sleep(200);
  ok(await ev(`(()=>{const s=document.querySelector('#model svg');return s.querySelectorAll('rect.fr').length})()`) === 2, 'adding to 20 shows two ten frames');
  await fits('two frames'); await shot('ci-add-l4');
  await ev(`CI.app.save.levels.mul={level:3,streak:0,miss:0}; true`);
  await click('[data-act="home"]'); await click('.kind.k-mul'); await sleep(200);
  ok(await ev(`document.querySelectorAll('#model .plate.empty').length`) === (await Qs()).q.g - 1, 'groups level 3: one group shown, the rest are empty plates');
  await shot('ci-mul-l3');

  // ── grown-up gate ──
  await click('[data-act="home"]'); await sleep(100);
  await click('[data-act="grownup"]');
  ok(await ev(`!document.querySelector('#grownup').hidden && document.querySelector('#gu-body').hidden`), 'grown-up panel is gated');
  await ev(`document.querySelector('#gate-a').value=document.querySelector('#grownup').dataset.sum; document.querySelector('#gate-go').click(); true`);
  ok(await ev(`!document.querySelector('#gu-body').hidden`), 'gate opens with the sum');
  await shot('ci-grownup');

  ok(errs.length === 0, 'no page errors: ' + errs.join(' | '));
  console.log(`${pass} passed, ${fail} failed. Screenshots in ${shotDir}`);
  ws.close(); killChrome(); server.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('CRASH', e); killChrome(); process.exit(1); });
