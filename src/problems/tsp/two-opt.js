// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { distanceMatrix, tourLength } from './geometry.js';
import { solve as nearestNeighbour } from './nearest-neighbour.js';
import { createTrace } from '../../lib/trace.js';

export const meta = {
  id: 'two-opt',
  name: '2-opt (from nearest neighbour)',
  exact: false,
  maxN: 1500,
};

export const pseudocode = [
  'tour ← a starting tour (here: nearest neighbour)',
  'repeat:',
  '    for each pair of tour edges (a, b) and (c, d):',
  '        if d(a,c) + d(b,d) < d(a,b) + d(c,d):',
  '            reverse the stretch b … c   (swaps the two edges)',
  'until a full pass makes no change',
  'return tour',
];

/**
 * Local search: keep removing two edges and reconnecting the tour the other
 * way while that makes it shorter. Each pass is O(n^2); the number of passes
 * is usually small in practice but has no good worst-case bound.
 */
export function solve(points, { maxPasses = 200 } = {}) {
  const n = points.length;
  const d = distanceMatrix(points);
  const trace = createTrace(1500);
  const start = nearestNeighbour(points);
  const tour = [...start.tour];
  if (n < 4) {
    return { tour, length: tourLength(tour, d), trace: trace.finish({ tour, line: 7 }), stats: { swaps: 0 } };
  }
  trace.push({ line: 1, tour: [...tour], vars: { length: start.length.toFixed(1) }, note: `Starting tour from nearest neighbour: ${start.length.toFixed(1)}.` });

  let swaps = 0;
  let passes = 0;
  let improved = true;
  const eps = 1e-9;
  while (improved && passes < maxPasses) {
    improved = false;
    passes++;
    for (let i = 0; i < n - 1; i++) {
      for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue; // these two edges share a city
        const a = tour[i];
        const b = tour[i + 1];
        const c = tour[j];
        const e = tour[(j + 1) % n];
        const delta = d[a][c] + d[b][e] - d[a][b] - d[c][e];
        if (delta < -eps) {
          trace.push({
            line: 4,
            tour: [...tour],
            removed: [
              [a, b],
              [c, e],
            ],
            candidates: [
              [a, c],
              [b, e],
            ],
            vars: { pass: passes, swaps, saving: (-delta).toFixed(1) },
            note: `Edges ${a}–${b} and ${c}–${e} cross or wander; reconnecting as ${a}–${c}, ${b}–${e} saves ${(-delta).toFixed(1)}.`,
          });
          reverse(tour, i + 1, j);
          swaps++;
          improved = true;
        }
      }
    }
  }

  const length = tourLength(tour, d);
  const result = trace.finish({
    line: 7,
    tour,
    vars: { passes, swaps, length: length.toFixed(1) },
    note: `No improving swap left after ${passes} passes and ${swaps} swaps. Length ${length.toFixed(1)} (started at ${start.length.toFixed(1)}).`,
  });
  return { tour, length, trace: result, stats: { swaps, passes, startLength: start.length } };
}

function reverse(a, i, j) {
  while (i < j) {
    [a[i], a[j]] = [a[j], a[i]];
    i++;
    j--;
  }
}
