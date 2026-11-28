// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared parts of the kd-tree page. Point 0 is the query; points 1..n−1 are
// the data. A tree node is { i (point index), axis ('x' or 'y'), left, right,
// rect: { x0, y0, x1, y1 } (the cell it splits) }.
import { VIEW_W, VIEW_H } from '../../viz/points-view.js';

export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** Index of the data point nearest to point 0, by checking them all (the reference answer). */
export function nearestByScan(points) {
  let best = -1;
  for (let i = 1; i < points.length; i++) if (best < 0 || dist(points[0], points[i]) < dist(points[0], points[best])) best = i;
  return best;
}

export const fullRect = () => ({ x0: 0, y0: 0, x1: VIEW_W, y1: VIEW_H });

/** Split lines of every node in the tree, for drawing. */
export function splitShapes(root, cls = 'split', only = null) {
  const out = [];
  const walk = (nd) => {
    if (!nd) return;
    if (!only || only.has(nd)) out.push(lineOf(nd, cls));
    walk(nd.left);
    walk(nd.right);
  };
  walk(root);
  return out;
}

export function lineOf(nd, cls, points = nd.points) {
  const p = points[nd.i];
  const r = nd.rect;
  return nd.axis === 'x' ? { type: 'line', x1: p.x, y1: r.y0, x2: p.x, y2: r.y1, cls } : { type: 'line', x1: r.x0, y1: p.y, x2: r.x1, y2: p.y, cls };
}

export function depthOf(nd) {
  return nd ? 1 + Math.max(depthOf(nd.left), depthOf(nd.right)) : 0;
}

/**
 * Nearest-neighbour search in a built tree. Visits the side of each split
 * that holds the query first, and the other side only if the circle around
 * the query (radius = best distance so far) crosses the split line.
 */
export function searchTree(points, root, trace, line) {
  const q = points[0];
  let best = -1;
  let bestD = Infinity;
  let visited = 0;
  let pruned = 0;
  const seen = new Set();
  const step = (nd, note, l) => {
    if (trace.steps.length > 1400) return;
    const pointClass = {};
    for (const s of seen) pointClass[s] = 'muted';
    if (best > 0) pointClass[best] = 'good';
    if (nd) pointClass[nd.i] = 'hot';
    const shapes = [...splitShapes(root, 'muted'), ...(nd ? [{ type: 'rect', x: nd.rect.x0, y: nd.rect.y0, w: nd.rect.x1 - nd.rect.x0, h: nd.rect.y1 - nd.rect.y0, cls: 'region' }, lineOf(nd, 'split', points)] : [])];
    if (bestD < Infinity) shapes.push({ type: 'circle', x: q.x, y: q.y, r: bestD, cls: 'query' });
    trace.push({ line: l, shapes, pointClass, candidate: best > 0 ? [0, best] : undefined, vars: { 'distances computed': visited, 'best so far': best > 0 ? `point ${best}` : 'none', 'best distance': bestD < Infinity ? Math.round(bestD) : '∞' }, note });
  };
  const visit = (nd) => {
    if (!nd) return;
    visited++;
    seen.add(nd.i);
    const d = dist(q, points[nd.i]);
    const better = d < bestD;
    if (better) {
      bestD = d;
      best = nd.i;
    }
    step(nd, `Point ${nd.i} is ${Math.round(d)} away${better ? ', the best so far' : ''}.`, line.visit);
    const delta = q[nd.axis] - points[nd.i][nd.axis];
    const [near, far] = delta < 0 ? [nd.left, nd.right] : [nd.right, nd.left];
    visit(near);
    if (far) {
      if (Math.abs(delta) < bestD) visit(far);
      else {
        pruned++;
        step(null, `The circle doesn't reach across point ${nd.i}'s split line, so its other side is skipped.`, line.prune);
      }
    }
  };
  visit(root);
  return { best, bestD, visited, pruned };
}
