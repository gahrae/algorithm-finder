// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { distanceMatrix, tourLength } from './geometry.js';
import { createTrace } from '../../lib/trace.js';

export const meta = {
  id: 'brute-force',
  name: 'Brute force',
  exact: true,
  maxN: 10,
};

export const pseudocode = [
  'fix city 0 as the start',
  'best ← ∞',
  'for each ordering P of cities 1 … n−1:',
  '    L ← length of tour 0, P, back to 0',
  '    if L < best:',
  '        best ← L; bestTour ← tour',
  'return bestTour',
];

/** Try every tour that starts at city 0. (n-1)! tours, so only for tiny n. */
export function solve(points) {
  const n = points.length;
  if (n > meta.maxN) {
    return { error: `Brute force is limited to ${meta.maxN} points (${n} given).` };
  }
  const d = distanceMatrix(points);
  const trace = createTrace(600);
  if (n < 2) {
    const tour = points.map((_, i) => i);
    return { tour, length: 0, trace: trace.finish({ tour, line: 7, note: 'Nothing to order.' }), stats: { tours: 1 } };
  }

  const rest = Array.from({ length: n - 1 }, (_, i) => i + 1);
  let best = Infinity;
  let bestTour = null;
  let tours = 0;
  trace.push({ line: 1, highlight: [0], note: 'Every tour is a cycle, so we can always start at city 0.' });

  // Heap's algorithm generates every permutation of `rest` by single swaps.
  const c = new Array(rest.length).fill(0);
  const visit = () => {
    tours++;
    const tour = [0, ...rest];
    const L = tourLength(tour, d);
    const improved = L < best;
    if (improved) {
      best = L;
      bestTour = tour;
    }
    trace.push({
      line: improved ? 6 : 4,
      tour,
      ghost: bestTour,
      vars: { tried: tours, L: L.toFixed(1), best: best.toFixed(1) },
      note: improved ? `New best: ${L.toFixed(1)}` : `Tour ${tours}: ${L.toFixed(1)}`,
    });
  };
  visit();
  let i = 0;
  while (i < rest.length) {
    if (c[i] < i) {
      const j = i % 2 === 0 ? 0 : c[i];
      [rest[j], rest[i]] = [rest[i], rest[j]];
      visit();
      c[i]++;
      i = 0;
    } else {
      c[i] = 0;
      i++;
    }
  }

  const result = trace.finish({
    line: 7,
    tour: bestTour,
    vars: { tried: tours, best: best.toFixed(1) },
    note: `Checked all ${tours} tours. Shortest: ${best.toFixed(1)}`,
  });
  return { tour: bestTour, length: best, trace: result, stats: { tours } };
}
