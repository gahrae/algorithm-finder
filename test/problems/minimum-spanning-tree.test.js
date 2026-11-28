// Every number quoted in the minimum spanning tree page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/minimum-spanning-tree/index.js';
import { mulberry32 } from '../../src/lib/rng.js';

const algo = (id) => pm.algorithms.find((a) => a.meta.id === id);
const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (id, preset) => algo(id).solve(input(preset));
const s = (id, preset) => run(id, preset).summary;

describe('Minimum spanning tree claims', () => {
  it('all presets stay inside the 600 x 400 drawing area', () => {
    for (const p of pm.presets) for (const n of p.input().nodes) {
      expect(n.x).toBeGreaterThanOrEqual(14); expect(n.x).toBeLessThanOrEqual(586);
      expect(n.y).toBeGreaterThanOrEqual(14); expect(n.y).toBeLessThanOrEqual(386);
    }
  });
  it('town: all three find 8 edges of weight 38; Kruskal and Prim add them in a different order; Borůvka takes 2 rounds', () => {
    for (const id of ['kruskal', 'prim', 'boruvka']) expect(s(id, 'town')).toMatchObject({ 'Total weight': 38, 'Tree edges': 8 });
    expect(run('kruskal', 'town').tree).not.toEqual(run('prim', 'town').tree);
    expect([...run('kruskal', 'town').tree].sort()).toEqual([...run('prim', 'town').tree].sort());
    expect(s('boruvka', 'town').Rounds).toBe(2);
  });
  it('complete: Kruskal looks at 11 of 45 edges (34 never); lazy Prim pushes and pops all 45 for 9 tree edges', () => {
    expect(s('kruskal', 'complete')).toMatchObject({ 'Edges examined': 11, 'Edges sorted': 45, 'Tree edges': 9 });
    expect(s('prim', 'complete')).toMatchObject({ 'Edges examined': 45, 'Heap pushes': 45, 'Tree edges': 9 });
  });
  it('complete: Borůvka needs 2 rounds for 10 vertices, below ceil(log2 10) = 4', () => {
    expect(s('boruvka', 'complete').Rounds).toBe(2);
    expect(Math.ceil(Math.log2(10))).toBe(4);
  });
  it('chain: Borůvka needs 3 rounds for 8 vertices and 21 edge looks; Kruskal looks at 7', () => {
    expect(s('boruvka', 'chain')).toMatchObject({ Rounds: 3, 'Edges examined': 21 });
    expect(s('kruskal', 'chain')['Edges examined']).toBe(7);
  });
  it('islands: Kruskal returns a forest of two trees; Prim starts twice', () => {
    const k = run('kruskal', 'islands');
    expect(k.tree.length).toBe(input('islands').nodes.length - 2);
    expect(s('prim', 'islands').Starts).toBe(2);
  });
  it('negative: the tree weighs 15', () => {
    for (const id of ['kruskal', 'prim', 'boruvka']) expect(s(id, 'negative')['Total weight']).toBe(15);
  });
  it('ties: every algorithm returns a valid tree of weight 8 when all weights are equal', () => {
    for (const id of ['kruskal', 'prim', 'boruvka']) {
      const g = input('ties');
      const r = algo(id).solve(g);
      expect(pm.validate(g, r)).toBeNull();
      expect(r.weight).toBe(8);
    }
  });
  it('random graphs: all three agree with the independent O(V²) weight, including ties and pieces', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const r = mulberry32(seed);
      const n = 2 + Math.floor(r() * 12);
      const nodes = Array.from({ length: n }, (_, i) => ({ x: 20 + r() * 560, y: 20 + r() * 360, label: String(i) }));
      const edges = [];
      const m = Math.floor(r() * 3 * n);
      for (let k = 0; k < m; k++) edges.push({ u: Math.floor(r() * n), v: Math.floor(r() * n), w: Math.floor(r() * 7) - 2 });
      const g = { nodes, edges, directed: false };
      for (const a of pm.algorithms) expect(pm.validate(g, a.solve(structuredClone(g))), `${a.meta.id} seed ${seed}`).toBeNull();
    }
  });
});
