// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// A plain shortest-augmenting-path maximum flow, used to count disjoint paths.
import { residual, room, push, sourceSide } from '../network-flow/flow.js';

/**
 * Maximum flow from s to t in `graph` (edges carry capacities in w), stopping
 * early once it reaches `limit`. Returns the value, the s side of a minimum
 * cut (only meaningful when the limit was not hit) and the arcs scanned.
 */
export function maxFlow(graph, s, t, limit = Infinity) {
  const R = residual(graph);
  let value = 0;
  let scanned = 0;
  while (value < limit) {
    const via = new Array(R.n).fill(null);
    const seen = new Uint8Array(R.n);
    seen[s] = 1;
    const queue = [s];
    for (let head = 0; head < queue.length && !seen[t]; head++) {
      for (const a of R.adj[queue[head]]) {
        scanned++;
        if (room(a) > 0 && !seen[a.to]) {
          seen[a.to] = 1;
          via[a.to] = a;
          queue.push(a.to);
        }
      }
    }
    if (!seen[t]) break;
    let b = Infinity;
    for (let v = t; v !== s; v = via[v].from) b = Math.min(b, room(via[v]));
    for (let v = t; v !== s; v = via[v].from) push(via[v], b);
    value += b;
  }
  return { value, side: sourceSide(R, s), scanned };
}
