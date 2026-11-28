// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { readParams, counter, makeTrace, result, edgeKey } from './graphs.js';

export const meta = { id: 'pairing-regular', name: 'Random d-regular graph (pairing model)' };

export const pseudocode = [
  'give each vertex d points, n·d points in all',
  'pair up the points at random (shuffle, then take them two at a time)',
  'each pair of points joins their two vertices',
  'if that makes a loop or a repeated edge: start again',
  'return the graph',
];

export const MAX_TRIES = 500;

/** Configuration (pairing) model with restarts: every vertex gets degree exactly d. */
export function solve(input) {
  const { n, d, seed } = readParams(input);
  if (d >= n && n > 0) return { error: `Degree d must be less than n (${n}).` };
  if ((n * d) % 2) return { error: `n × d must be even (here ${n} × ${d} = ${n * d}), since every edge uses two points.` };
  const rng = counter(seed);
  const trace = makeTrace();
  for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
    const points = [];
    for (let v = 0; v < n; v++) for (let k = 0; k < d; k++) points.push(v);
    for (let i = points.length - 1; i > 0; i--) {
      const j = rng.int(i + 1);
      [points[i], points[j]] = [points[j], points[i]];
    }
    const edges = [];
    const seen = new Set();
    let bad = null;
    for (let i = 0; i < points.length; i += 2) {
      const [u, v] = [points[i], points[i + 1]];
      if (u === v || seen.has(edgeKey(u, v))) {
        bad = [u, v];
        break;
      }
      seen.add(edgeKey(u, v));
      edges.push(u < v ? [u, v] : [v, u]);
      trace.push({ n, edges: edges.map((e) => [...e]), hot: [u, v], line: 3, note: `Attempt ${attempt}: points pair up vertices ${u} and ${v}.`, vars: { attempt, edges: edges.length } });
    }
    if (!bad) return result(trace, n, edges, rng.draws, 5, `Every vertex has degree ${d}, after ${attempt} attempt${attempt === 1 ? '' : 's'}.`, { degree: d }, { Attempts: attempt });
    trace.push({ n, edges: edges.map((e) => [...e]), rejected: bad, line: 4, note: bad[0] === bad[1] ? `Attempt ${attempt}: a loop at vertex ${bad[0]}. Start again.` : `Attempt ${attempt}: edge ${bad[0]}–${bad[1]} would appear twice. Start again.`, vars: { attempt, edges: edges.length } });
  }
  return { error: `No simple graph after ${MAX_TRIES} attempts; the pairing model restarts too often for this degree.` };
}
