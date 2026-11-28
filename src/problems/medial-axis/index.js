// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The medial axis problem's code: algorithms (display order), input kind,
// example inputs and checks. The points, in order, are a polygon's corners.
import * as grassfire from './grassfire.js';
import * as distanceGrid from './distance-grid.js';
import * as voronoiSamples from './voronoi-samples.js';
import { inside, boundaryDistance, polygonProblem } from './polygon.js';

export const algorithms = [grassfire, distanceGrid, voronoiSamples];

export { presets } from './presets.js';

export const kind = 'points';
export const defaults = ['grassfire', 'voronoi-samples'];
export const options = {
  startMark: false,
  maxPoints: 60,
  hint: 'The points, taken in order 0, 1, 2, ..., are the corners of a polygon (the last joins back to the first). Edges must not cross. All three methods only approximate the medial axis. Click to add a corner at the end, drag to move, shift-click or right-click to delete.',
};

export const edgeCases = () => [
  { name: 'empty', input: [] },
  { name: 'one point', input: [{ x: 100, y: 100 }] },
  { name: 'two points', input: [{ x: 100, y: 100 }, { x: 300, y: 200 }] },
  { name: 'tiny triangle', input: [{ x: 100, y: 100 }, { x: 104, y: 100 }, { x: 102, y: 103 }] },
  { name: 'collinear corners', input: [{ x: 100, y: 100 }, { x: 200, y: 100 }, { x: 300, y: 100 }] },
  { name: 'crossing edges (bow tie)', input: [{ x: 100, y: 100 }, { x: 300, y: 300 }, { x: 300, y: 100 }, { x: 100, y: 300 }] },
  { name: 'repeated corner', input: [{ x: 100, y: 100 }, { x: 100, y: 100 }, { x: 300, y: 100 }, { x: 200, y: 300 }] },
  { name: 'touches the canvas edge', input: [{ x: 0, y: 0 }, { x: 600, y: 0 }, { x: 600, y: 400 }, { x: 0, y: 400 }] },
];

/** Every reported axis point must lie inside the polygon (or within a grid cell of its edge). */
export function validate(points, res) {
  if (!Array.isArray(res.axis)) return 'answer must list axis points';
  if (points.length < 3 || polygonProblem(points)) return res.axis.length ? 'no polygon, so there should be no axis' : null;
  for (const p of res.axis) {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return 'axis point is not a finite number';
    if (!inside(p, points) && boundaryDistance(p, points) > 8) return `axis point (${p.x.toFixed(1)}, ${p.y.toFixed(1)}) is outside the shape`;
  }
  return null;
}

export function check(points, res) {
  if (validate(points, res)) return { ok: false, text: 'Point outside the shape' };
  const gap = res.summary?.['Mean gap (px)'] ?? 0;
  return { ok: true, text: gap <= 2 ? 'Close to the axis' : 'Rough approximation' };
}

export function resultsNote(points) {
  const bad = points.length >= 3 ? polygonProblem(points) : null;
  if (bad) return `Not a simple polygon: ${bad}. Move a corner so no edges cross.`;
  return 'Gap: for each output point, how much nearer its closest boundary point is than the next closest one elsewhere on the boundary. Points exactly on the medial axis have a gap of 0.';
}
