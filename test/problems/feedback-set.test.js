// Every number quoted in the feedback set page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/feedback-set/index.js';
import { components } from '../../src/problems/feedback-set/common.js';
import { mulberry32 } from '../../src/lib/rng.js';

const algo = (id) => pm.algorithms.find((a) => a.meta.id === id);
const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (id, preset) => algo(id).solve(input(preset));

describe('feedback set claims', () => {
  it('presets stay inside the 600 x 400 drawing area', () => {
    for (const p of pm.presets) for (const n of p.input().nodes) {
      expect(n.x).toBeGreaterThanOrEqual(14); expect(n.x).toBeLessThanOrEqual(586);
      expect(n.y).toBeGreaterThanOrEqual(14); expect(n.y).toBeLessThanOrEqual(386);
    }
  });
  it('network-40: 121 edges, 40 vertices, 1 piece; 82 edges removed; exact refuses with 39 left; greedy 20', () => {
    const g = input('network-40');
    expect([g.edges.length, g.nodes.length, components(g)]).toEqual([121, 40, 1]);
    expect(run('spanning-forest', 'network-40').removedEdges.length).toBe(82);
    expect(run('exact-vertices', 'network-40').error).toMatch(/^39 vertices/);
    expect(run('greedy-degree', 'network-40').removedVertices.length).toBe(20);
  });
  it('grid: 17 edges, 12 vertices; 6 edges removed', () => {
    const g = input('grid');
    expect([g.edges.length, g.nodes.length]).toEqual([17, 12]);
    expect(run('spanning-forest', 'grid').removedEdges.length).toBe(6);
  });
  it('k5: 6 edges vs 3 vertices', () => {
    expect(run('spanning-forest', 'k5').removedEdges.length).toBe(6);
    expect(run('exact-vertices', 'k5').removedVertices.length).toBe(3);
  });
  it('branches: greedy removes the 2 vertices shared by two triangles (D and G), the minimum', () => {
    const g = input('branches');
    const res = run('greedy-degree', 'branches');
    expect(res.removedVertices.map((v) => g.nodes[v].label).sort()).toEqual(['D', 'G']);
    expect(run('exact-vertices', 'branches').removedVertices.length).toBe(2);
  });
  it('network-16: 34 edges, 2 pieces, 20 edges removed; greedy 7; exact 5 after 2,684 sets', () => {
    const g = input('network-16');
    expect([g.edges.length, g.nodes.length, components(g)]).toEqual([34, 16, 2]);
    expect(run('spanning-forest', 'network-16').removedEdges.length).toBe(20);
    expect(run('greedy-degree', 'network-16').removedVertices.length).toBe(7);
    expect(run('exact-vertices', 'network-16').summary).toEqual({ 'Vertices removed': 5, 'Sets checked': 2684 });
  });
  it('random graphs: edge answer is E − V + C; vertex answers valid and never below the exact minimum', () => {
    for (let seed = 1; seed <= 150; seed++) {
      const r = mulberry32(seed);
      const n = 1 + Math.floor(r() * 10);
      const edges = [];
      for (let u = 0; u < n; u++) for (let v = u; v < n; v++) if (r() < (u === v ? 0.05 : 0.3)) edges.push({ u, v, w: 1 });
      const g = { nodes: Array.from({ length: n }, () => ({ x: 100, y: 100 })), edges, directed: false };
      const fes = algo('spanning-forest').solve(g);
      expect(pm.validate(g, fes)).toBeNull();
      expect(fes.removedEdges.length).toBe(edges.length - n + components(g));
      const opt = algo('exact-vertices').solve(g);
      expect(pm.validate(g, opt)).toBeNull();
      const gr = algo('greedy-degree').solve(g);
      expect(pm.validate(g, gr)).toBeNull();
      expect(gr.removedVertices.length).toBeGreaterThanOrEqual(opt.removedVertices.length);
      // Brute force over all vertex subsets confirms the exact answer.
      let best = Infinity;
      for (let mask = 0; mask < 1 << n; mask++) {
        const X = [...Array(n).keys()].filter((v) => mask & (1 << v));
        if (X.length < best && pm.validate(g, { removedVertices: X }) === null) best = X.length;
      }
      expect(opt.removedVertices.length).toBe(best);
    }
  });
});
