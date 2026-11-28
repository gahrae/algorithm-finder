// Every number quoted in the matching page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/matching/index.js';
import { mulberry32 } from '../../src/lib/rng.js';

const algo = (id) => pm.algorithms.find((a) => a.meta.id === id);
const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (id, preset) => algo(id).solve(input(preset));
const pairs = (preset, res) => {
  const g = input(preset);
  return res.matching.map((i) => [g.edges[i].u, g.edges[i].v].map((v) => g.nodes[v].label).sort().join('')).sort();
};

/** Maximum matching size by trying every subset of edges (small graphs only). */
function bruteForce(g) {
  let best = 0;
  const m = g.edges.length;
  for (let mask = 0; mask < 1 << m; mask++) {
    const used = new Set();
    let ok = true;
    let k = 0;
    for (let i = 0; i < m && ok; i++) {
      if (!(mask & (1 << i))) continue;
      const { u, v } = g.edges[i];
      if (u === v || used.has(u) || used.has(v)) ok = false;
      used.add(u);
      used.add(v);
      k++;
    }
    if (ok) best = Math.max(best, k);
  }
  return best;
}

describe('matching claims', () => {
  it('jobs: greedy 4 pairs with D unmatched; the exact methods find 5', () => {
    const g = run('greedy', 'jobs');
    expect(g.size).toBe(4);
    expect(g.mate[3]).toBe(-1);
    for (const id of ['augmenting-path', 'hopcroft-karp', 'blossom']) expect(run(id, 'jobs').size).toBe(5);
  });
  it('jobs: augmenting paths examine 11 edges, Hopcroft–Karp 27; D moves A, B and C', () => {
    expect(run('augmenting-path', 'jobs').stats.examined).toBe(11);
    expect(run('hopcroft-karp', 'jobs').stats.examined).toBe(27);
    expect(pairs('jobs', run('augmenting-path', 'jobs'))).toEqual(['AF', 'BG', 'CH', 'DI', 'EJ']);
    expect(pairs('jobs', run('greedy', 'jobs'))).toEqual(['AG', 'BH', 'CI', 'EJ']);
  });
  it('path3: greedy 1, maximum 2', () => {
    expect(run('greedy', 'path3').size).toBe(1);
    expect(run('augmenting-path', 'path3').size).toBe(2);
  });
  it('odd-cycle: bipartite methods refuse; blossom shrinks 2 blossoms and finds 4; greedy 3', () => {
    expect(run('augmenting-path', 'odd-cycle').error).toMatch(/bipartite/);
    expect(run('hopcroft-karp', 'odd-cycle').error).toMatch(/bipartite/);
    const b = run('blossom', 'odd-cycle');
    expect(b.size).toBe(4);
    expect(b.stats.blossoms).toBe(2);
    expect(input('odd-cycle').nodes.length).toBe(8);
    expect(run('greedy', 'odd-cycle').size).toBe(3);
  });
  it('grid: greedy perfect in one pass of 24 edges; Kuhn 8 searches and 61 edges; Hopcroft–Karp 1 phase and 40', () => {
    const g = run('greedy', 'grid');
    expect(g.size).toBe(8);
    expect(g.stats.examined).toBe(24);
    expect(run('augmenting-path', 'grid').stats).toEqual({ examined: 61, searches: 8 });
    expect(run('hopcroft-karp', 'grid').stats).toEqual({ examined: 40, phases: 1 });
  });
  it('blossom and the bipartite methods match brute force on random graphs; greedy is at least half', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const r = mulberry32(seed);
      const n = 2 + Math.floor(r() * 8);
      const nodes = Array.from({ length: n }, (_, i) => ({ x: i, y: 0, label: String(i) }));
      const bip = seed % 2 === 0;
      const edges = [];
      for (let k = 0; k < Math.min(12, n * 2); k++) {
        let u = Math.floor(r() * n), v = Math.floor(r() * n);
        if (bip && u % 2 === v % 2) v = (v + 1) % n;
        if (bip && u % 2 === v % 2) continue;
        edges.push({ u, v, w: 1 });
      }
      const g = { nodes, edges, directed: false };
      const best = bruteForce(g);
      expect(algo('blossom').solve(g).size, `seed ${seed}`).toBe(best);
      if (bip) for (const id of ['augmenting-path', 'hopcroft-karp']) expect(algo(id).solve(g).size, `${id} seed ${seed}`).toBe(best);
      const gr = algo('greedy').solve(g).size;
      expect(2 * gr).toBeGreaterThanOrEqual(best);
      for (const a of pm.algorithms) {
        const res = a.solve(structuredClone(g));
        if (!res.error) expect(pm.validate(g, res)).toBeNull();
      }
    }
  });
});
