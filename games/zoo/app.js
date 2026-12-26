/* Zoo Keeper. Pick up the animals that got out and take them home; each one asks a letter or an adding question.
 * Touch: tap an animal, tap its cage. Keyboard: arrows and space. The keepers have no names on purpose (public repo). */
"use strict";
const W = 1280, H = 720;
const cv = document.getElementById('c'), g = cv.getContext('2d');
function fit() {
  const r = cv.parentElement.getBoundingClientRect(), s = Math.min(r.width / W, r.height / H), d = Math.min(devicePixelRatio || 1, 2);
  cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px';
  cv.width = W * s * d; cv.height = H * s * d;
  g.setTransform(s * d, 0, 0, s * d, 0, 0);
}
addEventListener('resize', fit); fit();

// ---------- sound ----------
const say = key => window.KIT.say(key);
const beep = notes => notes.forEach((f, i) => window.KIT.tone(f, 0.2, i * 0.09, 0.1, 'triangle'));

// ---------- data ----------
const ZOO = { lion:'L', monkey:'M', elephant:'E', zebra:'Z', penguin:'P', tiger:'T', bear:'B',
  frog:'F', panda:'P', snake:'S', giraffe:'G', kangaroo:'K', hippo:'H', turtle:'T' };
const CAGES = 10;
const KEEPERS = [
  { id:'k1', size:1.05, style:'mom', hair:'#f6d55c', eyes:'#1e7fe0', shirt:'#e0508a', legs:'#7b3f98' },
  { id:'k2', size:1.15, style:'dad', hair:'#f6d55c', eyes:'#1e7fe0', shirt:'#2f7fd1', legs:'#3d4a5c' },
  { id:'k3', size:0.85, style:'son', hair:'#f6d55c', eyes:'#1e7fe0', shirt:'#e8662c', legs:'#2e6b4f' },
  { id:'k4', size:0.85, style:'daughter', hair:'#f6d55c', eyes:'#1e7fe0', shirt:'#8a5cd6', legs:'#c2477f' },
  { id:'k5', size:0.85, style:'band', hair:'#7a4622', eyes:'#6b3d1e', shirt:'#17a79a', legs:'#2f6f9f' },
  { id:'k6', size:1.08, style:'crutches', hair:'#f6d55c', eyes:'#1e7fe0', shirt:'#4b62c9', legs:'#44485a' }
];

// ---------- state ----------
let mode = 'title';            // title, pick, play, ask, win
let pickI = 0, hero = KEEPERS[0], me, animals, pens, carried, home, quiz, time = 0, askedMath, confetti = [];
const keys = {};
const SIGN = { x:640, y:400 };
let swapping = false, goal = null;      // goal: where a tap sent the keeper { x, y, near, animal, then }
function atSign() { return Math.hypot(me.x - SIGN.x, me.y - SIGN.y) < 65; }

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }

function newRound() {
  const names = shuffle(Object.keys(ZOO)).slice(0, CAGES);
  pens = names.map((n, i) => ({ name:n, x:20 + (i % 5) * 252, y:i < 5 ? 8 : 532, w:232, h:180, top:i < 5, full:false }));
  const spots = shuffle([170,320,470,810,960,1110].flatMap(x => [[x, 315], [x + 20, 485]]));
  animals = shuffle(names.slice()).map((n, i) => ({ name:n, x:spots[i][0], y:spots[i][1], vx:0, vy:0, wait:Math.random() * 2, home:false }));
  me = { x:500, y:400, step:0, face:1 };
  carried = null; goal = null; home = 0; quiz = null; confetti = [];
  askedMath = Math.random() < 0.5;
  mode = 'play';
}

