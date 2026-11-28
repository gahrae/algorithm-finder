// Every number quoted in the topological sort page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/topological-sort/index.js';
import { mulberry32 } from '../../src/lib/rng.js';

const algo = (id) => pm.algorithms.find((a) => a.meta.id === id);
const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (id, preset) => algo(id).solve(input(preset));
const labels = (preset, vs) => vs.map((v) => input(preset).nodes[v].label).join(', ');

describe('Topological sort claims', () => {
  it('build: Kahn takes 5 rounds; the longest chain is A, D, F, I, J; A, B and C share round 1', () => {
    const res = run('kahn', 'build');
    expect(res.rounds).toBe(5);
    expect(res.order.slice(0, 3).map((v) => input('build').nodes[v].label)).toEqual(['A', 'B', 'C']);
    const g = input('build');
    const id = (l) => g.nodes.findIndex((n) => n.label === l);
    const chain = ['A', 'D', 'F', 'I', 'J'].map(id);
    for (let i = 0; i + 1 < chain.length; i++) expect(g.edges.some((e) => e.u === chain[i] && e.v === chain[i + 1])).toBe(true);
  });
  it('courses: the two orders differ and both are valid; both examine the 10 edges once', () => {
    expect(run('kahn', 'courses').summary.Order).toBe('A, B, C, D, E, F, G, I, H');
    expect(run('dfs', 'courses').summary.Order).toBe('B, E, G, D, A, C, F, I, H');
    expect(input('courses').edges.length).toBe(10);
    for (const id of ['kahn', 'dfs']) {
      expect(run(id, 'courses').summary['Edges examined']).toBe(10);
      expect(pm.validate(input('courses'), run(id, 'courses'))).toBeNull();
    }
  });
  it('chain: 16 steps; Kahn queue at most 1, DFS path 16 deep; same unique order', () => {
    expect(input('chain').nodes.length).toBe(16);
    expect(run('kahn', 'chain').summary['Largest queue or stack']).toBe(1);
    expect(run('dfs', 'chain').summary['Largest queue or stack']).toBe(16);
    expect(run('kahn', 'chain').order).toEqual(run('dfs', 'chain').order);
  });
  it('cycle: Kahn leaves B, C, D, E, G stuck; DFS finds B, C, D after 4 edge looks', () => {
    const k = run('kahn', 'cycle');
    expect(labels('cycle', k.stuck)).toBe('B, C, D, E, G');
    expect(labels('cycle', k.order ?? [])).toBe('');
    const d = run('dfs', 'cycle');
    expect(labels('cycle', d.cycle)).toBe('B, C, D');
    expect(d.summary['Edges examined']).toBe(4);
  });
  it('worked example: Kahn outputs A and F before stopping; removing D → B makes both succeed', () => {
    const steps = run('kahn', 'cycle').trace.steps;
    expect(labels('cycle', steps.at(-1).order)).toBe('A, F');
    const g = input('cycle');
    g.edges = g.edges.filter((e) => !(g.nodes[e.u].label === 'D' && g.nodes[e.v].label === 'B'));
    for (const a of pm.algorithms) {
      const res = a.solve(structuredClone(g));
      expect(res.order).toHaveLength(7);
      expect(pm.validate(g, res)).toBeNull();
    }
  });
  it('both methods are right on random directed graphs, with and without cycles', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const r = mulberry32(seed);
      const n = 1 + Math.floor(r() * 12);
      const nodes = Array.from({ length: n }, (_, i) => ({ x: 20 + i * 40, y: 200, label: String(i) }));
      const edges = [];
      for (let k = Math.floor(r() * 2 * n); k > 0; k--) {
        let u = Math.floor(r() * n);
        let v = Math.floor(r() * n);
        if (seed % 3 && u > v) [u, v] = [v, u]; // two in three graphs are DAGs (apart from self-loops)
        edges.push({ u, v, w: 1 });
      }
      const g = { nodes, edges, directed: true };
      const cyclic = pm.hasCycle(g);
      for (const a of pm.algorithms) {
        const res = a.solve(structuredClone(g));
        expect(pm.validate(g, res), `${a.meta.id} seed ${seed}`).toBeNull();
        expect(res.order === null, `${a.meta.id} seed ${seed}`).toBe(cyclic);
      }
    }
  });
});
