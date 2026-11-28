// Every number quoted in the vertex colouring page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/vertex-coloring/index.js';
import { mulberry32 } from '../../src/lib/rng.js';

const algo = (id) => pm.algorithms.find((a) => a.meta.id === id);
const run = (id, preset) => algo(id).solve(pm.presets.find((p) => p.id === preset).input());
const k = (id, preset) => run(id, preset).colours;

describe('vertex colouring claims', () => {
  it('presets stay inside the 600 x 400 drawing area', () => {
    for (const p of pm.presets) for (const n of p.input().nodes) {
      expect(n.x).toBeGreaterThanOrEqual(14); expect(n.x).toBeLessThanOrEqual(586);
      expect(n.y).toBeGreaterThanOrEqual(14); expect(n.y).toBeLessThanOrEqual(386);
    }
  });
  it('crown graph: greedy and Welsh–Powell 4 colours, DSatur and exact 2', () => {
    expect(k('greedy', 'crown')).toBe(4);
    expect(k('welsh-powell', 'crown')).toBe(4);
    expect(k('dsatur', 'crown')).toBe(2);
    expect(k('backtracking', 'crown')).toBe(2);
    const g = pm.presets.find((p) => p.id === 'crown').input();
    expect(g.nodes.length).toBe(8);
  });
  it('wheel: DSatur 3, the minimum', () => {
    expect(k('dsatur', 'wheel')).toBe(3);
    expect(k('backtracking', 'wheel')).toBe(3);
  });
  it('dsatur-trap: 7 vertices; DSatur and Welsh–Powell 4, greedy 3, exact 3 in 16 steps', () => {
    expect(pm.presets.find((p) => p.id === 'dsatur-trap').input().nodes.length).toBe(7);
    expect(k('dsatur', 'dsatur-trap')).toBe(4);
    expect(k('welsh-powell', 'dsatur-trap')).toBe(4);
    expect(k('greedy', 'dsatur-trap')).toBe(3);
    expect(run('backtracking', 'dsatur-trap').summary).toEqual({ Colours: 3, 'Search steps': 16 });
  });
  it('masts-45: greedy 9 (354 checks, 177 edges), Welsh–Powell 7, DSatur 6, exact proves 6 in 242,316 steps', () => {
    expect(run('greedy', 'masts-45').summary).toEqual({ Colours: 9, 'Neighbour checks': 354 });
    expect(pm.presets.find((p) => p.id === 'masts-45').input().edges.length).toBe(177);
    expect(k('welsh-powell', 'masts-45')).toBe(7);
    expect(k('dsatur', 'masts-45')).toBe(6);
    expect(run('backtracking', 'masts-45').summary).toEqual({ Colours: 6, 'Search steps': 242316 });
  });
  it('masts-55: exact search gives up after 500,000 steps; DSatur gives 9', () => {
    expect(run('backtracking', 'masts-55').error).toMatch(/500,000/);
    expect(k('dsatur', 'masts-55')).toBe(9);
  });
  it('every colouring is proper and greedy methods stay within Δ + 1 on random graphs', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const r = mulberry32(seed);
      const n = 4 + Math.floor(r() * 9);
      const edges = [];
      for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) if (r() < 0.4) edges.push({ u, v, w: 1 });
      const g = { nodes: Array.from({ length: n }, () => ({ x: 100, y: 100 })), edges, directed: false };
      const opt = algo('backtracking').solve(g).colours;
      const delta = Math.max(0, ...g.nodes.map((_, v) => new Set(edges.flatMap((e) => (e.u === v ? [e.v] : e.v === v ? [e.u] : []))).size));
      for (const a of pm.algorithms) {
        const res = a.solve(g);
        expect(pm.validate(g, res)).toBeNull();
        expect(res.colours).toBeGreaterThanOrEqual(opt);
        expect(res.colours).toBeLessThanOrEqual(delta + 1);
      }
      // DSatur is exact on graphs with at most six vertices.
      if (n <= 6) expect(algo('dsatur').solve(g).colours).toBe(opt);
    }
  });
});
