// Shared by the newer browser tests: a small web server and headless Chrome.
const { spawn } = require('child_process');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const root = path.join(__dirname, '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TYPE = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

module.exports = async function open(port) {
  const server = http.createServer((q, r) => {
    let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); r.end(d); } });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'kgchrome-'));
  // Chrome cannot start when its socket path is too long, so only a short profile path doubles as its temp folder
  const env = prof.length <= 60 ? { ...process.env, TMPDIR: prof } : process.env;
  const chrome = spawn('google-chrome', ['--headless=new', '--remote-debugging-port=' + port, '--no-sandbox', '--disable-gpu', '--mute-audio', '--user-data-dir=' + prof, 'about:blank'], { stdio: 'ignore', detached: true, env });
  let closed = false;
  const close = () => {
    if (closed) return; closed = true; server.close();
    try { process.kill(-chrome.pid, 'SIGKILL'); } catch (e) { /* gone */ }
    for (let i = 0; i < 20 && fs.existsSync(prof); i++) { try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) { /* still being written */ } Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100); }
  };
  process.on('exit', close); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(1));
  let page;
  for (let i = 0; i < 75 && !page; i++) { try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'); } catch (e) { /* wait */ } await sleep(200); }
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const pend = {}, errs = [], outside = [];
  const send = (method, params) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  ws.addEventListener('message', m => {
    const d = JSON.parse(m.data);
    if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; }
    if (d.method === 'Runtime.exceptionThrown') errs.push((d.params.exceptionDetails.exception || {}).description || d.params.exceptionDetails.text);
    if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errs.push(d.params.args.map(a => a.value || a.description).join(' '));
    if (d.method === 'Network.requestWillBeSent' && /^http/.test(d.params.request.url) && !d.params.request.url.startsWith(base)) outside.push(d.params.request.url);
    if (d.method === 'Network.responseReceived' && d.params.response.status >= 400) errs.push(d.params.response.status + ' ' + d.params.response.url);
  });
  const ev = async x => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(x + '\n' + JSON.stringify(r.result.exceptionDetails.exception || r.result.exceptionDetails)); return r.result.result.value; };
  const until = async (x, ms) => { for (let t = 0; t < (ms || 8000); t += 50) { if (await ev(x)) return true; await sleep(50); } return false; };
  const mouse = (type, x, y) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
  const tapAt = async (x, y) => { await mouse('mousePressed', x, y); await mouse('mouseReleased', x, y); };
  const mid = async sel => JSON.parse(await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('missing ' + ${JSON.stringify(sel)}); const r = e.getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`));
  const tap = async sel => tapAt(...await mid(sel));
  const drag = async (a, b) => { const p = await mid(a), q = await mid(b); await mouse('mousePressed', ...p); for (let i = 1; i <= 6; i++) await mouse('mouseMoved', p[0] + (q[0] - p[0]) * i / 6, p[1] + (q[1] - p[1]) * i / 6); await mouse('mouseReleased', ...q); };
  const size = (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  const go = async p => { await send('Page.navigate', { url: base + p }); await sleep(150); await until(`document.readyState === 'complete'`); await sleep(100); };
  const shot = async f => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(f, Buffer.from(r.result.data, 'base64')); };
  await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable'); await size(1024, 768);
  return { base, send, ev, until, tap, tapAt, mid, drag, size, go, shot, errs, outside, sleep, close, server };
};
