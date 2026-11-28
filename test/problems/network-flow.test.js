// Every number quoted in the network flow page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/network-flow/index.js';
import { mulberry32 } from '../../src/lib/rng.js';

const algo = (id) => pm.algorithms.find((a) => a.meta.id === id);
const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (id, preset) => {
  const g = input(preset);
  return algo(id).solve(g, g.s, g.t);
};
const sum = (id, preset) => run(id, preset).summary;

describe('network flow claims', () => {
  it('pipes: maximum 19; Ford-Fulkerson takes 6 paths', () => {
    for (const a of pm.algorithms) expect(sum(a.meta.id, 'pipes')['Max flow']).toBe(19);
    expect(sum('ford-fulkerson', 'pipes')['Augmenting paths']).toBe(6);
  });
  it('mixed: depth-first 11 paths and 115 scans; Edmonds-Karp 4 and 37; Dinitz 136 scans', () => {
    expect(sum('ford-fulkerson', 'mixed')).toMatchObject({ 'Augmenting paths': 11, 'Arcs scanned': 115 });
    expect(sum('edmonds-karp', 'mixed')).toMatchObject({ 'Augmenting paths': 4, 'Arcs scanned': 37 });
    expect(sum('dinic', 'mixed')['Arcs scanned']).toBe(136);
  });
  it('thin pipe: flow 200; depth-first 4 paths; Edmonds-Karp 2, still 2 with capacities of a million', () => {
    expect(sum('ford-fulkerson', 'thin-pipe')).toMatchObject({ 'Max flow': 200, 'Augmenting paths': 4 });
    expect(sum('edmonds-karp', 'thin-pipe')).toMatchObject({ 'Max flow': 200, 'Augmenting paths': 2 });
    const g = input('thin-pipe');
    g.edges = g.edges.map((e) => (e.w === 100 ? { ...e, w: 1e6 } : e));
    expect(algo('edmonds-karp').solve(g, g.s, g.t).summary['Augmenting paths']).toBe(2);
  });
  it('matching: flow 5; depth-first scans 61 arcs, Edmonds-Karp 105; Dinitz uses 2 phases', () => {
    for (const a of pm.algorithms) expect(sum(a.meta.id, 'matching')['Max flow']).toBe(5);
    expect(sum('ford-fulkerson', 'matching')['Arcs scanned']).toBe(61);
    expect(sum('edmonds-karp', 'matching')['Arcs scanned']).toBe(105);
    expect(sum('dinic', 'matching')).toMatchObject({ Phases: 2, 'Augmenting paths': 5 });
  });
  it('grid: Dinitz 2 phases and 4 paths', () => {
    expect(sum('dinic', 'grid')).toMatchObject({ Phases: 2, 'Augmenting paths': 4 });
  });
  it('all three agree on random networks and prove their answers with a cut', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const r = mulberry32(seed);
      const n = 7;
      const edges = [];
      for (let k = 0; k < 16; k++) {
        const u = Math.floor(r() * n);
        const v = Math.floor(r() * n);
        if (u !== v) edges.push({ u, v, w: Math.floor(r() * 12) });
      }
      const g = { nodes: Array.from({ length: n }, (_, i) => ({ x: i, y: 0 })), edges, directed: seed % 3 !== 0, s: 0, t: n - 1 };
      const values = pm.algorithms.map((a) => {
        const res = a.solve(structuredClone(g), 0, n - 1);
        expect(pm.validate(g, res)).toBeNull();
        return res.value;
      });
      expect(new Set(values).size).toBe(1);
    }
  });
});
