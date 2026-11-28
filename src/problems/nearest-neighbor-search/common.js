// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared pieces of the nearest neighbour page. Point 0 is the query; the
// answer is the index of the closest of the other points.
import { dist2 } from '../convex-hull/geom.js';

export { dist2 };

/** Indices of the data points (everything but the query). */
export const dataIds = (points) => points.map((_, i) => i).slice(1);

/** The circle of the best distance so far, as a drawing shape. */
export const bestCircle = (q, d2) => (Number.isFinite(d2) && d2 > 0 ? [{ type: 'circle', cls: 'query', x: q.x, y: q.y, r: Math.sqrt(d2) }] : []);

/** Results-table row and final trace step shared by every method. */
export function result(trace, { line, points, best, bestD2, computed, setup, shapes = [], note }) {
  const q = points[0];
  const pointClass = {};
  for (const i of computed) pointClass[i] = 'accent';
  if (best !== null) pointClass[best] = 'good';
  const distance = best === null ? null : Math.round(Math.sqrt(bestD2) * 10) / 10;
  return {
    nearest: best,
    distance,
    summary: { Nearest: best ?? '–', Distance: distance ?? '–', 'Distance computations': computed.size, 'Setup steps': setup },
    trace: trace.finish({ line, shapes: [...shapes, ...(q ? bestCircle(q, bestD2) : [])], candidate: best !== null ? [0, best] : undefined, highlight: q ? [0] : [], pointClass, pointLabel: q ? { 0: 'q' } : {}, vars: { 'distance computations': computed.size }, note }),
  };
}
