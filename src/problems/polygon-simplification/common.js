// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared parts of the polygon simplification algorithms: the tolerance, the
// error measure and what a trace step draws. The input is a closed polygon:
// points in order, the last joined back to the first.
import { segmentDistance, area } from '../polygon-partitioning/polygon.js';

/** Distance tolerance, in drawing units (the area is 600 x 400). */
export const TOLERANCE = 10;

/**
 * Error of a simplification: each dropped point is replaced by the new edge
 * between the kept points on either side of it, and its error is its
 * distance to that edge. Returns the largest such distance, the point where
 * it happens and the change in enclosed area (percent).
 */
export function measure(pts, kept) {
  const n = pts.length;
  let maxError = 0;
  let worst = -1;
  if (kept.length >= 1 && n > 1) {
    for (let k = 0; k < kept.length; k++) {
      const a = kept[k];
      const b = kept[(k + 1) % kept.length];
      for (let i = (a + 1) % n; i !== b; i = (i + 1) % n) {
        const d = segmentDistance(pts[i], pts[a], pts[b]);
        if (d > maxError) {
          maxError = d;
          worst = i;
        }
        if (kept.length === 1 && i === a) break;
      }
    }
  }
  const before = area(pts);
  const after = kept.length >= 3 ? area(kept.map((i) => pts[i])) : 0;
  const areaChange = before > 0 ? (Math.abs(after - before) / before) * 100 : 0;
  return { maxError, worst, areaChange };
}

const round = (x, d = 1) => Math.round(x * 10 ** d) / 10 ** d;

/** The answer every algorithm returns: kept indices in order, plus its summary. */
export function result(pts, kept, trace, line, note, extra = {}) {
  const { maxError, worst, areaChange } = measure(pts, kept);
  const summary = { 'Points kept': kept.length, 'Max error': round(maxError), 'Area change %': round(areaChange), ...extra };
  return {
    kept,
    maxError,
    summary,
    trace: trace.finish({ line, ...draw(pts, kept, { worst }), vars: { kept: kept.length, 'max error': round(maxError) }, note: `${note} Largest error ${round(maxError)} at point ${worst >= 0 ? worst : '–'}.` }),
  };
}

/** Shapes for a step: original outline (faint), the simplified polygon, kept points in green. */
export function draw(pts, kept, { worst = -1, hot = [], candidate = null } = {}) {
  const shapes = [];
  if (pts.length >= 2) shapes.push({ type: 'polygon', cls: 'muted', pts });
  if (kept.length >= 2) shapes.push({ type: 'polygon', cls: 'hull', pts: kept.map((i) => pts[i]) });
  if (candidate) shapes.push({ type: 'line', cls: 'query', x1: candidate[0].x, y1: candidate[0].y, x2: candidate[1].x, y2: candidate[1].y });
  if (worst >= 0) shapes.push({ type: 'circle', cls: 'bad', x: pts[worst].x, y: pts[worst].y, r: 10 });
  const pointClass = {};
  pts.forEach((_, i) => (pointClass[i] = 'muted'));
  for (const i of kept) pointClass[i] = 'good';
  for (const i of hot) pointClass[i] = 'hot';
  return { shapes, pointClass, hideIndexLabels: pts.length > 30 };
}
