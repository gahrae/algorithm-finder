// Every number quoted in the graph partition page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/graph-partition/index.js';
import { cutSize } from '../../src/problems/graph-partition/partition.js';
import { mulberry32 } from '../../src/lib/rng.js';

const algo = (id) => pm.algorithms.find((a) => a.meta.id === id);
const preset = (id) => pm.presets.find((p) => p.id === id).input();
const run = (id, p) => algo(id).solve(preset(p));
const cut = (id, p) => run(id, p).cut;

/** Eigenvalues and vectors of a small symmetric matrix (cyclic Jacobi), sorted by eigenvalue. */
function eig(A) {
  const n = A.length;
  const a = A.map((r) => [...r]);
  const V = a.map((_, i) => a.map((_, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 100; sweep++) {
    for (let p = 0; p < n; p++)
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(a[p][q]) < 1e-15) continue;
        const th = (a[q][q] - a[p][p]) / (2 * a[p][q]);
        const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) [a[k][p], a[k][q]] = [c * a[k][p] - s * a[k][q], s * a[k][p] + c * a[k][q]];
        for (let k = 0; k < n; k++) [a[p][k], a[q][k]] = [c * a[p][k] - s * a[q][k], s * a[p][k] + c * a[q][k]];
        for (let k = 0; k < n; k++) [V[k][p], V[k][q]] = [c * V[k][p] - s * V[k][q], s * V[k][p] + c * V[k][q]];
      }
  }
  const idx = [...Array(n).keys()].sort((i, j) => a[i][i] - a[j][j]);
  return { values: idx.map((i) => a[i][i]), vectors: idx.map((i) => V.map((r) => r[i])) };
}

describe('graph partition claims', () => {
  it('presets stay inside the 600 x 400 drawing area', () => {
    for (const p of pm.presets) for (const n of p.input().nodes) {
      expect(n.x).toBeGreaterThanOrEqual(20); expect(n.x).toBeLessThanOrEqual(580);
      expect(n.y).toBeGreaterThanOrEqual(20); expect(n.y).toBeLessThanOrEqual(380);
    }
  });

  it('brute force: 92,378 splits and an optimum of 5 on the grid; refuses 40 vertices (C(39,19) splits)', () => {
    expect(run('brute-force', 'grid')).toMatchObject({ cut: 5, stats: { splits: 92378 } });
    expect(run('brute-force', 'network-40').error).toMatch(/limited to 20/);
    let c = 1;
    for (let i = 1; i <= 19; i++) c = (c * (39 - 19 + i)) / i;
    expect(Math.round(c / 1e9)).toBe(69);
  });

  it('two clusters: start 13, first pass 3 swaps to 2 (optimal), second pass gains nothing', () => {
    expect(run('kernighan-lin', 'two-clusters')).toMatchObject({ cut: 2, stats: { start: 13, passes: 2, swaps: 3 } });
    expect(cut('brute-force', 'two-clusters')).toBe(2);
  });

  it('network A: optimum 6; KL stuck at its start of 10 after one pass; spectral 6', () => {
    expect(cut('brute-force', 'kl-stuck')).toBe(6);
    expect(run('kernighan-lin', 'kl-stuck')).toMatchObject({ cut: 10, stats: { start: 10, passes: 1, swaps: 0 } });
    expect(cut('spectral', 'kl-stuck')).toBe(6);
  });

  it('network B: optimum 4; KL 4 from a start of 14; spectral 8 after 3,941 iterations', () => {
    expect(cut('brute-force', 'spectral-miss')).toBe(4);
    expect(run('kernighan-lin', 'spectral-miss')).toMatchObject({ cut: 4, stats: { start: 14 } });
    expect(run('spectral', 'spectral-miss')).toMatchObject({ cut: 8, stats: { iterations: 3941 } });
  });

  it('network B: eigenvalues 2 and 3 are about 0.288 and 0.347, and the exact Fiedler vector gives the same 8-edge split', () => {
    const g = preset('spectral-miss');
    const n = g.nodes.length;
    const L = Array.from({ length: n }, () => new Array(n).fill(0));
    for (const e of g.edges) {
      L[e.u][e.v]--; L[e.v][e.u]--; L[e.u][e.u]++; L[e.v][e.v]++;
    }
    const { values, vectors } = eig(L);
    expect(values[1]).toBeCloseTo(0.288, 3);
    expect(values[2]).toBeCloseTo(0.347, 3);
    const f = vectors[1];
    for (const sign of [1, -1]) {
      const order = [...Array(n).keys()].sort((a, b) => sign * (f[a] - f[b]));
      const side = new Array(n).fill(1);
      for (let i = 0; i < n / 2; i++) side[order[i]] = 0;
      expect(cutSize(g, side)).toBe(8);
    }
  });

  it('40-vertex network: KL 7 from a start of 9; spectral 3', () => {
    expect(run('kernighan-lin', 'network-40')).toMatchObject({ cut: 7, stats: { start: 9 } });
    expect(cut('spectral', 'network-40')).toBe(3);
  });

  it('ladder: spectral finds the optimum 2; Wikipedia example: best bisection cuts 3', () => {
    expect(cut('spectral', 'ladder')).toBe(2);
    expect(cut('brute-force', 'ladder')).toBe(2);
    expect(cut('brute-force', 'clique-and-pair')).toBe(3);
  });

  it('brute force matches a bitmask search on small random graphs; heuristics are balanced and never below it', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const r = mulberry32(seed);
      const n = 1 + Math.floor(r() * 11);
      const edges = [];
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (r() < 0.4) edges.push({ u: a, v: b, w: 1 });
      const g = { nodes: Array.from({ length: n }, (_, i) => ({ x: 30 + i * 40, y: 200, label: String(i) })), edges, directed: false };
      let best = Infinity;
      for (let m = 0; m < 1 << n; m++) {
        const ones = m.toString(2).replace(/0/g, '').length;
        if (Math.abs(n - 2 * ones) > 1) continue;
        best = Math.min(best, edges.filter((e) => ((m >> e.u) & 1) !== ((m >> e.v) & 1)).length);
      }
      if (n === 0) best = 0;
      expect(algo('brute-force').solve(g).cut).toBe(best);
      for (const a of pm.algorithms) {
        const res = a.solve(g);
        expect(pm.validate(g, res)).toBeNull();
        expect(res.cut).toBeGreaterThanOrEqual(best);
      }
    }
  });
});
