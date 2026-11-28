// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// A problem-local view for linear programming in two variables: the feasible
// region, the constraint lines, the objective direction, and what a step
// marks. A trace step may contain:
//   point: {x, y}                 the current vertex (orange)
//   path: [{x, y}...]             vertices visited so far (a line)
//   candidates: [{x, y, ok}...]   points checked (green feasible, red not)
//   best: {x, y}                  the best point so far (green ring)
//   lines: [i...]                 constraint rows to highlight
//   ray: {x, y}                   a direction in which the objective grows forever
import { s } from '../../lib/dom.js';
import { halfPlanes, feasiblePolygon, intersect, feasible, round } from './lp.js';

const W = 600;
const H = 400;
const M = { left: 44, right: 16, top: 16, bottom: 34 };

/** A drawing range that shows every feasible corner and where the constraints cross the axes. */
function extent(input) {
  const planes = halfPlanes(input);
  let mx = 1;
  let my = 1;
  for (let i = 0; i < planes.length; i++)
    for (let j = i + 1; j < planes.length; j++) {
      const p = intersect(planes[i], planes[j]);
      if (!p || p.x < -1e-9 || p.y < -1e-9 || Math.max(p.x, p.y) > 1e6) continue;
      if (feasible(planes, p) || (Math.abs(p.y) < 1e-9 || Math.abs(p.x) < 1e-9)) {
        mx = Math.max(mx, p.x);
        my = Math.max(my, p.y);
      }
    }
  return { maxX: mx * 1.2, maxY: my * 1.2 };
}

function niceStep(range) {
  const raw = range / 6;
  const p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map((m) => m * p).find((v) => v >= raw) ?? raw;
}

export function createLpView() {
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'viz', role: 'img', 'aria-label': 'Feasible region of the linear program' });
  return {
    el: svg,
    render(input, step = {}, { inputOnly = false } = {}) {
      const st = inputOnly ? {} : step;
      const { maxX, maxY } = extent(input);
      const X = (x) => M.left + (x / maxX) * (W - M.left - M.right);
      const Y = (y) => H - M.bottom - (y / maxY) * (H - M.top - M.bottom);
      const kids = [s('rect', { x: 0, y: 0, width: W, height: H, class: 'viz-bg' })];
      // Grid ticks and axes.
      const sx = niceStep(maxX);
      const sy = niceStep(maxY);
      for (let v = sx; v < maxX; v += sx) kids.push(s('text', { x: X(v), y: H - M.bottom + 16, class: 'shape-text', 'text-anchor': 'middle' }, String(round(v))));
      for (let v = sy; v < maxY; v += sy) kids.push(s('text', { x: M.left - 6, y: Y(v) + 4, class: 'shape-text', 'text-anchor': 'end' }, String(round(v))));
      kids.push(s('line', { x1: X(0), y1: Y(0), x2: X(maxX), y2: Y(0), class: 'shape shape-muted' }));
      kids.push(s('line', { x1: X(0), y1: Y(0), x2: X(0), y2: Y(maxY), class: 'shape shape-muted' }));
      kids.push(s('text', { x: X(maxX) - 4, y: Y(0) - 6, class: 'shape-text', 'text-anchor': 'end' }, 'x'));
      kids.push(s('text', { x: X(0) + 6, y: Y(maxY) + 12, class: 'shape-text' }, 'y'));
      // Feasible region.
      const poly = feasiblePolygon(input, maxX, maxY);
      if (poly.length >= 3) kids.push(s('polygon', { points: poly.map((p) => `${X(p.x)},${Y(p.y)}`).join(' '), class: 'shape shape-region' }));
      // Constraint lines, clipped to the drawing box.
      const hl = new Set(st.lines ?? []);
      for (const h of halfPlanes(input).filter((h) => h.index >= 0)) {
        const pts = [];
        if (Math.abs(h.b) > 1e-12) for (const x of [0, maxX]) pts.push({ x, y: (h.r - h.a * x) / h.b });
        if (Math.abs(h.a) > 1e-12) for (const y of [0, maxY]) pts.push({ x: (h.r - h.b * y) / h.a, y });
        const inBox = pts.filter((p) => p.x >= -1e-9 && p.x <= maxX + 1e-9 && p.y >= -1e-9 && p.y <= maxY + 1e-9);
        if (inBox.length < 2) continue;
        const [p, q] = inBox;
        kids.push(s('line', { x1: X(p.x), y1: Y(p.y), x2: X(q.x), y2: Y(q.y), class: `shape ${hl.has(h.index) ? 'shape-hot' : 'shape-split'}` }));
        const mid = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
        kids.push(s('text', { x: X(mid.x) + 4, y: Y(mid.y) - 4, class: 'shape-text' }, `${h.index + 1}`));
      }
      // Objective direction, as an arrow from the bottom-left corner.
      const c = input.c ?? [0, 0];
      const len = Math.hypot(c[0], c[1]);
      if (len > 0) {
        const ox = W - 110;
        const oy = M.top + 70;
        const ex = ox + (c[0] / len) * 50;
        const ey = oy - (c[1] / len) * 50;
        kids.push(s('line', { x1: ox, y1: oy, x2: ex, y2: ey, class: 'shape shape-good' }));
        kids.push(s('circle', { cx: ex, cy: ey, r: 3.5, class: 'shape shape-good' }));
        kids.push(s('text', { x: ox - 40, y: oy + 22, class: 'shape-text' }, 'better this way'));
      }
      // Step marks.
      for (const q of st.candidates ?? []) kids.push(s('circle', { cx: X(q.x), cy: Y(q.y), r: 4, class: `shape ${q.ok ? 'shape-good' : 'shape-bad'}` }));
      if (st.path?.length > 1) kids.push(s('polyline', { points: st.path.map((p) => `${X(p.x)},${Y(p.y)}`).join(' '), class: 'tour' }));
      if (st.ray && st.point) kids.push(s('line', { x1: X(st.point.x), y1: Y(st.point.y), x2: X(st.point.x + st.ray.x * maxX), y2: Y(st.point.y + st.ray.y * maxY), class: 'shape shape-hot', 'stroke-dasharray': '6 4' }));
      if (st.best) kids.push(s('circle', { cx: X(st.best.x), cy: Y(st.best.y), r: 9, class: 'shape shape-good' }));
      if (st.point) {
        kids.push(s('circle', { cx: X(st.point.x), cy: Y(st.point.y), r: 6, class: 'pt-hl', fill: 'var(--hot)' }));
        kids.push(s('text', { x: X(st.point.x) + 9, y: Y(st.point.y) - 8, class: 'shape-text' }, `(${round(st.point.x)}, ${round(st.point.y)})`));
      }
      svg.replaceChildren(...kids);
    },
  };
}