// ---------- actions ----------
function near(a) { return Math.hypot(a.x - me.x, a.y - me.y) < 110; }
function atPen(p) {
  return me.x > p.x - 10 && me.x < p.x + p.w + 10 && (p.top ? me.y < 330 : me.y > 440);
}
function swap() { swapping = true; mode = 'pick'; pickI = KEEPERS.indexOf(hero); beep([523, 440]); say('pick'); }
function pickUp(a) { carried = a; beep([440, 660]); say('got_' + a.name); }
function action() {
  if (carried) {
    const p = pens.find(p => p.name === carried.name);
    if (!atPen(p) && atSign()) return swap();
    if (atPen(p)) {
      p.full = true; carried.home = true; home++; beep([523, 659, 784]);
      startQuiz(carried.name); carried = null;
    } else { beep([220]); say('goto'); }
    return;
  }
  const a = animals.filter(a => !a.home && near(a)).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];
  if (a) pickUp(a);
  else if (atSign()) swap();    // an animal beside the sign is picked up first
}

function startQuiz(name) {
  askedMath = !askedMath;
  if (askedMath) {
    const a = 1 + (Math.random() * 9 | 0), b = 1 + (Math.random() * (10 - a) | 0), sum = a + b;
    const others = shuffle([1,2,3,4,5,6,7,8,9,10].filter(n => n !== sum && Math.abs(n - sum) <= 3)).slice(0, 2);
    quiz = { math:true, a, b, answer:sum, choices:[sum, ...others].sort((x, y) => x - y), ask:'add_' + a + '_' + b, yes:'yesadd_' + a + '_' + b };
  } else {
    const letter = ZOO[name];
    const others = shuffle('BEFGHKLMPSTZ'.split('').filter(l => l !== letter)).slice(0, 2);
    quiz = { math:false, name, answer:letter, choices:shuffle([letter, ...others]), ask:'let_' + name, yes:'yeslet_' + name };
  }
  Object.assign(quiz, { sel:1, wrong:[], done:0, opened:time });
  mode = 'ask';
  say(quiz.ask);
}

function moveSel(d) {
  let i = quiz.sel;
  do { i = (i + d + 3) % 3; } while (quiz.wrong.includes(i));
  quiz.sel = i; beep([330]);
}

function answer() {
  if (quiz.done || time - quiz.opened < 0.7) return;   // ignore a double press
  if (quiz.choices[quiz.sel] === quiz.answer) {
    quiz.done = time; burst(60); beep([523, 659, 784, 1047]); say(quiz.yes);
  } else {
    quiz.wrong.push(quiz.sel); beep([200, 160]); say('try');
    quiz.opened = time;
    moveSel(1);
    setTimeout(() => { if (mode === 'ask' && quiz && !quiz.done) say(quiz.ask); }, 2000);
  }
}

function burst(n) {
  const cols = ['#ff5a5f','#ffd23f','#3bceac','#4aa8ff','#b980f0'];
  for (let i = 0; i < n; i++) confetti.push({ x:Math.random() * W, y:-20 - Math.random() * 300, vy:150 + Math.random() * 220, vx:Math.random() * 80 - 40, c:cols[i % 5], r:Math.random() * 6 });
}

