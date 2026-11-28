// Every number quoted in the Steiner tree page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/steiner-tree/index.js';
import { terminalsOf } from '../../src/problems/steiner-tree/common.js';
import { mulberry32 } from '../../src/lib/rng.js';

const algo = (id) => pm.algorithms.find((a) => a.meta.id === id);
const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (id, preset) => algo(id).solve(input(preset));
const w = (id, preset) => run(id, preset).weight;

describe('Steiner tree claims', () => {
  it('presets stay inside the 600 x 400 drawing area', () => {
    for (const p of pm.presets) for (const n of p.input().nodes) {
      expect(n.x).toBeGreaterThanOrEqual(14); expect(n.x).toBeLessThanOrEqual(586);
      expect(n.y).toBeGreaterThanOrEqual(14); expect(n.y).toBeLessThanOrEqual(386);
    }
  });
  it('hub: ring links 5, spokes 3; both heuristics 20, optimum 15 after 2 subsets; 5 terminals', () => {
    const g = input('hub');
    expect(terminalsOf(g).length).toBe(5);
    expect(g.edges.filter((e) => e.u === 5 || e.v === 5).every((e) => e.w === 3)).toBe(true);
    expect(g.edges.filter((e) => e.u !== 5 && e.v !== 5).every((e) => e.w === 5)).toBe(true);
    expect(w('kmb', 'hub')).toBe(20);
    expect(w('shortest-path-heuristic', 'hub')).toBe(20);
    expect(run('exact', 'hub').summary).toEqual({ 'Tree weight': 15, 'Steiner vertices': 1, 'Subsets tried': 2 });
  });
  it('two terminals: shortest path, 59; all terminals: spanning tree, 119', () => {
    expect(terminalsOf(input('two-terminals')).length).toBe(2);
    for (const a of pm.algorithms) expect(a.solve(input('two-terminals')).weight).toBe(59);
    for (const a of pm.algorithms) expect(a.solve(input('all-terminals')).weight).toBe(119);
    // 59 really is the shortest path: Dijkstra by brute force over the 9-vertex graph.
    const g = input('two-terminals');
    const d = g.nodes.map((_, i) => (i === 0 ? 0 : Infinity));
    for (let k = 0; k < g.nodes.length; k++) for (const e of g.edges) {
      d[e.v] = Math.min(d[e.v], d[e.u] + e.w);
      d[e.u] = Math.min(d[e.u], d[e.v] + e.w);
    }
    expect(d[8]).toBe(59);
  });
  it('network-15: 10 non-terminals, 1,024 subsets; KMB 102, growing 96 = optimum', () => {
    expect(terminalsOf(input('network-15')).length).toBe(5);
    expect(w('kmb', 'network-15')).toBe(102);
    expect(w('shortest-path-heuristic', 'network-15')).toBe(96);
    expect(run('exact', 'network-15').summary['Subsets tried']).toBe(1024);
    expect(w('exact', 'network-15')).toBe(96);
  });
  it('network-30: 24 non-terminals, exact refuses; growing 86, KMB 87', () => {
    const g = input('network-30');
    expect(g.nodes.length - terminalsOf(g).length).toBe(24);
    expect(run('exact', 'network-30').error).toMatch(/2\^24/);
    expect(w('shortest-path-heuristic', 'network-30')).toBe(86);
    expect(w('kmb', 'network-30')).toBe(87);
  });
  it('random graphs: valid trees, heuristics within 2 − 2/t of the optimum', () => {
    for (let seed = 1; seed <= 150; seed++) {
      const r = mulberry32(seed);
      const n = 2 + Math.floor(r() * 9);
      const nodes = Array.from({ length: n }, (_, i) => ({ x: 100, y: 100, label: String(i), ...(r() < 0.5 ? { terminal: true } : {}) }));
      const edges = [];
      for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) if (r() < 0.5) edges.push({ u, v, w: Math.floor(r() * 10) });
      const g = { nodes, edges, directed: false };
      const opt = algo('exact').solve(g);
      if (opt.error) continue;
      const t = terminalsOf(g).length;
      for (const a of pm.algorithms) {
        const res = a.solve(g);
        expect(pm.validate(g, res)).toBeNull();
        expect(res.weight).toBeGreaterThanOrEqual(opt.weight);
        if (t >= 2) expect(res.weight).toBeLessThanOrEqual((2 - 2 / t) * opt.weight + 1e-9);
      }
    }
  });
});
