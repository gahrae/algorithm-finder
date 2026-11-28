// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The Minkowski sum problem's code: algorithms (display order), input kind,
// example inputs and checks. Points left of x = 300 form A, the rest form B.
import * as bruteForce from './brute-force.js';
import * as hullFirst from './hull-first.js';
import * as edgeMerge from './edge-merge.js';
import { splitInput, add, sub, cross, convexHull } from './geometry.js';

export const algorithms = [bruteForce, hullFirst, edgeMerge];

export { presets } from './presets.js';

export const kind = 'points';
export const defaults = ['brute-force', 'edge-merge'];
export const options = {
  startMark: false,
  maxPoints: 80,
  hint: 'Points left of the dashed line form shape A; points right of it form shape B. Each shape is the convex hull of its points. The sum A + B is drawn around A, with B measured from its centre (the average of its points). Click to add a point, drag to move, shift-click or right-click to delete.',
};

export const edgeCases = () => [
  { name: 'empty', input: [] },
  { name: 'only A', input: [{ x: 100, y: 100 }, { x: 150, y: 120 }, { x: 120, y: 180 }] },
  { name: 'one point each', input: [{ x: 100, y: 100 }, { x: 400, y: 200 }] },
  { name: 'point plus triangle', input: [{ x: 150, y: 150 }, { x: 400, y: 100 }, { x: 500, y: 150 }, { x: 420, y: 220 }] },
  { name: 'two parallel segments', input: [{ x: 100, y: 100 }, { x: 200, y: 100 }, { x: 400, y: 200 }, { x: 450, y: 200 }] },
  { name: 'collinear and repeated points', input: [{ x: 100, y: 100 }, { x: 150, y: 150 }, { x: 200, y: 200 }, { x: 100, y: 100 }, { x: 400, y: 100 }, { x: 500, y: 100 }, { x: 450, y: 200 }] },
];

/** The true answer: hull of every pairwise sum. Used to check each algorithm. */
export function referenceSum(points) {
  const { A, B } = splitInput(points);
  const S = [];
  for (const a of A) for (const b of B) S.push(add(a, b));
  return convexHull(S);
}

export function validate(points, res) {
  const poly = res.polygon;
  if (!Array.isArray(poly)) return 'answer must have a polygon';
  const want = referenceSum(points);
  if (poly.length !== want.length) return `the sum should have ${want.length} corners, got ${poly.length}`;
  for (const w of want) if (!poly.some((p) => Math.abs(p.x - w.x) < 1e-6 && Math.abs(p.y - w.y) < 1e-6)) return `corner (${w.x}, ${w.y}) is missing`;
  if (poly.length >= 3) {
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const c = poly[(i + 2) % poly.length];
      if (cross(sub(b, a), sub(c, b)) <= 0) return 'polygon is not convex and counterclockwise';
    }
  }
  return null;
}

export function check(points, res) {
  return validate(points, res) ? { ok: false, text: 'Wrong sum' } : { ok: true, text: 'Matches all-pairs hull' };
}

export function resultsNote(points) {
  const { A, B } = splitInput(points);
  const n = convexHull(A).length;
  const m = convexHull(B).length;
  return `A has ${A.length} points (${n} hull corners), B has ${B.length} (${m} hull corners). The sum of two convex polygons has at most ${n} + ${m} = ${n + m} corners.`;
}
