// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { MinHeap } from '../../lib/heap.js';
import { readWorld, segmentFree, dist, obstacleShapes, pathShape, trivial, pathLength, round1, strictlyInside, W, H } from './world.js';

export const meta = { id: 'grid-astar', name: 'Grid + A*', exact: false, cell: 20 };

export const pseudocode = [
  'cover the area with square cells; block every cell an obstacle touches',
  'join start and goal to the nearest free cell centre they can see',
  'open ← {start cell}; g[start cell] ← 0',
  'while open is not empty:',
  '    c ← the open cell with the smallest g + h (h = octile distance to goal)',
  '    if c is the goal cell: stop',
  '    for each of the 8 neighbours n (no cutting blocked corners):',
  '        if g[c] + step < g[n]: g[n] ← g[c] + step; parent[n] ← c; open n',
  'return start, the cell centres along the parents, goal',
];

/** Does segment a-b keep a positive length inside the closed box? (Liang–Barsky clipping.) */
function clipsBox(a, b, x0, y0, x1, y1) {
  let t0 = 0;
  let t1 = 1;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  for (const [p, q] of [
    [-dx, a.x - x0],
    [dx, x1 - a.x],
    [-dy, a.y - y0],
    [dy, y1 - a.y],
  ]) {
    if (Math.abs(p) < 1e-12) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) t0 = Math.max(t0, r);
      else t1 = Math.min(t1, r);
    }
  }
  return t1 - t0 > 1e-9 && Math.hypot(dx, dy) * (t1 - t0) > 1e-9;
}

/** A cell is blocked if an obstacle edge runs through it or the obstacle covers its centre. */
function cellBlocked(x0, y0, x1, y1, obstacles) {
  const c = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
  for (const poly of obstacles) {
    if (strictlyInside(c, poly)) return true;
    for (let i = 0; i < poly.length; i++) if (clipsBox(poly[i], poly[(i + 1) % poly.length], x0, y0, x1, y1)) return true;
  }
  return false;
}

const octile = (dx, dy) => Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);

