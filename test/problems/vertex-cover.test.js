// Every number quoted in the vertex cover page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/vertex-cover/index.js';
import { mulberry32 } from '../../src/lib/rng.js';

const algo = (id) => pm.algorithms.find((a) => a.meta.id === id);
const preset = (id) => pm.presets.find((p) => p.id === id).input();
const run = (id, p) => algo(id).solve(preset(p));
const size = (id, p) => run(id, p).size;

describe('vertex cover claims', () => {
  it('presets stay inside the 600 x 400 drawing area', () => {
    for (const p of pm.presets) for (const n of p.input().nodes) {
      expect(n.x).toBeGreaterThanOrEqual(20); expect(n.x).toBeLessThanOrEqual(580);
      expect(n.y).toBeGreaterThanOrEqual(20); expect(n.y).toBeLessThanOrEqual(380);
    }
  });

  it('branch and bound: 16 in 99 calls on the 30-vertex network, 2,171 calls on the 50-vertex one', () => {
    expect(run('branch-and-bound', 'network')).toMatchObject({ size: 16, stats: { calls: 99 } });
    expect(run('branch-and-bound', 'network-50')).toMatchObject({ size: 29, stats: { calls: 2171 } });
  });

  it('branch and bound: its first cover is the greedy one; on the trap graph 8 first, optimum 6 within 19 calls', () => {
    for (const p of pm.presets) expect(run('branch-and-bound', p.id).stats.first, p.id).toBe(size('greedy-degree', p.id));
    expect(run('branch-and-bound', 'greedy-trap')).toMatchObject({ size: 6, stats: { first: 8, calls: 19 } });
  });

  it('branch and bound refuses graphs over 50 vertices', () => {
    const g = { nodes: Array.from({ length: 51 }, (_, i) => ({ x: 20 + i * 10, y: 200 })), edges: [], directed: false };
    expect(algo('branch-and-bound').solve(g).error).toMatch(/limited to 50/);
  });

  it('matching: 13 matching edges and 26 vertices on the 30-vertex network; never more than twice the optimum', () => {
    expect(run('matching', 'network')).toMatchObject({ size: 26, stats: { matched: 13 } });
    for (const p of pm.presets) expect(size('matching', p.id), p.id).toBeLessThanOrEqual(2 * size('branch-and-bound', p.id));
    expect(size('matching', 'greedy-trap')).toBe(10);
  });

  it('matching: every vertex of K(3,3) (6, optimum 3); 2 on the star where the hub alone covers', () => {
    expect(size('matching', 'k33')).toBe(6);
    expect(size('branch-and-bound', 'k33')).toBe(3);
    expect(size('matching', 'star')).toBe(2);
    expect(size('greedy-degree', 'star')).toBe(1);
  });

  it('greedy: optimal on star, K(3,3), Petersen, grid and the 30-vertex network', () => {
    for (const p of ['star', 'k33', 'petersen', 'grid', 'network']) expect(size('greedy-degree', p), p).toBe(size('branch-and-bound', p));
    expect(size('greedy-degree', 'network')).toBe(16);
    expect(size('branch-and-bound', 'petersen')).toBe(6); // 10 vertices minus independence number 4
  });

  it('greedy: takes all 8 top vertices of the trap graph against 6; 5 on the spider; 30 against 29 on the 50-vertex network', () => {
    expect(run('greedy-degree', 'greedy-trap').vertices).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(size('branch-and-bound', 'greedy-trap')).toBe(6);
    expect(size('greedy-degree', 'spider')).toBe(5);
    expect(size('greedy-degree', 'network-50')).toBe(30);
  });

  it('leaf rule: 4 middle vertices on the spider, 29 on the 50-vertex network, 8 on the trap graph', () => {
    expect(run('leaf-rule', 'spider').vertices).toEqual([1, 3, 5, 7]);
    expect(size('branch-and-bound', 'spider')).toBe(4);
    expect(size('leaf-rule', 'network-50')).toBe(29);
    expect(size('leaf-rule', 'greedy-trap')).toBe(8);
  });

  it('leaf rule is optimal on random trees, and branch and bound agrees with brute force on small graphs', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const r = mulberry32(seed);
      const n = 2 + Math.floor(r() * 12);
      const nodes = Array.from({ length: n }, (_, i) => ({ x: 30 + i * 40, y: 200 }));
      const tree = { nodes, edges: Array.from({ length: n - 1 }, (_, i) => ({ u: i + 1, v: Math.floor(r() * (i + 1)), w: 1 })), directed: false };
      expect(algo('leaf-rule').solve(tree).size).toBe(algo('branch-and-bound').solve(tree).size);
      const edges = [];
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (r() < 0.35) edges.push({ u: a, v: b, w: 1 });
      const g = { nodes, edges, directed: false };
      let best = n;
      for (let mask = 0; mask < 1 << n; mask++) {
        const k = mask.toString(2).replace(/0/g, '').length;
        if (k < best && edges.every((e) => (mask >> e.u) & 1 || (mask >> e.v) & 1)) best = k;
      }
      expect(algo('branch-and-bound').solve(g).size).toBe(best);
    }
  });
});