addEventListener('keydown', e => {
  const k = e.code === 'Space' || e.key === 'Enter' ? 'space' : e.key;
  if (!/^(space|Arrow)/.test(k)) return;
  e.preventDefault();
  keys[k] = true;
  if (e.repeat) return;
  if (mode === 'title') { mode = 'pick'; say('start'); }
  else if (mode === 'pick') {
    if (k === 'ArrowLeft' || k === 'ArrowRight') { pickI = (pickI + (k === 'ArrowLeft' ? KEEPERS.length - 1 : 1)) % KEEPERS.length; }
    if (k === 'space') {
      start(KEEPERS[pickI]);
    }
  } else if (mode === 'play') { if (k === 'space') action(); }
  else if (mode === 'ask') {
    if (quiz.done) return;
    if (k === 'ArrowLeft') moveSel(-1);
    if (k === 'ArrowRight') moveSel(1);
    if (k === 'ArrowUp') say(quiz.ask);
    if (k === 'space') answer();
  } else if (mode === 'win' && k === 'space' && time - me.wonAt > 2) { mode = 'pick'; confetti = []; say('start'); }
});
// ---------- touch ----------
const inside = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
const choiceBox = i => (quiz.math ? { x:480 + i * 193, y:300, w:165, h:180 } : { x:330 + i * 220, y:410, w:180, h:180 });
function prompt() {        // the speaker button: say what to do now
  if (mode === 'title' || mode === 'pick') say(swapping ? 'pick' : 'start');
  else if (mode === 'ask' && !quiz.done) say(quiz.ask);
  else if (mode === 'play') say(carried ? 'goto' : 'go');
}
function start(k) {
  hero = k;
  if (swapping) { swapping = false; mode = 'play'; }   // same game, new keeper
  else { newRound(); say('go'); }
}
cv.addEventListener('pointerdown', e => {
  e.preventDefault();
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
  if (mode === 'title') { mode = 'pick'; say('start'); }
  else if (mode === 'pick') { const i = Math.round((x - 115) / 210); if (i >= 0 && i < KEEPERS.length && y > 150 && y < 620) { pickI = i; beep([523]); start(KEEPERS[i]); } }
  else if (mode === 'ask') {
    if (quiz.done) return;
    const i = quiz.choices.findIndex((_, k) => inside(x, y, choiceBox(k)));
    if (i >= 0) { if (!quiz.wrong.includes(i)) { quiz.sel = i; answer(); } } else if (y < 400 || y > 595) say(quiz.ask);
  }
  else if (mode === 'win') { if (time - me.wonAt > 2) { mode = 'pick'; confetti = []; say('start'); } }
  else tapZoo(x, y);
});
function tapZoo(x, y) {
  const a = !carried && animals.filter(a => !a.home).map(a => ({ a, d:Math.hypot(a.x - x, a.y - 35 - y) })).filter(o => o.d < 75).sort((p, q) => p.d - q.d)[0];
  const p = pens.find(p => inside(x, y, p));
  if (a) goal = { animal:a.a, near:75, then:() => pickUp(a.a) };
  else if (p) goal = { x:Math.max(60, Math.min(1220, p.x + p.w / 2)), y:p.top ? 285 : 500, near:8, then:() => { if (carried) action(); } };
  else if (Math.abs(x - SIGN.x) < 60 && y > SIGN.y - 110 && y < SIGN.y + 20) goal = { x:SIGN.x, y:SIGN.y + 30, near:12, then:swap };
  else goal = { x:Math.max(60, Math.min(1220, x)), y:Math.max(280, Math.min(505, y)), near:8 };
}

