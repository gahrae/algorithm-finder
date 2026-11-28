// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The Cuthill–McKee ordering, shared by CM and reverse CM: a breadth-first
// search from a lowest-degree vertex that visits each vertex's unnumbered
// neighbours in order of increasing degree.
/** adj: neighbour sets. onStep(event) is called as vertices are numbered. */
export function cuthillMcKee(adj, onStep = () => {}) {
  const n = adj.length;
  const deg = adj.map((s) => s.size);
  const byDegree = (a, b) => deg[a] - deg[b] || a - b;
  const seen = new Array(n).fill(false);
  const order = [];
  while (order.length < n) {
    // A new component starts at its lowest-degree vertex.
    const start = [...Array(n).keys()].filter((v) => !seen[v]).sort(byDegree)[0];
    seen[start] = true;
    order.push(start);
    onStep({ kind: 'start', v: start, order: [...order], queue: [] });
    for (let head = order.length - 1; head < order.length; head++) {
      const v = order[head];
      const fresh = [...adj[v]].filter((w) => !seen[w]).sort(byDegree);
      for (const w of fresh) {
        seen[w] = true;
        order.push(w);
      }
      onStep({ kind: 'expand', v, added: fresh, order: [...order], queue: order.slice(head + 1) });
    }
  }
  return { order, deg };
}
