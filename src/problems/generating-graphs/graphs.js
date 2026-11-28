// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for the graph generators: reading the parameters, the
// trace, and simple facts about the result (components, degrees).
import { createTrace } from '../../lib/trace.js';
import { mulberry32 } from '../../lib/rng.js';

export const MAX_N = 60;

export function readParams(input) {
  const int = (v, d) => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : d);
  return {
    n: Math.max(0, Math.min(MAX_N, int(input.n, 0))),
    p: Math.max(0, Math.min(1, Number.isFinite(Number(input.p)) ? Number(input.p) : 0)),
    m: Math.max(0, int(input.m, 0)),
    d: Math.max(0, int(input.d, 0)),
    seed: int(input.seed, 1),
  };
}

/** A seeded random source that counts how many numbers it hands out. */
export function counter(seed) {
  const r = mulberry32(seed);
  const c = { draws: 0 };
  c.random = () => {
    c.draws++;
    return r();
  };
  c.int = (k) => Math.floor(c.random() * k);
  return c;
}

/** Number of connected components (union–find). */
export function components(n, edges) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  let count = n;
  for (const [u, v] of edges) {
    const a = find(u);
    const b = find(v);
    if (a !== b) {
      parent[a] = b;
      count--;
    }
  }
  return count;
}

export function degrees(n, edges) {
  const deg = new Array(n).fill(0);
  for (const [u, v] of edges) {
    deg[u]++;
    deg[v]++;
  }
  return deg;
}

export const edgeKey = (u, v) => (u < v ? `${u},${v}` : `${v},${u}`);

export function makeTrace() {
  return createTrace(1500);
}

/** The result every generator returns; `promise` lists what this generator guarantees. */
export function result(trace, n, edges, draws, line, note, promise = {}, extra = {}) {
  const deg = degrees(n, edges);
  const comps = components(n, edges);
  return {
    n,
    edges,
    promise,
    summary: { Edges: edges.length, Components: comps, 'Max degree': n ? Math.max(...deg) : 0, 'Random numbers': draws, ...extra },
    trace: trace.finish({ n, edges: edges.map((e) => [...e]), line, note, vars: { edges: edges.length, components: comps } }),
  };
}
