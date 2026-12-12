/* Copied from games/handwriting/core.js (Write It) so this game stays self-contained. Keep the two in step. */
/* Grading and layout, no DOM. Browser: window.HW.core.  Node: require('./core.js').  Tested in tests/test_core.cjs. */
(function (root) {
  'use strict';

  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // distance from point p to the segment ab
  function distSeg(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const l2 = dx * dx + dy * dy;
    if (l2 === 0) return dist(p, a);
    let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  }
  function distPoly(p, poly) {
    if (poly.length === 1) return dist(p, poly[0]);
    let best = Infinity;
    for (let i = 1; i < poly.length; i++) best = Math.min(best, distSeg(p, poly[i - 1], poly[i]));
    return best;
  }
  function polyLen(poly) {
    let l = 0;
    for (let i = 1; i < poly.length; i++) l += dist(poly[i - 1], poly[i]);
    return l;
  }
  // evenly spaced points along a polyline (always includes both ends)
  function resample(poly, step) {
    if (poly.length < 2) return poly.slice();
    const total = polyLen(poly);
    if (total === 0) return [poly[0]];
    const n = Math.max(1, Math.round(total / step));
    const out = [poly[0]];
    let seg = 1, segStart = 0;
    for (let k = 1; k < n; k++) {
      const target = total * k / n;
      while (seg < poly.length - 1 && segStart + dist(poly[seg - 1], poly[seg]) < target) {
        segStart += dist(poly[seg - 1], poly[seg]);
        seg++;
      }
      const a = poly[seg - 1], b = poly[seg];
      const l = dist(a, b) || 1;
      const t = (target - segStart) / l;
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
    out.push(poly[poly.length - 1]);
    return out;
  }
  // point at arclength s along a polyline
  function pointAt(poly, s) {
    let acc = 0;
    for (let i = 1; i < poly.length; i++) {
      const l = dist(poly[i - 1], poly[i]);
      if (acc + l >= s) {
        const t = l ? (s - acc) / l : 0;
        return { x: poly[i - 1].x + (poly[i].x - poly[i - 1].x) * t, y: poly[i - 1].y + (poly[i].y - poly[i - 1].y) * t };
      }
      acc += l;
    }
    return poly[poly.length - 1];
  }

  // How wide a band counts as "on the line" for a given letter height, difficulty and input device.
  const DIFFICULTY = { easy: { frac: 0.13, min: 8 }, normal: { frac: 0.10, min: 6 }, strict: { frac: 0.075, min: 5 } };
  function tolerance(H, difficulty, pointerType) {
    const d = DIFFICULTY[difficulty] || DIFFICULTY.normal;
    return Math.max(d.min + (pointerType === 'pen' ? 0 : 4), d.frac * H);
  }

  /* Grade one drawn stroke against one guide stroke. Both are arrays of {x, y} in pixels.
   * Returns { accepted, score (0..1), coverage, precision, reason } where reason is
   * null | 'start' | 'direction' | 'short' | 'wobbly' | 'tiny'. */
  function gradeStroke(ink, guide, tol) {
    const gLen = polyLen(guide);
    const isDot = gLen < tol * 1.5;
    if (!ink || ink.length < (isDot ? 1 : 2)) return { accepted: false, score: 0, coverage: 0, precision: 0, reason: 'tiny' };
    const iLen = polyLen(ink);
    const gs = resample(guide, Math.max(2, tol * 0.5));
    const is = ink.length < 2 ? ink.slice() : resample(ink, Math.max(2, tol * 0.4));

    if (isDot) {
      const c = { x: (guide[0].x + guide[guide.length - 1].x) / 2, y: (guide[0].y + guide[guide.length - 1].y) / 2 };
      const d = Math.max(...is.map(p => dist(p, c)));
      const ok = d <= tol * 2.2;
      return { accepted: ok, score: ok ? Math.max(0.6, 1 - d / (tol * 2.2) * 0.25) : 0.2, coverage: ok ? 1 : 0, precision: ok ? 1 : 0, reason: ok ? null : 'start' };
    }
    if (iLen < Math.min(gLen * 0.3, tol * 2)) return { accepted: false, score: 0, coverage: 0, precision: 0, reason: 'tiny' };

    // coverage: how much of the guide has ink near it
    let near = 0;
    gs.forEach(g => { if (distPoly(g, ink) <= tol * 1.15) near++; });
    const coverage = near / gs.length;
    // precision: how much of the ink stays near the guide
    let within = 0, soft = 0;
    is.forEach(p => {
      const d = distPoly(p, guide);
      if (d <= tol * 1.6) within++;
      soft += Math.max(0, 1 - Math.pow(d / (tol * 1.6), 2));
    });
    const precision = within / is.length;
    const precScore = soft / is.length;

    const startOk = dist(ink[0], guide[0]) <= tol * 2.4;
    // direction: walk along the ink and see whether the nearest point on the guide moves forward or backward
    let fwd = 0, bwd = 0, prev = null;
    const cum = [0];
    for (let i = 1; i < gs.length; i++) cum.push(cum[i - 1] + dist(gs[i - 1], gs[i]));
    is.forEach(p => {
      let bi = 0, bd = Infinity;
      for (let i = 0; i < gs.length; i++) { const d = dist(p, gs[i]); if (d < bd) { bd = d; bi = i; } }
      const sPos = cum[bi];
      if (prev !== null) {
        const dl = sPos - prev;
        if (Math.abs(dl) < gLen * 0.5) { if (dl > 0) fwd += dl; else bwd -= dl; }
      }
      prev = sPos;
    });
    const headingOk = fwd + bwd > 0 && bwd <= 0.25 * (fwd + bwd);
    // progress: follow the guide in order. The guide point we are "at" can only move forward (or back a hair),
    // so a loop that crosses itself cannot be skipped and half a letter cannot count as a whole one.
    let at = 0, bestStart = Infinity;
    const startWin = Math.ceil(gs.length * 0.15);
    for (let i = 0; i <= startWin && i < gs.length; i++) { const d = dist(is[0], gs[i]); if (d < bestStart) { bestStart = d; at = i; } }
    const win = Math.max(3, Math.ceil(gs.length * 0.25));
    is.forEach(p => {
      let bi = -1, bd = Infinity;
      for (let i = Math.max(0, at - 2); i <= Math.min(gs.length - 1, at + win); i++) { const d = dist(p, gs[i]); if (d < bd) { bd = d; bi = i; } }
      if (bi >= 0 && bd <= tol * 2.2 && bi > at) at = bi;
    });
    const progress = at / Math.max(1, gs.length - 1);
    // end: a guide that is not a closed loop should be finished near its end
    const closed = dist(guide[0], guide[guide.length - 1]) < tol * 2;
    const endOk = closed ? true : dist(ink[ink.length - 1], guide[guide.length - 1]) <= tol * 3;

    let score = 0.55 * coverage + 0.45 * precScore;
    let reason = null;
    if (!startOk) { reason = 'start'; score *= 0.6; }
    else if (!headingOk) { reason = 'direction'; score *= 0.6; }
    else if (coverage < 0.6 || !endOk || progress < 0.8) { reason = 'short'; }
    else if (precision < 0.55) { reason = 'wobbly'; }
    return { accepted: reason === null, score: Math.max(0, Math.min(1, score)), coverage, precision, reason };
  }

  const strokeStars = s => (s >= 0.86 ? 3 : s >= 0.72 ? 2 : 1);
  // glyph copy score: mean stroke score, minus a little for each retry; always at least 1 star once finished
  function glyphScore(strokeScores, retries) {
    const m = strokeScores.reduce((a, b) => a + b, 0) / Math.max(1, strokeScores.length);
    return Math.max(0, m - 0.04 * retries);
  }
  const starsFor = score => (score >= 0.85 ? 3 : score >= 0.7 ? 2 : 1);

  /* Layout. items: [{key, guide} | {space:true} | {br:true}].  glyphs: the GLYPHS table.
   * Returns lines: [{ y, items: [{key, guide, x, w, strokes:[[{x,y}]]}] }] in pixels, y = top of the line's capital row.
   * Wraps at spaces. A line's pitch is 1.75 H. */
  function layout(items, glyphs, H, width, margin) {
    margin = margin == null ? 24 : margin;
    const gap = 0.28 * H, spaceW = 0.55 * H;
    const lines = [];
    let cur = { items: [], x: margin };
    const pitch = 1.75 * H;
    const push = () => { lines.push(cur); cur = { items: [], x: margin }; };
    // group into words
    const words = [];
    let w = [];
    items.forEach(it => {
      if (it.br) { words.push({ items: w, br: true }); w = []; }
      else if (it.space) { words.push({ items: w, space: true }); w = []; }
      else w.push(it);
    });
    words.push({ items: w });
    const wordWidth = ws => ws.reduce((a, it) => a + (glyphs[it.key] ? glyphs[it.key].w * H + gap : 0), 0);
    words.forEach(word => {
      if (word.items.length) {
        const ww = wordWidth(word.items);
        if (cur.items.length && cur.x + ww - gap > width - margin) push();
        word.items.forEach(it => {
          const g = glyphs[it.key];
          if (!g) return;
          if (cur.items.length && cur.x + g.w * H > width - margin) push();
          cur.items.push({
            key: it.key, guide: it.guide, x: cur.x, w: g.w * H, H,
            strokes: g.strokes.map(s => s.map(p => ({ x: cur.x + p[0] * H, y: p[1] * H })))
          });
          cur.x += g.w * H + gap;
        });
      }
      if (word.br) { if (cur.items.length) push(); }
      else if (word.space) cur.x += spaceW;
    });
    if (cur.items.length) push();
    lines.forEach((l, i) => { l.y = i * pitch; });
    return { lines, pitch };
  }

  // Build the items for a lesson: one row per glyph, copies fade out.
  function lessonItems(keys, fade) {
    const items = [];
    keys.forEach((k, ki) => {
      fade.forEach(g => items.push({ key: k, guide: g }));
      items.push({ br: true });
    });
    return items;
  }
  // Items for a sentence typed by a grown-up or spoken.  guide: 2 full dots, 1 faint dots, 'start' start dots only.
  function textItems(text, glyphs, guide) {
    const items = [];
    let skipped = [];
    const clean = String(text).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
    for (const ch of clean) {
      if (ch === ' ') { items.push({ space: true }); continue; }
      if (glyphs[ch]) items.push({ key: ch, guide });
      else if (ch === '"') continue;
      else skipped.push(ch);
    }
    return { items, skipped };
  }

  const api = { dist, distPoly, polyLen, resample, pointAt, tolerance, gradeStroke, strokeStars, glyphScore, starsFor, layout, lessonItems, textItems, DIFFICULTY };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.HW = root.HW || {}; root.HW.core = api; }
})(typeof window !== 'undefined' ? window : globalThis);