addEventListener('keyup', e => { keys[e.code === 'Space' || e.key === 'Enter' ? 'space' : e.key] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

// ---------- update ----------
function update(dt) {
  time += dt;
  for (const c of confetti) { c.y += c.vy * dt; c.x += c.vx * dt; c.r += dt * 5; }
  confetti = confetti.filter(c => c.y < H + 20);
  if (mode === 'ask' && quiz.done && time - quiz.done > 3) {
    if (home === CAGES) { mode = 'win'; me.wonAt = time; burst(220); say('win'); }
    else mode = 'play';
    quiz = null;
  }
  if (mode === 'win' && confetti.length < 40) burst(60);
  if (mode !== 'play') return;

  let dx = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
  let dy = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0);
  if (dx || dy) goal = null;                  // the keys take over from a tap
  else if (goal) {
    const t = goal.animal || goal, gx = t.x - me.x, gy = t.y - me.y;
    if (Math.hypot(gx, gy) <= goal.near) { const f = goal.then; goal = null; me.step = 0; if (f) f(); if (mode !== 'play') return; }
    else { dx = gx; dy = gy; }
  }
  if (dx || dy) {
    const l = Math.hypot(dx, dy) || 1;
    me.x = Math.max(60, Math.min(1220, me.x + dx / l * (goal ? Math.min(l, 410 * dt) : 330 * dt)));
    me.y = Math.max(280, Math.min(505, me.y + dy / l * (goal ? Math.min(l, 410 * dt) : 330 * dt)));
    me.step += dt * 11;
    if (dx) me.face = dx;
  } else me.step = 0;

  for (const a of animals) {
    if (a.home || a === carried) continue;
    if (Math.hypot(a.x - me.x, a.y - me.y) < 180) continue;   // stands still so it is easy to catch
    a.wait -= dt;
    if (a.wait < 0) {
      a.wait = 1.5 + Math.random() * 2.5;
      const t = Math.random() * 6.28, s = Math.random() < 0.4 ? 0 : 40;
      a.vx = Math.cos(t) * s; a.vy = Math.sin(t) * s;
    }
    a.x = Math.max(150, Math.min(1130, a.x + a.vx * dt));
    a.y = Math.max(300, Math.min(490, a.y + a.vy * dt));
    if (Math.abs(a.x - SIGN.x) < 130) { a.x = SIGN.x + (a.x < SIGN.x ? -130 : 130); a.vx = -a.vx; }   // keep the signpost clear
  }
}

// ---------- drawing ----------
function oval(x, y, rx, ry, fill, rot = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fillStyle = fill; g.fill(); }
function box(x, y, w, h, r, fill, stroke, lw = 4) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}
function text(t, x, y, size, fill = '#2b2b2b', outline) {
  g.font = `bold ${size}px ui-rounded, "Nunito", "Trebuchet MS", system-ui, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (outline) { g.lineJoin = 'round'; g.lineWidth = size / 6; g.strokeStyle = outline; g.strokeText(t, x, y); }
  g.fillStyle = fill; g.fillText(t, x, y);
}
function emoji(e, x, y, size) {
  g.font = `${size}px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(e, x, y);
}

