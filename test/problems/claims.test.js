// Each preset backs a claim on a page. These tests check the claim holds.
import { describe, it, expect } from 'vitest';
import { presets as tspPresets } from '../../src/problems/tsp/presets.js';
import { presets as graphPresets } from '../../src/problems/shortest-path/presets.js';
import * as nn from '../../src/problems/tsp/nearest-neighbour.js';
import * as ni from '../../src/problems/tsp/nearest-insertion.js';
import * as mst from '../../src/problems/tsp/mst-double-tree.js';
import * as twoOpt from '../../src/problems/tsp/two-opt.js';
import * as heldKarp from '../../src/problems/tsp/held-karp.js';
import * as bfs from '../../src/problems/shortest-path/bfs.js';
import * as dijkstra from '../../src/problems/shortest-path/dijkstra.js';
import * as aStar from '../../src/problems/shortest-path/a-star.js';
import * as bellmanFord from '../../src/problems/shortest-path/bellman-ford.js';
import * as dag from '../../src/problems/shortest-path/dag.js';

const pts = (id) => tspPresets.find((p) => p.id === id).input();
const g = (id) => graphPresets.find((p) => p.id === id).input();
const run = (algo, id) => {
  const graph = g(id);
  return algo.solve(graph, graph.s, graph.t);
};

describe('TSP presets', () => {
  it('points stay inside the 600 x 400 drawing area', () => {
    for (const p of tspPresets) for (const q of p.input()) {
      expect(q.x).toBeGreaterThanOrEqual(0); expect(q.x).toBeLessThanOrEqual(600);
      expect(q.y).toBeGreaterThanOrEqual(0); expect(q.y).toBeLessThanOrEqual(400);
    }
  });
  it('zigzag: nearest neighbour crosses back and forth, and 2-opt fixes it', () => {
    const p = pts('zigzag');
    expect(nn.solve(p).tour).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(nn.solve(p).length / heldKarp.solve(p).length).toBeGreaterThan(1.25);
    expect(twoOpt.solve(p).length).toBeCloseTo(heldKarp.solve(p).length, 6);
  });
  it('clusters: nearest neighbour beats insertion', () => {
    expect(nn.solve(pts('clusters')).length).toBeLessThan(ni.solve(pts('clusters')).length);
  });
  it('random-200: double tree is beaten by nearest neighbour, 2-opt beats both', () => {
    const p = pts('random-200');
    expect(mst.solve(p).length).toBeGreaterThan(nn.solve(p).length);
    expect(twoOpt.solve(p).length).toBeLessThan(nn.solve(p).length);
  });
  it('random-20: nearest insertion is about 17% shorter than nearest neighbour', () => {
    const ratio = ni.solve(pts('random-20')).length / nn.solve(pts('random-20')).length;
    expect(ratio).toBeGreaterThan(0.81);
    expect(ratio).toBeLessThan(0.85);
  });
  it('random-200: nearest neighbour is about 22% longer than 2-opt', () => {
    const ratio = nn.solve(pts('random-200')).length / twoOpt.solve(pts('random-200')).length;
    expect(ratio).toBeGreaterThan(1.19);
    expect(ratio).toBeLessThan(1.25);
  });
  it('random-20 is beyond the Held–Karp limit; small-10 is within it', () => {
    expect(heldKarp.solve(pts('random-20')).error).toBeTruthy();
    expect(heldKarp.solve(pts('small-10')).error).toBeUndefined();
  });
});

describe('graph presets', () => {
  it('city: BFS takes fewer edges but a heavier path than Dijkstra', () => {
    const b = run(bfs, 'city');
    const d = run(dijkstra, 'city');
    expect(b.path.length).toBeLessThan(d.path.length);
    expect(b.distance).toBeGreaterThan(d.distance);
  });
  it('grid: A* settles fewer vertices than Dijkstra, same distance, and Bellman–Ford relaxes far more edges', () => {
    const a = run(aStar, 'grid');
    const d = run(dijkstra, 'grid');
    expect(a.distance).toBe(d.distance);
    expect(a.warning).toBeNull();
    expect(a.stats.settled).toBeLessThan(d.stats.settled);
    expect(run(bellmanFord, 'grid').stats.relaxations).toBeGreaterThan(2 * d.stats.relaxations);
  });
  it('unweighted: A* with a zero estimate settles exactly what Dijkstra does', () => {
    expect(run(aStar, 'unweighted').stats.settled).toBe(run(dijkstra, 'unweighted').stats.settled);
  });
  it('negative-edge: Dijkstra is wrong, Bellman–Ford is right', () => {
    expect(run(dijkstra, 'negative-edge').distance).toBe(7);
    expect(run(bellmanFord, 'negative-edge').distance).toBe(6);
    expect(run(dag, 'negative-edge').distance).toBe(6);
  });
  it('negative-cycle: Bellman–Ford finds it; the DAG method refuses', () => {
    expect(run(bellmanFord, 'negative-cycle').negativeCycle.length).toBe(3);
    expect(run(dag, 'negative-cycle').error).toMatch(/cycle/);
  });
  it('dag: DAG method matches Bellman–Ford', () => {
    expect(run(dag, 'dag').distance).toBe(run(bellmanFord, 'dag').distance);
  });
  it('shortcut: A* warns and returns a longer path than Dijkstra', () => {
    const a = run(aStar, 'shortcut');
    expect(a.warning).toBeTruthy();
    expect(a.distance).toBeGreaterThan(run(dijkstra, 'shortcut').distance);
  });
});
