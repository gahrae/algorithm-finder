// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { distanceMatrix, tourLength } from './geometry.js';
import { createTrace } from '../../lib/trace.js';

export const meta = {
  id: 'nearest-insertion',
  name: 'Nearest insertion',
  exact: false,
  maxN: 2000,
};

export const pseudocode = [
  'tour ← [city 0, the city closest to it]',
  'while some city is outside the tour:',
  '    c ← the outside city closest to any city in the tour',
  '    find the tour edge (a, b) where d(a,c) + d(c,b) − d(a,b) is smallest',
  '    insert c between a and b',
  'return tour',
];

/**
 * Grow a cycle one city at a time. `near[v]` keeps each outside city's
 * distance to the tour, so choosing c is O(n); the insertion scan is O(n);
 * total O(n^2).
 */
export function solve(points) {
  const n = points.length;
  const d = distanceMatrix(points);
  const trace = createTrace(1500);
  if (n <= 2) {
    const tour = points.map((_, i) => i);
    return { tour, length: tourLength(tour, d), trace: trace.finish({ tour, line: 6 }), stats: {} };
  }

  const inTour = new Uint8Array(n);
  const near = new Float64Array(n).fill(Infinity);
  let second = 1;
  for (let v = 2; v < n; v++) if (d[0][v] < d[0][second]) second = v;
  const tour = [0, second];
  for (const t of tour) {
    inTour[t] = 1;
    for (let v = 0; v < n; v++) near[v] = Math.min(near[v], d[t][v]);
  }
  trace.push({ line: 1, tour: [...tour], note: `Start with city 0 and its closest neighbour, ${second}.` });

  while (tour.length < n) {
    let c = -1;
    for (let v = 0; v < n; v++) if (!inTour[v] && (c === -1 || near[v] < near[c])) c = v;

    let bestPos = 0;
    let bestCost = Infinity;
    for (let i = 0; i < tour.length; i++) {
      const a = tour[i];
      const b = tour[(i + 1) % tour.length];
      const cost = d[a][c] + d[c][b] - d[a][b];
      if (cost < bestCost) {
        bestCost = cost;
        bestPos = i;
      }
    }
    const a = tour[bestPos];
    const b = tour[(bestPos + 1) % tour.length];
    trace.push({
      line: 4,
      tour: [...tour],
      highlight: [c],
      candidates: [
        [a, c],
        [c, b],
      ],
      vars: { c, between: `${a}–${b}`, 'added length': bestCost.toFixed(1) },
      note: `City ${c} is closest to the tour. Cheapest place for it: between ${a} and ${b}.`,
    });
    tour.splice(bestPos + 1, 0, c);
    inTour[c] = 1;
    for (let v = 0; v < n; v++) if (d[c][v] < near[v]) near[v] = d[c][v];
  }

  const length = tourLength(tour, d);
  const result = trace.finish({ line: 6, tour, vars: { length: length.toFixed(1) }, note: `Done. Length ${length.toFixed(1)}.` });
  return { tour, length, trace: result, stats: {} };
}
