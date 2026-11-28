// Every number quoted in the edge colouring page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/edge-coloring/index.js';
import { maxDegree } from '../../src/problems/edge-coloring/common.js';
import { mulberry32 } from '../../src/lib/rng.js';

const algo = (id) => pm.algorithms.find((a) => a.meta.id === id);
const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (id, preset) => algo(id).solve(input(preset));
const k = (id, preset) => run(id, preset).colours;

describe('edge colouring claims', () => {
  it('presets stay inside the 600 x 400 drawing area', () => {
    for (const p of pm.presets) for (const n of p.input().nodes) {
      expect(n.x).toBeGreaterThanOrEqual(14); expect(n.x).toBeLessThanOrEqual(586);
      expect(n.y).toBeGreaterThanOrEqual(14); expect(n.y).toBeLessThanOrEqual(386);
    }
  });
  it('league: Δ = 6; greedy 6, Misra–Gries 7, exact 6', () => {
    expect(maxDegree(input('league'))).toBe(6);
    expect(k('greedy', 'league')).toBe(6);
    expect(k('misra-gries', 'league')).toBe(7);
    expect(k('backtracking', 'league')).toBe(6);
  });
  it('round-robin-9: Δ = 8; greedy 15 = 2Δ − 1, Misra–Gries 9, exact gives up after 300,000 steps; 36 games', () => {
    expect(maxDegree(input('round-robin-9'))).toBe(8);
    expect(input('round-robin-9').edges.length).toBe(36);
    expect(k('greedy', 'round-robin-9')).toBe(15);
    expect(k('misra-gries', 'round-robin-9')).toBe(9);
    expect(run('backtracking', 'round-robin-9').error).toMatch(/300,000/);
  });
  it('bad-path: greedy 3, exact 2', () => {
    expect(k('greedy', 'bad-path')).toBe(3);
    expect(k('backtracking', 'bad-path')).toBe(2);
  });
  it('petersen: Δ = 3, Misra–Gries 4, exact proves 4 in 97 steps', () => {
    expect(maxDegree(input('petersen'))).toBe(3);
    expect(k('misra-gries', 'petersen')).toBe(4);
    expect(run('backtracking', 'petersen').summary).toEqual({ Colours: 4, 'Search steps': 97 });
  });
  it('interviews: bipartite, Δ = 5; Misra–Gries and greedy 6; exact 5 in 33 steps', () => {
    const g = input('interviews');
    expect(maxDegree(g)).toBe(5);
    expect(g.edges.every((e) => (e.u < 5) !== (e.v < 5))).toBe(true);
    expect(k('misra-gries', 'interviews')).toBe(6);
    expect(k('greedy', 'interviews')).toBe(6);
    expect(run('backtracking', 'interviews').summary).toEqual({ Colours: 5, 'Search steps': 33 });
  });
  it('Misra–Gries: proper and at most Δ + 1 on 500 random simple graphs; greedy at most 2Δ − 1; exact is minimal', () => {
    for (let seed = 1; seed <= 500; seed++) {
      const r = mulberry32(seed);
      const n = 2 + Math.floor(r() * 10);
      const p = r();
      const edges = [];
      for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) if (r() < p) edges.push(r() < 0.5 ? { u, v, w: 1 } : { u: v, v: u, w: 1 });
      const g = { nodes: Array.from({ length: n }, () => ({ x: 100, y: 100 })), edges, directed: false };
      const D = maxDegree(g);
      const mg = algo('misra-gries').solve(g);
      expect(pm.validate(g, mg)).toBeNull();
      expect(mg.colours).toBeLessThanOrEqual(D + 1);
      const gr = algo('greedy').solve(g);
      expect(pm.validate(g, gr)).toBeNull();
      expect(gr.colours).toBeLessThanOrEqual(Math.max(0, 2 * D - 1));
      if (edges.length <= 12) {
        const ex = algo('backtracking').solve(g);
        expect(pm.validate(g, ex)).toBeNull();
        expect(ex.colours).toBeLessThanOrEqual(Math.min(mg.colours, gr.colours));
        expect(ex.colours).toBeGreaterThanOrEqual(D);
      }
    }
  });
});