// (x, y) is between the feet.
function person(p, x, y, scale, step = 0, cheer = false) {
  const s = scale * p.size, hair = p.hair, shade = '#e3b83a', skin = '#ffd9b8';
  const sw = Math.sin(step) * 7;
  g.save(); g.translate(x, y); g.scale(s, s);
  oval(0, 0, 32, 10, 'rgba(0,0,0,.18)');
  if (p.style === 'mom') { box(-37, -122, 74, 74, 28, hair); }
  if (p.style === 'crutches') { box(-36, -122, 72, 62, 30, hair); }
  if (p.style === 'band') { box(-36, -121, 72, 66, 26, hair); }
  if (p.style === 'daughter') {
    for (const k of [-1, 1]) { oval(k * 40, -78, 12, 24, hair, -k * 0.35); oval(k * 33, -95, 7, 7, '#ff6fae'); }
  }
  box(-16, -30 + sw * 0.4, 13, 30 - Math.abs(sw) * 0.4, 6, p.legs);
  box(3, -30 - sw * 0.4, 13, 30 - Math.abs(sw) * 0.4, 6, p.legs);
  oval(-10, -2 + sw * 0.4, 11, 6, '#5a3b25'); oval(10, -2 - sw * 0.4, 11, 6, '#5a3b25');
  const crutches = p.style === 'crutches';
  if (crutches) for (const k of [-1, 1]) {
    const lift = k * sw * 0.7;
    g.lineCap = 'round'; g.strokeStyle = '#8f99a6'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(k * 30, -60); g.lineTo(k * 44, -6 + lift); g.moveTo(k * 31, -38); g.lineTo(k * 42, -38); g.stroke();
    box(k * 29 - 11, -68, 22, 10, 5, '#ff4fa3');        // pink top
    box(k * 44 - 7, -10 + lift, 14, 12, 4, '#ff4fa3');  // pink bottom
  }
  g.strokeStyle = skin; g.lineWidth = 11; g.lineCap = 'round';
  g.beginPath();
  for (const k of [-1, 1]) { g.moveTo(k * 20, -52); g.lineTo(k * (crutches ? 37 : cheer ? 40 : 32), crutches ? -38 : cheer ? -82 : -30 + k * sw); }
  g.stroke();
  if (p.style === 'mom' || p.style === 'daughter' || p.style === 'band') {
    g.beginPath(); g.moveTo(-16, -62); g.lineTo(16, -62); g.lineTo(30, -22); g.lineTo(-30, -22); g.closePath();
    g.fillStyle = p.shirt; g.fill();
  } else box(-23, -62, 46, 38, 12, p.shirt);
  oval(0, -88, 31, 30, skin);
  if (p.style === 'band') {
    g.beginPath(); g.ellipse(0, -96, 33, 27, 0, Math.PI, 0); g.quadraticCurveTo(0, -112, -33, -96); g.fillStyle = hair; g.fill();
    g.beginPath(); g.arc(0, -90, 31, Math.PI * 1.18, Math.PI * 1.82); g.strokeStyle = '#ff5a5f'; g.lineWidth = 7; g.stroke();
  } else if (p.style === 'crutches') {
    g.beginPath(); g.ellipse(0, -96, 33, 26, 0, Math.PI, 0); g.quadraticCurveTo(-6, -102, -33, -96); g.fillStyle = hair; g.fill();
  } else if (p.style === 'mom') {
    g.beginPath(); g.ellipse(0, -97, 34, 25, 0, Math.PI, 0); g.quadraticCurveTo(8, -104, -34, -97); g.fillStyle = hair; g.fill();
  } else if (p.style === 'daughter') {
    g.beginPath(); g.ellipse(0, -96, 33, 26, 0, Math.PI, 0); g.quadraticCurveTo(0, -108, -33, -96); g.fillStyle = hair; g.fill();
  } else if (p.style === 'dad') {
    g.beginPath(); g.ellipse(0, -99, 32, 21, 0, Math.PI, 0); g.quadraticCurveTo(0, -112, -32, -99); g.fillStyle = hair; g.fill();
    g.beginPath(); g.ellipse(0, -74, 17, 11, 0, 0, Math.PI); g.fillStyle = shade; g.fill();   // beard
  } else {
    g.beginPath(); g.moveTo(-33, -95);
    for (const [px, py] of [[-30,-122],[-18,-114],[-8,-130],[4,-117],[16,-129],[22,-113],[34,-118],[32,-95],[10,-105],[-12,-101]]) g.lineTo(px, py);
    g.closePath(); g.fillStyle = hair; g.fill();
  }
  for (const k of [-1, 1]) {
    oval(k * 11, -88, 7, 8, '#fff'); oval(k * 11, -87, 5, 6, p.eyes); oval(k * 11, -87, 2.2, 3, '#14202e');
    oval(k * 11 + 2, -90, 1.8, 1.8, '#fff'); oval(k * 20, -78, 5, 3, 'rgba(240,100,110,.4)');
  }
  g.beginPath(); g.arc(0, -78, 8, 0.25, Math.PI - 0.25); g.strokeStyle = '#a83b3b'; g.lineWidth = 3; g.stroke();
  g.restore();
}

function ground() {
  g.fillStyle = '#8fd06a'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#7fc25b';
  for (let i = 0; i < 90; i++) { const x = (i * 197) % W, y = (i * 113) % H; g.fillRect(x, y, 4, 12); g.fillRect(x + 8, y + 3, 4, 9); }
  box(20, 235, 1240, 255, 90, '#ead29b');
}

