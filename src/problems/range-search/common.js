// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared pieces of the range search page. Points 0 and 1 are opposite
// corners of the query rectangle; the answer is every other point inside it
// (points on the edge count as inside).

/** The query rectangle from points 0 and 1, or null if there are fewer than two points. */
export function queryRect(points) {
  if (points.length < 2) return null;
  const [a, b] = points;
  return { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), y0: Math.min(a.y, b.y), y1: Math.max(a.y, b.y) };
}

export const inside = (p, r) => p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 && p.y <= r.y1;

/** Indices of the data points (everything but the two corners). */
export const dataIds = (points) => points.map((_, i) => i).slice(2);

export const rectShape = (r) => ({ type: 'rect', cls: 'query', x: r.x0, y: r.y0, w: r.x1 - r.x0, h: r.y1 - r.y0 });

const corners = (points) => (points.length >= 2 ? { 0: 'hot', 1: 'hot' } : {});
const cornerLabels = (points) => (points.length >= 2 ? { 0: 'c0', 1: 'c1' } : {});

/** Point classes for a step: corners, points checked, points found. */
export function classes(points, checked, found) {
  const out = { ...corners(points) };
  for (const i of checked) out[i] = 'muted';
  for (const i of found) out[i] = 'good';
  return out;
}

export { cornerLabels };

/** Final result shared by every method. */
export function result(trace, { line, points, found, checked, setup, extra = {}, shapes = [], note }) {
  const r = queryRect(points);
  const sorted = [...found].sort((a, b) => a - b);
  return {
    found: sorted,
    summary: { Reported: sorted.length, 'Points checked': checked.size, ...extra, 'Setup steps': setup },
    trace: trace.finish({ line, shapes: [...shapes, ...(r ? [rectShape(r)] : [])], pointClass: classes(points, checked, sorted), pointLabel: cornerLabels(points), vars: { reported: sorted.length, checked: checked.size }, note }),
  };
}
