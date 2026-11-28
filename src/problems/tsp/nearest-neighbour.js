// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { distanceMatrix, tourLength } from './geometry.js';
import { createTrace } from '../../lib/trace.js';

export const meta = {
  id: 'nearest-neighbour',
  name: 'Nearest neighbour',
  exact: false,
  maxN: 5000,
};

export const pseudocode = [
  'current ← start city; tour ← [current]',
  'while some city is unvisited:',
  '    next ← the unvisited city closest to current',
  '    append next to tour; current ← next',
  'return to the start city',
];

/** Always walk to the closest city not yet visited. O(n^2). */
export function solve(points, { start = 0 } = {}) {
  const n = points.length;
  const d = distanceMatrix(points);
  const trace = createTrace(1500);
  if (n === 0) return { tour: [], length: 0, trace: trace.finish({ line: 5 }), stats: {} };
  start = Math.min(Math.max(0, start), n - 1);

  const visited = new Uint8Array(n);
  const tour = [start];
  visited[start] = 1;
  let current = start;
  trace.push({ line: 1, path: [start], highlight: [start], note: `Start at city ${start}.` });

  while (tour.length < n) {
    let next = -1;
    for (let v = 0; v < n; v++) {
      if (!visited[v] && (next === -1 || d[current][v] < d[current][next])) next = v;
    }
    trace.push({
      line: 3,
      path: [...tour],
      candidate: [current, next],
      highlight: [current],
      vars: { current, next, step: d[current][next].toFixed(1) },
      note: `Closest unvisited city to ${current} is ${next}.`,
    });
    visited[next] = 1;
    tour.push(next);
    current = next;
  }

  const length = tourLength(tour, d);
  const result = trace.finish({
    line: 5,
    tour,
    candidate: [current, start],
    vars: { length: length.toFixed(1) },
    note: `All cities visited; the closing edge back to ${start} is often the longest. Length ${length.toFixed(1)}.`,
  });
  return { tour, length, trace: result, stats: {} };
}
