// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Measures of a drawing, and helpers to keep it inside the 600 x 400 area.

export const W = 600;
export const H = 400;
const MARGIN = 30;

/** Simple edges only: no loops, each pair once. */
export function simpleEdges(graph) {
  const seen = new Set();
  const out = [];
  for (const e of graph.edges) {
    if (e.u === e.v) continue;
    const k = e.u < e.v ? `${e.u},${e.v}` : `${e.v},${e.u}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push([e.u, e.v]);
  }
  return out;
}

const orient = (a, b, c) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));

/** Do segments pq and rs cross at a point inside both (touching ends do not count)? */
function cross(p, q, r, s) {
  const o1 = orient(p, q, r);
  const o2 = orient(p, q, s);
  const o3 = orient(r, s, p);
  const o4 = orient(r, s, q);
  return o1 * o2 < 0 && o3 * o4 < 0;
}

/** Pairs of edges, with no shared endpoint, whose straight lines cross. */
export function crossings(graph, pos) {
  const es = simpleEdges(graph);
  let c = 0;
  for (let i = 0; i < es.length; i++)
    for (let j = i + 1; j < es.length; j++) {
      const [a, b] = es[i];
      const [p, q] = es[j];
      if (a === p || a === q || b === p || b === q) continue;
      if (cross(pos[a], pos[b], pos[p], pos[q])) c++;
    }
  return c;
}

/** Standard deviation of edge lengths divided by their mean, as a percentage (0 = all equal). */
export function lengthSpread(graph, pos) {
  const ls = simpleEdges(graph).map(([u, v]) => Math.hypot(pos[u].x - pos[v].x, pos[u].y - pos[v].y));
  if (ls.length < 2) return 0;
  const mean = ls.reduce((a, b) => a + b, 0) / ls.length;
  if (mean === 0) return 0;
  const sd = Math.sqrt(ls.reduce((a, b) => a + (b - mean) ** 2, 0) / ls.length);
  return Math.round((100 * sd) / mean);
}

/** Shift and scale (the same in x and y) so the drawing fills the area with a margin. */
export function fit(pos) {
  if (!pos.length) return [];
  const xs = pos.map((p) => p.x);
  const ys = pos.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const w = x1 - x0;
  const h = y1 - y0;
  const s = Math.min(w > 0 ? (W - 2 * MARGIN) / w : Infinity, h > 0 ? (H - 2 * MARGIN) / h : Infinity);
  const k = Number.isFinite(s) ? s : 1;
  return pos.map((p) => ({ x: round(W / 2 + (p.x - (x0 + x1) / 2) * k), y: round(H / 2 + (p.y - (y0 + y1) / 2) * k) }));
}

const round = (v) => Math.round(v * 10) / 10;

/** Separate vertices that sit exactly on top of each other, deterministically. */
export function unstack(pos) {
  const seen = new Map();
  return pos.map((p, i) => {
    const k = `${p.x},${p.y}`;
    const c = seen.get(k) ?? 0;
    seen.set(k, c + 1);
    if (!c) return { x: p.x, y: p.y };
    const a = i * 2.399963; // golden angle
    return { x: p.x + 3 * c * Math.cos(a), y: p.y + 3 * c * Math.sin(a) };
  });
}

export function summary(graph, pos, extra = {}) {
  return { Crossings: crossings(graph, pos), 'Edge length spread (%)': lengthSpread(graph, pos), ...extra };
}
