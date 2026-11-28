// SVG view for point inputs. Draws one trace step and lets the reader add,
// drag and delete points. Coordinates are in a 600 x 400 viewBox.
//
// A trace step may contain (all optional; i, j are point indices):
//   tour: [i...]          closed polygon through points (accent)
//   path: [i...]          open path through points (accent)
//   ghost: [i...]         faint closed tour (e.g. best so far)
//   edges: [[i, j]...]    dashed grey edges (e.g. a tree)
//   candidate: [i, j]; candidates: [[i, j]...]   dashed orange edges being considered
//   removed: [[i, j]...]  red edges being removed
//   highlight: [i...]     points drawn larger in orange
//   pointClass: { i: cls }   cls: hot, good, bad, muted, accent, done
//   pointLabel: { i: 'text' } replaces the index label
//   shapes: [{ type, cls, ... }] free drawing in view coordinates:
//     { type: 'polygon', pts: [{x,y}...] }  { type: 'polyline', pts: [...] }
//     { type: 'line', x1, y1, x2, y2 }      { type: 'circle', x, y, r }
//     { type: 'rect', x, y, w, h }          { type: 'text', x, y, text }
//     cls: region, hull, split, query, good, bad, hot, muted, accent
//   hideIndexLabels: true     don't number the points
import { s } from '../lib/dom.js';

export const VIEW_W = 600;
export const VIEW_H = 400;

export function createPointsView({ onAdd, onMove, onMoveEnd, onDelete, options }) {
  const svg = s('svg', { viewBox: `0 0 ${VIEW_W} ${VIEW_H}`, class: 'viz', role: 'img' });
  const layers = { under: s('g'), lines: s('g'), points: s('g') };
  svg.append(s('rect', { x: 0, y: 0, width: VIEW_W, height: VIEW_H, class: 'viz-bg' }), layers.under, layers.lines, layers.points);

  let points = [];
  let drag = null;

  const toSvg = (evt) => {
    const pt = svg.createSVGPoint();
    pt.x = evt.clientX;
    pt.y = evt.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    return { x: Math.max(4, Math.min(VIEW_W - 4, Math.round(p.x))), y: Math.max(4, Math.min(VIEW_H - 4, Math.round(p.y))) };
  };

  svg.addEventListener('pointerdown', (evt) => {
    const target = evt.target.closest('[data-i]');
    if (target) {
      const i = Number(target.dataset.i);
      if (evt.shiftKey || evt.button === 2) {
        evt.preventDefault();
        onDelete(i);
        return;
      }
      drag = { i, moved: false };
      svg.setPointerCapture(evt.pointerId);
      return;
    }
    if (evt.button === 0) onAdd(toSvg(evt));
  });
  svg.addEventListener('pointermove', (evt) => {
    if (!drag) return;
    drag.moved = true;
    onMove(drag.i, toSvg(evt));
  });
  svg.addEventListener('pointerup', () => {
    if (drag?.moved) onMoveEnd();
    drag = null;
  });
  svg.addEventListener('contextmenu', (evt) => evt.preventDefault());

  const line = (a, b, cls) => s('line', { x1: points[a].x, y1: points[a].y, x2: points[b].x, y2: points[b].y, class: cls });
  const poly = (ids, closed, cls) => {
    if (!ids || ids.length < 2) return null;
    const d = ids.map((i, k) => `${k ? 'L' : 'M'}${points[i].x},${points[i].y}`).join(' ') + (closed ? ' Z' : '');
    return s('path', { d, class: cls });
  };

  function shape(sh) {
    const cls = `shape shape-${sh.cls ?? 'accent'}`;
    const pts = (list) => list.map((q) => `${q.x},${q.y}`).join(' ');
    switch (sh.type) {
      case 'polygon':
        return s('polygon', { points: pts(sh.pts), class: cls });
      case 'polyline':
        return s('polyline', { points: pts(sh.pts), class: cls + ' shape-open' });
      case 'line':
        return s('line', { x1: sh.x1, y1: sh.y1, x2: sh.x2, y2: sh.y2, class: cls });
      case 'circle':
        return s('circle', { cx: sh.x, cy: sh.y, r: sh.r, class: cls });
      case 'rect':
        return s('rect', { x: Math.min(sh.x, sh.x + sh.w), y: Math.min(sh.y, sh.y + sh.h), width: Math.abs(sh.w), height: Math.abs(sh.h), class: cls });
      case 'text':
        return s('text', { x: sh.x, y: sh.y, class: `shape-text shape-${sh.cls ?? 'accent'}` }, sh.text);
      default:
        return null;
    }
  }

  function render(pts, step = {}, { inputOnly = false } = {}) {
    points = pts;
    for (const g of Object.values(layers)) g.replaceChildren();
    if (!inputOnly) {
      if (step.edges) for (const [a, b] of step.edges) layers.under.append(line(a, b, 'edge-tree'));
      if (step.ghost) layers.under.append(poly(step.ghost, true, 'tour-ghost'));
      if (step.tour) layers.lines.append(poly(step.tour, true, 'tour'));
      if (step.path) layers.lines.append(poly(step.path, false, 'tour'));
      for (const [a, b] of step.removed ?? []) layers.lines.append(line(a, b, 'edge-removed'));
      for (const [a, b] of step.candidates ?? []) layers.lines.append(line(a, b, 'edge-candidate'));
      if (step.candidate) layers.lines.append(line(step.candidate[0], step.candidate[1], 'edge-candidate'));
      for (const sh of step.shapes ?? []) {
        const el = shape(sh);
        if (el) (sh.cls === 'region' || sh.cls === 'muted' ? layers.under : layers.lines).append(el);
      }
    }
    const hl = new Set(inputOnly ? [] : step.highlight ?? []);
    const cls = inputOnly ? {} : step.pointClass ?? {};
    const labels = inputOnly ? {} : step.pointLabel ?? {};
    const small = pts.length > 60;
    const startMark = options?.startMark ?? false;
    pts.forEach((p, i) => {
      const c = 'pt' + (hl.has(i) ? ' pt-hl' : '') + (startMark && i === 0 ? ' pt-start' : '') + (cls[i] ? ` pt-${cls[i]}` : '');
      const g = s('g', { 'data-i': i, class: c });
      g.append(s('circle', { cx: p.x, cy: p.y, r: small ? 3.5 : 6 }));
      const label = labels[i] ?? (small || step.hideIndexLabels ? null : String(i));
      if (label !== null && label !== undefined) g.append(s('text', { x: p.x + 8, y: p.y - 7, class: 'pt-label' }, label));
      layers.points.append(g);
    });
  }

  return { el: svg, render };
}
