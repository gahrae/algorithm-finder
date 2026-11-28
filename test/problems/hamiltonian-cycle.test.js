// Every number quoted in the Hamiltonian cycle page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/hamiltonian-cycle/index.js';
import { mulberry32 } from '../../src/lib/rng.js';

const algo = (id) => pm.algorithms.find((a) => a.meta.id === id);
const preset = (id) => pm.presets.find((p) => p.id === id).input();
const run = (id, p) => algo(id).solve(preset(p));

describe('Hamiltonian cycle claims', () => {
  it('presets stay inside the 600 x 400 drawing area', () => {
    for (const p of pm.presets) for (const n of p.input().nodes) {
      expect(n.x).toBeGreaterThanOrEqual(20); expect(n.x).toBeLessThanOrEqual(580);
      expect(n.y).toBeGreaterThanOrEqual(20); expect(n.y).toBeLessThanOrEqual(380);
    }
  });

  it('dodecahedron: 20 vertices; backtracking finds a cycle in 43 extensions; DP refuses; Warnsdorff fails from all 20 starts', () => {
    expect(preset('dodecahedron').nodes).toHaveLength(20);
    expect(run('backtracking', 'dodecahedron')).toMatchObject({ found: true, stats: { extensions: 43 } });
    expect(run('held-karp', 'dodecahedron').error).toMatch(/limited to 16/);
    expect(run('warnsdorff', 'dodecahedron')).toMatchObject({ found: false, stats: { starts: 20 } });
  });

  it('Petersen: no cycle; 273 extensions, 6,688 table checks', () => {
    expect(run('backtracking', 'petersen')).toMatchObject({ found: false, stats: { extensions: 273 } });
    expect(run('held-karp', 'petersen')).toMatchObject({ found: false, stats: { checks: 6688 } });
  });

  it('pendant: no cycle; 15,656 extensions against 4,616 checks', () => {
    expect(run('backtracking', 'pendant')).toMatchObject({ found: false, stats: { extensions: 15656 } });
    expect(run('held-karp', 'pendant')).toMatchObject({ found: false, stats: { checks: 4616 } });
    const g = preset('pendant');
    expect(g.edges.filter((e) => e.u === 8 || e.v === 8)).toHaveLength(1);
    expect(g.nodes[8].label).toBe('I');
  });

  it('grid: DP makes 752,237 checks; backtracking finds a cycle after 68 extensions; Warnsdorff succeeds from the sixth start after 90 moves', () => {
    expect(run('held-karp', 'grid')).toMatchObject({ found: true, stats: { checks: 752237 } });
    expect(run('backtracking', 'grid')).toMatchObject({ found: true, stats: { extensions: 68 } });
    expect(run('warnsdorff', 'grid')).toMatchObject({ found: true, stats: { starts: 6, moves: 90 } });
  });

  it('dense: every degree is n/2; backtracking needs no back-ups and Warnsdorff succeeds on the first walk', () => {
    const g = preset('dense');
    for (let v = 0; v < 12; v++) expect(g.edges.filter((e) => e.u === v || e.v === v)).toHaveLength(6);
    expect(run('backtracking', 'dense')).toMatchObject({ found: true, stats: { backtracks: 0 } });
    expect(run('warnsdorff', 'dense')).toMatchObject({ found: true, stats: { starts: 1 } });
  });

  it('Warnsdorff trap: the outside ring D A E F B C G is a cycle; all 7 walks fail; the exact methods find one', () => {
    const g = preset('warnsdorff-trap');
    expect(pm.validate(g, { found: true, cycle: [3, 0, 4, 5, 1, 2, 6] })).toBeNull();
    expect(run('warnsdorff', 'warnsdorff-trap')).toMatchObject({ found: false, stats: { starts: 7 } });
    expect(run('backtracking', 'warnsdorff-trap').found).toBe(true);
    expect(run('held-karp', 'warnsdorff-trap').found).toBe(true);
  });

  it('backtracking and DP agree on random small graphs, and every cycle found is valid', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const r = mulberry32(seed);
      const n = 1 + Math.floor(r() * 10);
      const p = 0.3 + r() * 0.4;
      const edges = [];
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (r() < p) edges.push({ u: a, v: b, w: 1 });
      const g = { nodes: Array.from({ length: n }, (_, i) => ({ x: 30 + i * 40, y: 200, label: String(i) })), edges, directed: false };
      const b = algo('backtracking').solve(g);
      const h = algo('held-karp').solve(g);
      expect(h.found).toBe(b.found);
      for (const res of [b, h, algo('warnsdorff').solve(g)]) expect(pm.validate(g, res)).toBeNull();
    }
  });
});
