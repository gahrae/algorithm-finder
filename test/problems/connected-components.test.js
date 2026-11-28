// Every number quoted in the connected components page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/connected-components/index.js';
import { mulberry32 } from '../../src/lib/rng.js';

const algo = (id) => pm.algorithms.find((a) => a.meta.id === id);
const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (id, preset) => algo(id).solve(input(preset));
const sum = (id, preset) => run(id, preset).summary;

describe('Connected components claims', () => {
  it('clusters: 4 components; DFS and BFS look at each of 12 edges twice (24 looks); Tarjan matches DFS', () => {
    expect(input('clusters').edges.length).toBe(12);
    for (const id of ['dfs', 'bfs', 'tarjan']) expect(sum(id, 'clusters')).toMatchObject({ Components: 4, 'Edges examined': 24 });
  });
  it('one-way: search and union–find say 1; Kosaraju and Tarjan say 4 (22 vs 11 edge looks)', () => {
    expect(input('one-way').edges.length).toBe(11);
    for (const id of ['dfs', 'bfs', 'union-find']) expect(sum(id, 'one-way').Components).toBe(1);
    expect(sum('kosaraju', 'one-way')).toEqual({ Components: 4, 'Edges examined': 22 });
    expect(sum('tarjan', 'one-way')).toEqual({ Components: 4, 'Edges examined': 11 });
  });
  it('one-way: the strong components are the two loops, H and I', () => {
    const g = input('one-way');
    const res = run('tarjan', 'one-way');
    const byLabel = (ls) => ls.map((l) => g.nodes.findIndex((n) => n.label === l));
    const groupOf = (ls) => new Set(byLabel(ls).map((v) => res.comp[v]));
    expect(groupOf(['A', 'B', 'C']).size).toBe(1);
    expect(groupOf(['D', 'E', 'F', 'G']).size).toBe(1);
    expect(groupOf(['A', 'D', 'H', 'I']).size).toBe(4);
  });
  it('image: 4 blobs', () => {
    expect(sum('bfs', 'image').Components).toBe(4);
  });
  it('friends: union–find makes 8 merges and skips 4 edges, leaving 2 groups', () => {
    const res = run('union-find', 'friends');
    expect(res.count).toBe(2);
    expect(res.trace.steps.at(-1).note).toMatch(/^8 merges, 4 edges skipped/);
  });
  it('tasks: a DAG with 7 vertices has 7 strong components', () => {
    expect(input('tasks').nodes.length).toBe(7);
    expect(sum('kosaraju', 'tasks').Components).toBe(7);
    expect(sum('tarjan', 'tasks').Components).toBe(7);
  });
  it('all methods agree with the brute-force reference on random graphs', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const r = mulberry32(seed);
      const n = 1 + Math.floor(r() * 14);
      const nodes = Array.from({ length: n }, (_, i) => ({ x: 20 + i * 30, y: 200, label: String(i) }));
      const edges = Array.from({ length: Math.floor(r() * 2 * n) }, () => ({ u: Math.floor(r() * n), v: Math.floor(r() * n), w: 1 }));
      const g = { nodes, edges, directed: seed % 2 === 0 };
      for (const a of pm.algorithms) expect(pm.validate(g, a.solve(structuredClone(g))), `${a.meta.id} seed ${seed}`).toBeNull();
    }
  });
});
