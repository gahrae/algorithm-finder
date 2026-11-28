// Every number quoted in the transitive closure page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/transitive-closure/index.js';
import { referenceReach } from '../../src/problems/transitive-closure/common.js';
import { mulberry32 } from '../../src/lib/rng.js';

const algo = (id) => pm.algorithms.find((a) => a.meta.id === id);
const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (id, preset) => algo(id).solve(input(preset));

describe('transitive closure claims', () => {
  it('chain: Warshall makes 450 cell updates, DFS from every vertex scans 45 edges, 45 pairs', () => {
    expect(run('warshall', 'chain').summary).toEqual({ 'Reachable pairs': 45, 'Cell updates': 450 });
    expect(run('dfs-each', 'chain').summary).toEqual({ 'Reachable pairs': 45, 'Edges scanned': 45 });
  });
  it('prerequisites: 12 edges, reduction keeps 8 and drops 4; 17 reachable pairs', () => {
    expect(input('prerequisites').edges.length).toBe(12);
    expect(input('prerequisites').nodes.length).toBe(7);
    const r = run('dag-reduction', 'prerequisites');
    expect(r.kept.length).toBe(8);
    expect(r.dropped.length).toBe(4);
    expect(r.summary['Reachable pairs']).toBe(17);
    expect(run('warshall', 'prerequisites').summary['Reachable pairs']).toBe(17);
    expect(run('dfs-each', 'prerequisites').summary['Reachable pairs']).toBe(17);
  });
  it('dense: the reduction keeps only the 6 chain edges out of 21', () => {
    const g = input('dense');
    expect(g.edges.length).toBe(21);
    const kept = run('dag-reduction', 'dense').kept.map((i) => [g.edges[i].u, g.edges[i].v]);
    expect(kept).toEqual([[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]]);
  });
  it('cycle: the reduction refuses; Warshall finds A, B and C reach themselves', () => {
    expect(run('dag-reduction', 'cycle').error).toMatch(/cycle/);
    const reach = run('warshall', 'cycle').reach;
    expect([0, 1, 2].every((v) => reach[v][v])).toBe(true);
    expect([3, 4, 5].some((v) => reach[v][v])).toBe(false);
  });
  it('all methods agree with BFS from every vertex on random graphs', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const r = mulberry32(seed);
      const n = 3 + Math.floor(r() * 9);
      const nodes = Array.from({ length: n }, (_, i) => ({ x: 10 * i, y: 0, label: String(i) }));
      const edges = [];
      for (let k = 0; k < n * 2; k++) {
        let u = Math.floor(r() * n), v = Math.floor(r() * n);
        if (seed % 2 && u > v) [u, v] = [v, u];
        if (seed % 2 && u === v) continue;
        edges.push({ u, v, w: 1 });
      }
      const g = { nodes, edges, directed: true };
      const want = referenceReach(g);
      for (const a of pm.algorithms) {
        const res = a.solve(structuredClone(g));
        if (res.error) { expect(seed % 2).toBe(0); continue; }
        expect(res.reach).toEqual(want);
        expect(pm.validate(g, res)).toBeNull();
      }
    }
  });
});
