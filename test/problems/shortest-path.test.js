import { describe, it, expect } from 'vitest';
import { mulberry32 } from '../../src/lib/rng.js';
import { pathWeight } from '../../src/problems/shortest-path/graph.js';
import * as bfs from '../../src/problems/shortest-path/bfs.js';
import * as dijkstra from '../../src/problems/shortest-path/dijkstra.js';
import * as aStar from '../../src/problems/shortest-path/a-star.js';
import * as bellmanFord from '../../src/problems/shortest-path/bellman-ford.js';
import * as dag from '../../src/problems/shortest-path/dag.js';

/** Floyd–Warshall as an independent oracle. */
function floyd(graph) {
  const n = graph.nodes.length;
  const d = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  for (const e of graph.edges) {
    d[e.u][e.v] = Math.min(d[e.u][e.v], e.w);
    if (!graph.directed) d[e.v][e.u] = Math.min(d[e.v][e.u], e.w);
  }
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j];
  return d;
}

/** Random geometric graph; weights are at least the drawn length so A* is admissible. */
function randomGraph(n, m, seed, { directed = false, negative = false, dagOnly = false } = {}) {
  const r = mulberry32(seed);
  const nodes = Array.from({ length: n }, () => ({ x: Math.round(r() * 400), y: Math.round(r() * 400) }));
  const edges = [];
  for (let k = 0; k < m; k++) {
    let u = Math.floor(r() * n);
    let v = Math.floor(r() * n);
    if (u === v) continue;
    if (dagOnly && u > v) [u, v] = [v, u];
    const len = Math.hypot(nodes[u].x - nodes[v].x, nodes[u].y - nodes[v].y) / 10;
    const w = negative ? Math.round(r() * 20) - 5 : Math.ceil(len) + Math.floor(r() * 5);
    edges.push({ u, v, w });
  }
  return { nodes, edges, directed: directed || dagOnly, scale: 0.1 };
}

const pathOk = (graph, res, expected) => {
  if (expected === Infinity) return expect(res.path).toEqual([]);
  expect(pathWeight(graph, res.path)).toBe(expected);
};

describe('non-negative weights', () => {
  it('Dijkstra, A* and Bellman–Ford agree with Floyd–Warshall', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const graph = randomGraph(12, 30, seed, { directed: seed % 2 === 0 });
      const oracle = floyd(graph);
      for (const t of [5, 11]) {
        for (const algo of [dijkstra, aStar, bellmanFord]) {
          const res = algo.solve(graph, 0, t);
          expect(res.distance).toBe(oracle[0][t]);
          pathOk(graph, res, oracle[0][t]);
        }
      }
    }
  });

  it('A* never expands more vertices than Dijkstra with an admissible estimate', () => {
    let fewer = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const graph = randomGraph(40, 120, seed);
      const a = aStar.solve(graph, 0, 39);
      const d = dijkstra.solve(graph, 0, 39);
      expect(a.warning).toBeNull();
      expect(a.stats.settled).toBeLessThanOrEqual(d.stats.settled);
      if (a.stats.settled < d.stats.settled) fewer++;
    }
    expect(fewer).toBeGreaterThan(0);
  });
});

describe('BFS', () => {
  it('finds the fewest edges', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const graph = randomGraph(15, 30, seed);
      const unit = { ...graph, edges: graph.edges.map((e) => ({ ...e, w: 1 })) };
      const oracle = floyd(unit);
      const res = bfs.solve(graph, 0, 14);
      expect(res.hops).toBe(oracle[0][14]);
    }
  });
});

describe('negative weights', () => {
  it('Bellman–Ford matches Floyd–Warshall on DAGs with negative edges, and so does the DAG algorithm', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const graph = randomGraph(12, 30, seed, { dagOnly: true, negative: true });
      const oracle = floyd(graph);
      for (const algo of [bellmanFord, dag]) {
        const res = algo.solve(graph, 0, 11);
        expect(res.distance).toBe(oracle[0][11]);
        pathOk(graph, res, oracle[0][11]);
      }
    }
  });

  it('Bellman–Ford reports a reachable negative cycle', () => {
    const graph = {
      directed: true,
      nodes: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }],
      edges: [
        { u: 0, v: 1, w: 1 },
        { u: 1, v: 2, w: 2 },
        { u: 2, v: 1, w: -4 },
        { u: 2, v: 3, w: 1 },
      ],
    };
    const res = bellmanFord.solve(graph, 0, 3);
    expect(res.negativeCycle.sort()).toEqual([1, 2]);
  });

  it('Dijkstra can be wrong with a negative edge, and warns', () => {
    // 0→1 (2), 0→2 (3), 2→1 (−2). True distance to 1 is 1; Dijkstra settles 1 at 2.
    const graph = {
      directed: true,
      nodes: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }],
      edges: [
        { u: 0, v: 1, w: 2 },
        { u: 0, v: 2, w: 3 },
        { u: 2, v: 1, w: -2 },
      ],
    };
    const res = dijkstra.solve(graph, 0, 1);
    expect(res.distance).toBe(2);
    expect(res.warning).toMatch(/negative/);
    expect(bellmanFord.solve(graph, 0, 1).distance).toBe(1);
  });

  it('DAG algorithm rejects cycles and undirected graphs', () => {
    const cyc = { directed: true, nodes: [{ x: 0, y: 0 }, { x: 1, y: 1 }], edges: [{ u: 0, v: 1, w: 1 }, { u: 1, v: 0, w: 1 }] };
    expect(dag.solve(cyc, 0, 1).error).toMatch(/cycle/);
    expect(dag.solve({ ...cyc, directed: false }, 0, 1).error).toMatch(/directed/);
  });
});

describe('traces', () => {
  it('reference real pseudocode lines', () => {
    const graph = randomGraph(10, 25, 3, { directed: true });
    for (const algo of [bfs, dijkstra, aStar, bellmanFord]) {
      for (const step of algo.solve(graph, 0, 9).trace.steps) {
        expect(step.line).toBeGreaterThanOrEqual(1);
        expect(step.line).toBeLessThanOrEqual(algo.pseudocode.length);
      }
    }
  });
});