function pen(p) {
  const want = carried && carried.name === p.name;
  if (want) {
    g.save(); g.shadowColor = '#fff36b'; g.shadowBlur = 25 + Math.sin(time * 6) * 15;
    box(p.x, p.y, p.w, p.h, 18, '#fff7a8'); g.restore();
  } else box(p.x, p.y, p.w, p.h, 18, '#c9e69a');
  if (p.full) critter(g, p.name, p.x + p.w / 2 + 14, p.y + (p.top ? 148 : 170) + Math.sin(time * 3 + p.x) * 3, 1.05);
  g.strokeStyle = '#9a6633'; g.lineWidth = 8; g.lineCap = 'round';
  box(p.x, p.y, p.w, p.h, 18, null, '#9a6633', 9);
  if (p.full) {     // bars across a closed cage
    g.lineWidth = 6; g.strokeStyle = 'rgba(120,80,40,.75)';
    for (let x = p.x + 36; x < p.x + p.w; x += 53) { g.beginPath(); g.moveTo(x, p.y + 6); g.lineTo(x, p.y + p.h - 6); g.stroke(); }
  }
  // picture sign, so no reading is needed
  const sx = p.x + 8, sy = p.top ? p.y + p.h - 72 : p.y + 12;
  box(sx, sy, 76, 60, 10, '#fff', '#9a6633', 5);
  critter(g, p.name, sx + 38, sy + 54, 0.4);
  if (want) emoji(p.top ? '⬆️' : '⬇️', p.x + p.w / 2, (p.top ? p.y + p.h + 45 : p.y - 45) + Math.sin(time * 7) * 10, 64);
}

function stars() {
  for (let i = 0; i < CAGES; i++) { g.globalAlpha = i < home ? 1 : 0.25; emoji('⭐', 460 + i * 40, 215, 30); }
  g.globalAlpha = 1;
}

function signpost() {
  const { x, y } = SIGN;
  oval(x, y + 4, 40, 11, 'rgba(0,0,0,.18)');
  box(x - 6, y - 40, 12, 44, 4, '#9a6633');
  box(x - 48, y - 96, 96, 62, 12, atSign() ? '#ffe36e' : '#fff', '#9a6633', 6);
  emoji('🔄', x, y - 63, 42);
}

function drawZoo() {
  ground(); pens.forEach(pen); stars();
  const others = KEEPERS.filter(f => f !== hero);
  const spots = [[44, 305], [44, 405], [44, 505], [1236, 350], [1236, 475]];
  others.forEach((f, i) => person(f, spots[i][0], spots[i][1], 0.62, 0, mode !== 'play'));

  const things = animals.filter(a => !a.home && a !== carried).map(a => ({ y:a.y, draw() {
    oval(a.x, a.y + 4, 36, 11, 'rgba(0,0,0,.18)');
    if (!carried && near(a)) { g.beginPath(); g.ellipse(a.x, a.y, 55, 20, 0, 0, 7); g.strokeStyle = '#fff'; g.lineWidth = 6; g.stroke(); }
    critter(g, a.name, a.x, a.y + Math.sin(time * 4 + a.x) * 2, 0.85);
  } }));
  things.push({ y:me.y, draw() {
    person(hero, me.x, me.y, 1, me.step, !!carried);
    if (carried) critter(g, carried.name, me.x, me.y - 125 * hero.size, 0.7);
  } });
  things.push({ y:SIGN.y - 20, draw:signpost });
  things.sort((a, b) => a.y - b.y).forEach(t => t.draw());
}

function drawQuiz() {
  g.fillStyle = 'rgba(20,40,20,.55)'; g.fillRect(0, 0, W, H);
  box(190, 60, 900, 600, 40, '#fffdf2', '#f0a830', 12);
  if (quiz.math) {
    text(`${quiz.a} + ${quiz.b} = ?`, 640, 128, 76);
    for (let i = 0; i < 10; i++) {       // left column first, top to bottom
      const x = 260 + (i / 5 | 0) * 80, y = 190 + (i % 5) * 80;
      box(x, y, 80, 80, 0, '#fff', '#444', 4);
      if (i < quiz.a + quiz.b) emoji(i < quiz.a ? '🍎' : '🍏', x + 40, y + 43, 54);
    }
  } else {
    critter(g, quiz.name, 640, 280, 1.5);
    // the word appears only after the answer, so it can't be copied
    text(quiz.done ? quiz.name.toUpperCase() : '? ' + '_ '.repeat(quiz.name.length - 1), 640, 330, 62, quiz.done ? '#1f8a3b' : '#777');
  }
  quiz.choices.forEach((c, i) => {
    const x = quiz.math ? 480 + i * 193 : 330 + i * 220, w = quiz.math ? 165 : 180, on = quiz.sel === i, right = quiz.done && c === quiz.answer, out = quiz.wrong.includes(i);
    const lift = on && !quiz.done ? Math.sin(time * 6) * 5 : 0;
    g.globalAlpha = out ? 0.25 : 1;
    box(x, 410 + lift - (quiz.math ? 110 : 0), w, 180, 30, right ? '#9be37f' : on ? '#ffe36e' : '#e8f0ff', right ? '#1f8a3b' : on ? '#e07b00' : '#8aa0c8', on ? 12 : 5);
    text(String(c), x + w / 2, 505 + lift - (quiz.math ? 110 : 0), 100);
    g.globalAlpha = 1;
  });
  const hx = quiz.math ? 746 : 640;
  if (quiz.done) emoji('⭐ ⭐ ⭐', hx, 625, 50);
  else emoji('🔊', hx, 625, 44);
}