export function solve(points) {
  const trace = createTrace(1500);
  const world = readWorld(points);
  const shapes = obstacleShapes(world.obstacles);
  const S = meta.cell;
  const cols = Math.ceil(W / S);
  const rows = Math.ceil(H / S);
  const done = trivial(world, trace, 9, { 'Roadmap nodes': 0, 'Collision checks': 0, 'Nodes expanded': 0 });
  if (done) return done;
  const { start, goal, obstacles } = world;
  let checks = 0;

  const blocked = new Uint8Array(cols * rows);
  const blockedShapes = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      checks++;
      if (cellBlocked(c * S, r * S, (c + 1) * S, (r + 1) * S, obstacles)) {
        blocked[r * cols + c] = 1;
        blockedShapes.push({ type: 'rect', x: c * S, y: r * S, w: S, h: S, cls: 'muted' });
      }
    }
  }
  const base = [...shapes, ...blockedShapes];
  const centre = (k) => ({ x: (k % cols) * S + S / 2, y: Math.floor(k / cols) * S + S / 2 });
  const freeCount = blocked.reduce((t, b) => t + (b ? 0 : 1), 0);
  trace.push({ line: 1, shapes: base, hideIndexLabels: true, pointLabel: { 0: 'S', 1: 'G' }, vars: { cells: cols * rows, blocked: cols * rows - freeCount }, note: `${cols * rows - freeCount} of ${cols * rows} cells (${S} px each) are blocked.` });

  // Nearest free cell centre that the point can reach in a straight line.
  const attach = (p) => {
    const order = [];
    for (let k = 0; k < cols * rows; k++) if (!blocked[k]) order.push(k);
    order.sort((a, b) => dist(p, centre(a)) - dist(p, centre(b)));
    for (const k of order) {
      checks++;
      if (segmentFree(p, centre(k), obstacles)) return k;
      if (checks > 100000) break;
    }
    return -1;
  };
  const sCell = attach(start);
  const gCell = attach(goal);
  const summary = (found, length, expanded) => ({ Found: found, 'Path length': found ? round1(length) : '–', 'Roadmap nodes': freeCount, 'Collision checks': checks, 'Nodes expanded': expanded });
  if (sCell < 0 || gCell < 0) {
    return { found: false, path: [], length: Infinity, summary: summary(false, 0, 0), trace: trace.finish({ line: 9, shapes: base, note: 'No free cell can be reached from the start or the goal.' }) };
  }
  trace.push({ line: 2, shapes: [...base, ...pathShape([start, centre(sCell)], 'hot'), ...pathShape([goal, centre(gCell)], 'hot')], hideIndexLabels: true, pointLabel: { 0: 'S', 1: 'G' }, note: 'Join the start and the goal to their nearest visible free cells.' });

  const gc = centre(gCell);
  const h = (k) => {
    const p = centre(k);
    return octile(Math.abs(p.x - gc.x), Math.abs(p.y - gc.y));
  };
  const g = new Float64Array(cols * rows).fill(Infinity);
  const parent = new Int32Array(cols * rows).fill(-1);
  const closed = new Uint8Array(cols * rows);
  const heap = new MinHeap();
  g[sCell] = 0;
  heap.push(h(sCell), sCell);
  trace.push({ line: 3, shapes: base, hideIndexLabels: true, pointLabel: { 0: 'S', 1: 'G' }, note: 'Start the search from the start cell.' });
  let expanded = 0;
  const closedDots = [];
  let reached = false;
  while (heap.size) {
    const { value: k } = heap.pop();
    if (closed[k]) continue;
    closed[k] = 1;
    expanded++;
    const p = centre(k);
    closedDots.push({ type: 'circle', x: p.x, y: p.y, r: 2.5, cls: 'good' });
    trace.push({ line: 5, shapes: [...base, ...closedDots, { type: 'circle', x: p.x, y: p.y, r: 5, cls: 'hot' }], hideIndexLabels: true, pointLabel: { 0: 'S', 1: 'G' }, vars: { expanded, g: round1(g[k]), 'g + h': round1(g[k] + h(k)) }, note: `Expand the cell at (${p.x}, ${p.y}).` });
    if (k === gCell) {
      reached = true;
      break;
    }
    const c = k % cols;
    const r = Math.floor(k / cols);
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nc = c + dc;
        const nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
        const n = nr * cols + nc;
        if (blocked[n] || closed[n]) continue;
        if (dr && dc && (blocked[r * cols + nc] || blocked[nr * cols + c])) continue; // no corner cutting
        const step = dr && dc ? S * Math.SQRT2 : S;
        if (g[k] + step < g[n]) {
          g[n] = g[k] + step;
          parent[n] = k;
          heap.push(g[n] + h(n), n);
        }
      }
    }
  }

  if (!reached) {
    return { found: false, path: [], length: Infinity, summary: summary(false, 0, expanded), trace: trace.finish({ line: 9, shapes: [...base, ...closedDots], hideIndexLabels: true, pointLabel: { 0: 'S', 1: 'G' }, note: `No path through the grid after expanding ${expanded} cells. A finer grid might find one.` }) };
  }
  const cells = [];
  for (let k = gCell; k !== -1; k = parent[k]) cells.push(centre(k));
  cells.reverse();
  const path = [start, ...cells, goal];
  const length = pathLength(path);
  return {
    found: true,
    path,
    length,
    summary: summary(true, length, expanded),
    trace: trace.finish({ line: 9, shapes: [...base, ...closedDots, ...pathShape(path)], hideIndexLabels: true, pointLabel: { 0: 'S', 1: 'G' }, vars: { expanded, length: round1(length) }, note: `Path of length ${round1(length)} through ${cells.length} cells, after expanding ${expanded}.` }),
  };
}
