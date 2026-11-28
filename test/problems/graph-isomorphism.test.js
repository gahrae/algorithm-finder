// Every number quoted in the graph isomorphism page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/graph-isomorphism/index.js';
import { split } from '../../src/problems/graph-isomorphism/iso.js';
import { mulberry32 } from '../../src/lib/rng.js';

const algo = (id) => pm.algorithms.find((a) => a.meta.id === id);
const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (id, preset) => algo(id).solve(input(preset));

describe('graph isomorphism claims', () => {
  it('presets: inside the drawing, no edge crosses the middle, labels letters (G) and numbers (H)', () => {
    for (const p of pm.presets) {
      const g = p.input();
      for (const n of g.nodes) {
        expect(n.x).toBeGreaterThanOrEqual(14); expect(n.x).toBeLessThanOrEqual(586);
        expect(n.y).toBeGreaterThanOrEqual(14); expect(n.y).toBeLessThanOrEqual(386);
        expect(Math.abs(n.x - 300)).toBeGreaterThan(14);
      }
      expect(split(g).error).toBeUndefined();
    }
  });
  it("cube: brute force finds a mapping after 170 of 40,320; degree backtracking 12 steps; refinement can't tell", () => {
    expect(run('brute-force', 'cube').summary).toEqual({ Answer: 'isomorphic', 'Mappings tried': 170 });
    expect(run('degree-backtracking', 'cube').summary).toEqual({ Answer: 'isomorphic', 'Search steps': 12 });
    expect(run('colour-refinement', 'cube').isomorphic).toBeNull();
    expect(split(input('cube')).g.deg.every((d) => d === 3)).toBe(true);
  });
  it('different-degrees: brute force tries all 40,320; degree backtracking 1 step; refinement proves no in 3 rounds; refined search 0 steps', () => {
    expect(run('brute-force', 'different-degrees').summary).toEqual({ Answer: 'not isomorphic', 'Mappings tried': 40320 });
    expect(run('degree-backtracking', 'different-degrees').summary).toEqual({ Answer: 'not isomorphic', 'Search steps': 1 });
    const cr = run('colour-refinement', 'different-degrees');
    expect(cr.isomorphic).toBe(false);
    expect(cr.summary.Rounds).toBe(3);
    expect(run('refined-backtracking', 'different-degrees').summary['Search steps']).toBe(0);
    const { g, h } = split(input('different-degrees'));
    expect([g.ids.length, h.ids.length, g.m, h.m]).toEqual([8, 8, 9, 9]);
  });
  it('petersen: 10 vertices, brute force refuses', () => {
    expect(run('brute-force', 'petersen').error).toBeTruthy();
    expect(run('degree-backtracking', 'petersen').isomorphic).toBe(true);
  });
  it("hexagon-triangles: refinement can't tell; backtracking proves no in 84 steps", () => {
    expect(run('colour-refinement', 'hexagon-triangles').isomorphic).toBeNull();
    expect(run('degree-backtracking', 'hexagon-triangles').summary).toEqual({ Answer: 'not isomorphic', 'Search steps': 84 });
  });
  it('random-12: refinement proves isomorphic with 12 colours in 4 rounds; refined search 12 steps vs 26', () => {
    expect(run('colour-refinement', 'random-12').summary).toEqual({ Answer: 'isomorphic', Rounds: 4, Colours: 12 });
    expect(run('refined-backtracking', 'random-12').summary['Search steps']).toBe(12);
    expect(run('degree-backtracking', 'random-12').summary['Search steps']).toBe(26);
  });
  it("rook-shrikhande: 16 vertices, 48 edges, degree 6; both searches 4,096 steps to say no; refinement can't tell", () => {
    const { g, h } = split(input('rook-shrikhande'));
    expect([g.ids.length, h.ids.length, g.m, h.m]).toEqual([16, 16, 48, 48]);
    expect([...g.deg, ...h.deg].every((d) => d === 6)).toBe(true);
    expect(run('degree-backtracking', 'rook-shrikhande').summary).toEqual({ Answer: 'not isomorphic', 'Search steps': 4096 });
    expect(run('refined-backtracking', 'rook-shrikhande').summary).toEqual({ Answer: 'not isomorphic', 'Search steps': 4096 });
    expect(run('colour-refinement', 'rook-shrikhande').isomorphic).toBeNull();
  });
  it('all methods agree with brute force on random small pairs; colour refinement never wrongly answers', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const r = mulberry32(seed);
      const n = 1 + Math.floor(r() * 7);
      const p = r();
      const gp = [];
      for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) if (r() < p) gp.push([u, v]);
      let hp;
      if (r() < 0.5) {
        const perm = Array.from({ length: n }, (_, i) => i).sort(() => r() - 0.5);
        hp = gp.map(([u, v]) => [perm[u], perm[v]]);
      } else {
        hp = [];
        for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) if (r() < p) hp.push([u, v]);
      }
      const graph = {
        nodes: [...Array.from({ length: n }, (_, i) => ({ x: 50 + i * 10, y: 100 })), ...Array.from({ length: n }, (_, i) => ({ x: 350 + i * 10, y: 100 }))],
        edges: [...gp.map(([u, v]) => ({ u, v, w: 1 })), ...hp.map(([u, v]) => ({ u: u + n, v: v + n, w: 1 }))],
        directed: false,
      };
      const truth = algo('brute-force').solve(graph).isomorphic;
      for (const a of pm.algorithms) {
        const res = a.solve(graph);
        expect(pm.validate(graph, res)).toBeNull();
        if (res.isomorphic !== null) expect(res.isomorphic).toBe(truth);
      }
    }
  });
});