function playMark(x, y, r) { g.beginPath(); g.moveTo(x - r * 0.7, y - r); g.lineTo(x + r, y); g.lineTo(x - r * 0.7, y + r); g.closePath(); g.fillStyle = '#1f8a3b'; g.strokeStyle = '#1f8a3b'; g.lineJoin = 'round'; g.lineWidth = 10; g.fill(); g.stroke(); }

function draw() {
  if (mode === 'title') {
    ground();
    ['lion','elephant','giraffe','zebra','penguin','monkey'].forEach((n, i) => critter(g, n, 215 + i * 170, 395 + Math.sin(time * 4 + i) * 10, 1.25));
    box(410, 480, 460, 110, 55, '#ffe36e', '#e07b00', 8);
    playMark(640, 535, 34);
  } else if (mode === 'pick') {
    ground();
    ['lion','frog','zebra','turtle'].forEach((n, i) => critter(g, n, 370 + i * 180, 150 + Math.sin(time * 4 + i) * 6, 0.9));
    KEEPERS.forEach((f, i) => {
      const x = 115 + i * 210, on = i === pickI;
      box(x - 100, 190, 200, 390, 30, on ? '#fff2a8' : '#fffdf2', on ? '#e07b00' : '#9a6633', on ? 14 : 5);
      person(f, x, 465 + (on ? Math.sin(time * 6) * 6 : 0), 1.4, 0, on);
    });
  } else {
    drawZoo();
    if (mode === 'ask') drawQuiz();
    if (mode === 'win') {
      box(240, 245, 800, 235, 40, 'rgba(255,253,242,.95)', '#f0a830', 10);
      emoji('⭐ 🎉 ⭐', 640, 320, 86);
      playMark(640, 420, 30);
    }
  }
  for (const c of confetti) { g.save(); g.translate(c.x, c.y); g.rotate(c.r); g.fillStyle = c.c; g.fillRect(-7, -4, 14, 8); g.restore(); }
}

let last = 0;
function loop(t) {
  update(Math.min(0.05, (t - last) / 1000 || 0)); last = t;
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// test hook
window.__zoo = { get state() { return { hero:hero.id, mode, home, carried:carried && carried.name, quiz, me, animals, pens, SIGN, choiceBox }; } };

// top bar: all games, hear it again, grown-ups
const K = window.KIT;
document.getElementById('bar').innerHTML = K.hubBtn + '<span class="right">' + K.btn('say', 'speaker', 'Hear it again') + '<button class="gear" data-act="grownup" aria-label="Grown-ups">' + K.icon('gear') + '</button></span>';
document.getElementById('app').className = 'screen';
K.onTap(act => {
  if (act === 'say') prompt();
  if (act === 'grownup') K.grownup({ title:'Zoo Keeper', note:'Tap an animal and the keeper walks over and picks it up; tap its cage to take it home. Each animal then asks a question: the letter it starts with, or adding up to 10 on a ten frame. The signpost in the middle changes the keeper. On a computer the arrow keys and space bar work too. Nothing is saved.', reset() { mode = 'title'; swapping = false; } }, () => {});
});
fit();
