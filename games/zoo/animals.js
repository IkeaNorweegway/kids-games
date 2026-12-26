"use strict";
// Full-body animals. critter(ctx, name, x, y, scale): (x, y) is where the feet touch the ground.
(function () {
  let g;
  function oval(x, y, rx, ry, fill, rot = 0, line) {
    g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fillStyle = fill; g.fill();
    if (line) { g.strokeStyle = line; g.lineWidth = 2.5; g.stroke(); }
  }
  function stroke(pts, color, width) {          // pts: [x0,y0, cx,cy, x,y, ...] as curves
    g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (let i = 2; i + 3 < pts.length; i += 4) g.quadraticCurveTo(pts[i], pts[i+1], pts[i+2], pts[i+3]);
    g.strokeStyle = color; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
  }
  function tri(a, b, c, d, e, f, fill) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.lineTo(e, f); g.closePath(); g.fillStyle = fill; g.fill(); }
  function eyes(x, y, gap, r = 4.5) {
    for (const k of [-1, 1]) { oval(x + k * gap, y, r, r * 1.15, '#1d1d1d'); oval(x + k * gap + r * 0.35, y - r * 0.45, r * 0.38, r * 0.38, '#fff'); }
  }
  function smile(x, y, r = 6) { g.beginPath(); g.arc(x, y, r, 0.3, Math.PI - 0.3); g.strokeStyle = '#3a2a2a'; g.lineWidth = 2.2; g.lineCap = 'round'; g.stroke(); }
  function legs(color, hoof, h = 24, line) {
    for (const x of [-38, -22, 2, 18]) {
      g.beginPath(); g.roundRect(x, -h, 12, h, 5); g.fillStyle = color; g.fill();
      if (line) { g.strokeStyle = line; g.lineWidth = 2; g.stroke(); }
      if (hoof) { g.beginPath(); g.roundRect(x, -7, 12, 7, 3); g.fillStyle = hoof; g.fill(); }
    }
  }
  const body = (fill, line, y = -36, rx = 40, ry = 23) => oval(-8, y, rx, ry, fill, 0, line);

  const DRAW = {
    lion() {
      stroke([-44,-42, -70,-40, -62,-66], '#e0a645', 7); oval(-62, -69, 8, 10, '#8a4b1f');
      legs('#e8b050', '#c98f38'); body('#f0bc5a');
      for (let i = 0; i < 12; i++) oval(27 + Math.cos(i * 0.524) * 25, -55 + Math.sin(i * 0.524) * 25, 11, 11, '#a85a24');
      for (const k of [-1, 1]) oval(27 + k * 17, -75, 7, 7, '#f0bc5a');
      oval(27, -54, 23, 23, '#f8cd75'); oval(27, -45, 12, 9, '#fff0cf'); eyes(27, -59, 9); oval(27, -50, 4.5, 3.5, '#6b3a1e'); smile(27, -48);
    },
    tiger() {
      stroke([-44,-42, -72,-38, -64,-70], '#f58a1f', 9); stroke([-66,-60, -68,-66, -64,-70], '#2b1d14', 9);
      legs('#f58a1f', '#fff3dd'); body('#f99a2c');
      for (const x of [-32, -16, 0]) { tri(x - 5, -58, x + 5, -58, x, -36, '#2b1d14'); tri(x - 3, -14, x + 5, -14, x + 1, -26, '#2b1d14'); }
      for (const k of [-1, 1]) { oval(28 + k * 18, -76, 9, 9, '#f99a2c'); oval(28 + k * 18, -76, 4, 4, '#2b1d14'); }
      oval(28, -56, 25, 23, '#ffa63d'); oval(28, -46, 15, 11, '#fff3dd');
      tri(23, -79, 33, -79, 28, -67, '#2b1d14'); for (const k of [-1, 1]) { tri(28 + k * 25, -60, 28 + k * 25, -52, 28 + k * 14, -55, '#2b1d14'); }
      eyes(28, -60, 9); oval(28, -50, 4.5, 3.5, '#d4546a'); smile(28, -47);
    },
    bear() {
      oval(-50, -42, 7, 7, '#8a5a34'); legs('#8a5a34', '#6b4226', 26); body('#9c6a3f', null, -38, 40, 26);
      for (const k of [-1, 1]) { oval(26 + k * 19, -78, 10, 10, '#9c6a3f'); oval(26 + k * 19, -78, 5, 5, '#e0b184'); }
      oval(26, -58, 25, 23, '#ab7648'); oval(26, -49, 13, 10, '#ead0ac'); eyes(26, -63, 9); oval(26, -53, 5, 4, '#2b1d14'); smile(26, -50);
    },
    panda() {
      oval(-50, -40, 8, 8, '#fff', 0, '#999'); legs('#262626', null, 26); body('#fff', '#999', -38, 40, 26); oval(2, -38, 11, 25, '#262626');
      for (const k of [-1, 1]) oval(27 + k * 20, -79, 11, 11, '#262626');
      oval(27, -58, 26, 24, '#fff', 0, '#999'); for (const k of [-1, 1]) oval(27 + k * 10, -61, 8, 10, '#262626', k * 0.6);
      for (const k of [-1, 1]) { oval(27 + k * 9, -62, 3.5, 4, '#fff'); oval(27 + k * 9, -61.5, 2.2, 2.6, '#111'); }
      oval(27, -50, 5, 3.5, '#262626'); smile(27, -47);
    },
    elephant() {
      stroke([-46,-48, -62,-40, -60,-22], '#8e9cb0', 5);
      legs('#98a6ba', '#c9d2df', 28); body('#a8b6ca', null, -46, 42, 30);
      for (const k of [-1, 1]) { oval(28 + k * 30, -62, 19, 25, '#98a6ba', k * 0.3); oval(28 + k * 31, -62, 11, 16, '#e7b6c2', k * 0.3); }
      oval(28, -66, 26, 25, '#b3c0d3');
      stroke([28,-56, 28,-24, 44,-22, 52,-23, 52,-34], '#b3c0d3', 14);
      for (const k of [-1, 1]) stroke([28 + k * 11,-50, 28 + k * 17,-40, 28 + k * 21,-45], '#fffdf0', 6);
      eyes(28, -70, 11);
    },
    giraffe() {
      stroke([-44,-48, -58,-42, -56,-26], '#d99a30', 5); oval(-56, -23, 5, 8, '#7a4a1e');
      legs('#f7c948', '#7a4a1e', 38); body('#f7c948', null, -48, 37, 20);
      stroke([12,-52, 26,-80, 30,-102], '#f7c948', 20);
      for (const [x, y, r] of [[-30,-54,8],[-12,-42,9],[3,-56,7],[-24,-35,5],[18,-66,6],[26,-84,5]]) oval(x, y, r, r * 0.85, '#b8702a');
      for (const k of [-1, 1]) { stroke([31 + k * 8,-118, 31 + k * 9,-126, 31 + k * 10,-134], '#d99a30', 4); oval(31 + k * 10, -135, 4.5, 4.5, '#7a4a1e'); oval(31 + k * 22, -113, 10, 5, '#f7c948', k * 0.4); }
      oval(31, -107, 18, 18, '#fad766'); oval(31, -97, 13, 10, '#ffe9b0'); eyes(31, -112, 8, 4); oval(27, -99, 1.8, 2.2, '#7a4a1e'); oval(35, -99, 1.8, 2.2, '#7a4a1e'); smile(31, -95, 5);
    },
    zebra() {
      stroke([-45,-44, -60,-38, -58,-22], '#333', 5); oval(-58, -19, 5, 9, '#222');
      legs('#fff', '#333', 30, '#888'); body('#fff', '#888', -40, 39, 22);
      for (const x of [-36, -22, -8, 6]) stroke([x,-60, x + 9,-40, x,-21], '#262626', 5);
      stroke([8,-48, 22,-68, 24,-82], '#fff', 22); stroke([8,-62, 10,-80, 22,-96], '#262626', 8);
      for (const k of [-1, 1]) { oval(29 + k * 13, -92, 5, 11, '#fff', k * 0.4, '#888'); }
      oval(29, -70, 18, 23, '#fff', 0, '#888'); for (const y of [-88, -81]) stroke([22,y, 29,y + 4, 36,y], '#262626', 3.5);
      oval(29, -56, 14, 11, '#4a4a4a'); eyes(29, -73, 8, 4); oval(25, -57, 2, 2.5, '#111'); oval(33, -57, 2, 2.5, '#111'); smile(29, -54, 5);
    },
    hippo() {
      oval(-52, -42, 5, 9, '#8d7ba8'); legs('#9a88b5', '#c9bcdc', 22); body('#a893c4', null, -36, 44, 27);
      for (const k of [-1, 1]) { oval(24 + k * 19, -76, 8, 9, '#a893c4'); oval(24 + k * 19, -76, 4, 5, '#e7a9c2'); }
      oval(24, -60, 24, 20, '#b29ecd'); oval(24, -42, 31, 18, '#c3b0dc');
      for (const k of [-1, 1]) { oval(24 + k * 12, -50, 3.5, 4, '#6d5a88'); oval(24 + k * 12, -30, 3.5, 5, '#fff'); }
      eyes(24, -66, 10); smile(24, -45, 14);
    },
    monkey() {
      stroke([-12,-24, -58,-14, -52,-52, -47,-72, -32,-60], '#8a5330', 7);
      for (const k of [-1, 1]) { stroke([k * 10,-24, k * 22,-18, k * 18,-3], '#8a5330', 11); oval(k * 22, -3, 10, 5, '#e8b98c'); }
      oval(0, -36, 19, 23, '#9c6038'); oval(0, -33, 11, 15, '#e8b98c');
      for (const k of [-1, 1]) { stroke([k * 14,-46, k * 34,-40, k * 32,-18], '#8a5330', 9); oval(k * 32, -17, 6, 6, '#e8b98c'); }
      for (const k of [-1, 1]) { oval(k * 24, -69, 10, 11, '#9c6038'); oval(k * 24, -69, 6, 7, '#e8b98c'); }
      oval(0, -70, 24, 23, '#9c6038'); for (const k of [-1, 1]) oval(k * 8, -73, 11, 12, '#f0c9a0'); oval(0, -61, 17, 12, '#f0c9a0');
      eyes(0, -73, 8); oval(-3, -64, 1.6, 1.6, '#5a3320'); oval(3, -64, 1.6, 1.6, '#5a3320'); smile(0, -61, 9);
    },
    penguin() {
      for (const k of [-1, 1]) { oval(k * 13, -4, 13, 6, '#f79a1e'); oval(k * 29, -40, 8, 24, '#2b3445', k * -0.5); }
      oval(0, -45, 30, 42, '#2b3445'); oval(0, -37, 21, 31, '#fff');
      for (const k of [-1, 1]) oval(k * 9, -66, 11, 12, '#fff');
      eyes(0, -66, 9); tri(-8, -57, 8, -57, 0, -47, '#f79a1e');
    },
    kangaroo() {
      stroke([-14,-26, -48,-6, -64,-8], '#c07a42', 14);
      oval(-9, -30, 20, 23, '#c07a42'); oval(8, -5, 24, 7, '#a8652f'); oval(-18, -5, 20, 7, '#a8652f');
      oval(2, -42, 21, 31, '#cf8a4e', 0.2); oval(8, -36, 13, 20, '#f0cfa4'); stroke([-2,-33, 9,-24, 20,-33], '#a8652f', 3);
      stroke([8,-56, 22,-48, 26,-38], '#c07a42', 8); stroke([-8,-56, -2,-44, 8,-42], '#c07a42', 8);
      for (const k of [-1, 1]) { oval(10 + k * 12, -105, 7, 19, '#cf8a4e', k * 0.3); oval(10 + k * 12, -105, 3.5, 12, '#f0b9b0', k * 0.3); }
      oval(10, -79, 18, 19, '#d6935a'); oval(10, -70, 11, 9, '#f0cfa4'); eyes(10, -83, 8, 4); oval(10, -73, 4, 3, '#4a2b18'); smile(10, -70, 4);
    },
    frog() {
      for (const k of [-1, 1]) { oval(k * 32, -18, 17, 14, '#4cae3d', k * 0.5); oval(k * 40, -4, 15, 6, '#3d9631'); }
      oval(0, -32, 32, 29, '#5ec24a'); oval(0, -22, 20, 17, '#d8f2a8');
      for (const k of [-1, 1]) { stroke([k * 13,-28, k * 18,-16, k * 14,-5], '#4cae3d', 8); oval(k * 15, -4, 10, 5, '#3d9631'); }
      for (const k of [-1, 1]) { oval(k * 17, -62, 13, 13, '#5ec24a'); oval(k * 17, -63, 9, 9, '#fff'); }
      eyes(0, -62, 17, 5); smile(0, -49, 17);
    },
    snake() {
      oval(-4, -14, 48, 15, '#52b84a', 0, '#2f7d2c'); oval(-6, -28, 36, 13, '#62c957', 0, '#2f7d2c'); oval(-6, -40, 24, 11, '#52b84a', 0, '#2f7d2c');
      stroke([38,-14, 56,-12, 62,-28], '#52b84a', 9);
      for (const [x, y] of [[-34,-14],[-12,-9],[12,-12],[-20,-29],[6,-27],[-8,-41]]) oval(x, y, 5, 4, '#f5d84a');
      stroke([8,-40, 30,-52, 20,-70], '#62c957', 17);
      stroke([22,-65, 22,-56, 22,-53], '#e8405a', 3); stroke([22,-53, 19,-51, 17,-47], '#e8405a', 2.5); stroke([22,-53, 25,-51, 27,-47], '#e8405a', 2.5);
      oval(21, -77, 19, 15, '#72d466', 0, '#2f7d2c'); eyes(21, -81, 8); smile(21, -76, 7);
    },
    turtle() {
      for (const x of [-38, -18, 6, 20]) { g.beginPath(); g.roundRect(x, -18, 14, 18, 6); g.fillStyle = '#8fce5a'; g.fill(); }
      tri(-44, -22, -44, -12, -58, -15, '#8fce5a');
      g.beginPath(); g.ellipse(-8, -18, 42, 40, 0, Math.PI, 0); g.closePath(); g.fillStyle = '#3f8a4a'; g.fill();
      for (const [x, y, r] of [[-8,-42,12],[-30,-30,8],[14,-30,8]]) oval(x, y, r, r * 0.85, '#79b85a', 0, '#2c6636');
      g.beginPath(); g.roundRect(-50, -23, 84, 9, 4); g.fillStyle = '#c9a24a'; g.fill();
      oval(38, -34, 19, 18, '#9fdc68'); eyes(38, -39, 8, 4); smile(38, -31, 7);
    }
  };

  window.critter = function (ctx, name, x, y, s = 1) {
    g = ctx; g.save(); g.translate(x, y); g.scale(s, s); DRAW[name](); g.restore();
  };
})();
