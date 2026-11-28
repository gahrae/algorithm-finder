// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { distanceMatrix } from './geometry.js';
import { createTrace } from '../../lib/trace.js';

export const meta = {
  id: 'held-karp',
  name: 'Held–Karp dynamic programming',
  exact: true,
  maxN: 16,
};

export const pseudocode = [
  'C[{0, j}, j] ← dist(0, j) for every city j ≠ 0',
  'for subset size s = 3 … n:',
  '    for each subset S containing 0, with |S| = s:',
  '        for each j in S, j ≠ 0:',
  '            C[S, j] ← min over k in S−{j}, k ≠ 0, of C[S−{j}, k] + dist(k, j)',
  'best ← min over j of C[all, j] + dist(j, 0)',
  'follow the stored choices backwards to rebuild the tour',
];

/**
 * C[S][j] = length of the shortest path that starts at city 0, visits exactly
 * the cities in S, and ends at j. City 0 is implicit, so S is a bitmask over
 * cities 1..n-1. O(n^2 2^n) time and O(n 2^n) memory.
 */
export function solve(points) {
  const n = points.length;
  if (n > meta.maxN) {
    return { error: `Held–Karp is limited to ${meta.maxN} points here (${n} given); memory grows as n·2ⁿ.` };
  }
  const trace = createTrace(400);
  if (n < 3) {
    const tour = points.map((_, i) => i);
    const d = distanceMatrix(points);
    const length = n === 2 ? 2 * d[0][1] : 0;
    return { tour, length, trace: trace.finish({ tour, line: 6 }), stats: { states: 0 } };
  }
  const d = distanceMatrix(points);
  const m = n - 1; // cities 1..n-1 map to bits 0..m-1
  const full = (1 << m) - 1;
  const C = new Float64Array((1 << m) * m).fill(Infinity);
  const P = new Int8Array((1 << m) * m).fill(-1);
  const at = (S, j) => S * m + j;

  for (let j = 0; j < m; j++) C[at(1 << j, j)] = d[0][j + 1];
  trace.push({
    line: 1,
    edges: Array.from({ length: m }, (_, j) => [0, j + 1]),
    highlight: [0],
    note: 'Base case: the cost of going straight from city 0 to each other city.',
  });

  // Rebuild the best path for state (S, j), for drawing.
  const pathOf = (S, j) => {
    const path = [];
    while (j !== -1) {
      path.push(j + 1);
      const k = P[at(S, j)];
      S &= ~(1 << j);
      j = k;
    }
    path.push(0);
    return path.reverse();
  };

  let states = m;
  // Visit subsets in order of size, so smaller subsets are always ready.
  const bySize = Array.from({ length: m + 1 }, () => []);
  for (let S = 1; S <= full; S++) bySize[popcount(S)].push(S);

  for (let size = 2; size <= m; size++) {
    let layerBest = Infinity;
    let layerState = null;
    for (const S of bySize[size]) {
      for (let j = 0; j < m; j++) {
        if (!(S & (1 << j))) continue;
        const prev = S & ~(1 << j);
        let best = Infinity;
        let arg = -1;
        for (let k = 0; k < m; k++) {
          if (!(prev & (1 << k))) continue;
          const v = C[at(prev, k)] + d[k + 1][j + 1];
          if (v < best) {
            best = v;
            arg = k;
          }
        }
        C[at(S, j)] = best;
        P[at(S, j)] = arg;
        states++;
        if (best < layerBest) {
          layerBest = best;
          layerState = [S, j];
        }
      }
    }
    trace.push({
      line: 5,
      path: pathOf(...layerState),
      vars: { 'subset size': size + 1, 'states so far': states },
      note: `Filled every subset of ${size + 1} cities. Shown: the cheapest path found for this size, which later layers may or may not extend.`,
    });
  }

  let best = Infinity;
  let last = -1;
  for (let j = 0; j < m; j++) {
    const v = C[at(full, j)] + d[j + 1][0];
    if (v < best) {
      best = v;
      last = j;
    }
  }
  const tour = pathOf(full, last);
  const result = trace.finish({
    line: 7,
    tour,
    vars: { states, best: best.toFixed(1) },
    note: `Optimal tour: ${best.toFixed(1)}, from ${states.toLocaleString()} table entries.`,
  });
  return { tour, length: best, trace: result, stats: { states } };
}

function popcount(x) {
  let c = 0;
  while (x) {
    x &= x - 1;
    c++;
  }
  return c;
}
