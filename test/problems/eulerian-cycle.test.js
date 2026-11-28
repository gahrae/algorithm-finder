// Every number quoted in the Eulerian cycle / Chinese postman page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/eulerian-cycle/index.js';
import { degrees } from '../../src/problems/eulerian-cycle/common.js';
import { mulberry32 } from '../../src/lib/rng.js';

const algo = (id) => pm.algorithms.find((a) => a.meta.id === id);
const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (id, preset) => algo(id).solve(input(preset));
const s = (id, preset) => run(id, preset).summary;
const labels = (preset, vs) => vs.map((v) => input(preset).nodes[v].label).join('');

/** Brute-force postman: cheapest set of edges to repeat once so every degree is even. */
function bruteExtra(g) {
  const m = g.edges.length;
  const base = degrees(g);
  let best = Infinity;
  for (let mask = 0; mask < 1 << m; mask++) {
    const d = [...base];
    let w = 0;
    for (let i = 0; i < m; i++) if (mask & (1 << i)) {
      d[g.edges[i].u]++;
      d[g.edges[i].v]++;
      w += g.edges[i].w;
    }
    if (d.every((x) => x % 2 === 0)) best = Math.min(best, w);
  }
  return best;
}

describe('Eulerian cycle claims', () => {
  it('all presets stay inside the 600 x 400 drawing area', () => {
    for (const p of pm.presets) for (const n of p.input().nodes) {
      expect(n.x).toBeGreaterThanOrEqual(14); expect(n.x).toBeLessThanOrEqual(586);
      expect(n.y).toBeGreaterThanOrEqual(14); expect(n.y).toBeLessThanOrEqual(386);
    }
  });
  it('loops: Hierholzer goes round the outside first, then splices both triangles into one 12-edge cycle', () => {
    const r = run('hierholzer', 'loops');
    expect(r.kind).toBe('cycle');
    expect(r.trail.length).toBe(12);
    // the first time the walk is stuck it is back at A having walked the 6 hexagon edges
    const firstPop = r.trace.steps.findIndex((st) => st.line === 6);
    expect(r.trace.steps[firstPop].current).toBe(0);
    expect(r.trace.steps[firstPop].list).toEqual(['A', 'B', 'C', 'D', 'E', 'F']); // the stack after A is popped
  });
  it('complete-7: 21 edges; Hierholzer 42 edge looks, Fleury 206', () => {
    expect(s('hierholzer', 'complete-7')).toMatchObject({ Result: 'Eulerian cycle', 'Edges walked': 21, 'Edge looks': 42 });
    expect(s('fleury', 'complete-7')).toMatchObject({ 'Edges walked': 21, 'Edge looks': 206 });
  });
  it('loops: Fleury 41 edge looks for 12 edges, Hierholzer 24', () => {
    expect(s('fleury', 'loops')['Edge looks']).toBe(41);
    expect(s('hierholzer', 'loops')['Edge looks']).toBe(24);
  });
  it('konigsberg: one land mass touches 5 bridges, three touch 3; no Euler walk; postman repeats 2 bridges (4 half-crossings), 18 steps', () => {
    const g = input('konigsberg');
    expect(degrees(g).slice(0, 4).sort()).toEqual([3, 3, 3, 5]);
    expect(run('hierholzer', 'konigsberg').exists).toBe(false);
    expect(run('fleury', 'konigsberg').exists).toBe(false);
    expect(s('postman', 'konigsberg')).toMatchObject({ 'Edges walked': 18, 'Repeated edges': 4 });
  });
  it('envelope: two odd corners, a trail from one to the other', () => {
    for (const id of ['hierholzer', 'fleury']) {
      const r = run(id, 'envelope');
      expect(r.kind).toBe('trail');
      expect(new Set([r.walk[0], r.walk.at(-1)])).toEqual(new Set([0, 1]));
    }
  });
  it('streets: pairs B–E, C–H, J–K; 56 extra on 218, 274 in total', () => {
    const g = input('streets');
    expect(g.edges.reduce((t, e) => t + e.w, 0)).toBe(218);
    const r = run('postman', 'streets');
    expect(r.extraWeight).toBe(56);
    expect(r.weight).toBe(274);
    expect(r.trace.steps.find((st) => st.line === 3).list.map((x) => x.split(' ')[0])).toEqual(['B–E', 'C–H', 'J–K']);
    expect(bruteExtra(g)).toBe(56);
  });
  it('loops: when all degrees are even the postman repeats nothing', () => {
    expect(s('postman', 'loops')['Repeated edges']).toBe(0);
  });
  it('two-loops: degrees all even, but nothing exists because the edges are not connected', () => {
    expect(degrees(input('two-loops')).every((d) => d % 2 === 0)).toBe(true);
    for (const id of ['hierholzer', 'fleury', 'postman']) expect(run(id, 'two-loops').exists).toBe(false);
  });
  it('random small graphs: all walks valid, and the postman extra weight matches brute force', () => {
    for (let seed = 1; seed <= 80; seed++) {
      const r = mulberry32(seed);
      const n = 2 + Math.floor(r() * 6);
      const nodes = Array.from({ length: n }, (_, i) => ({ x: 20 + r() * 560, y: 20 + r() * 360, label: String(i) }));
      const edges = [];
      const m = 1 + Math.floor(r() * 11);
      for (let k = 0; k < m; k++) edges.push({ u: Math.floor(r() * n), v: Math.floor(r() * n), w: 1 + Math.floor(r() * 9) });
      const g = { nodes, edges, directed: false };
      for (const a of pm.algorithms) {
        const res = a.solve(structuredClone(g));
        if (res.error) continue;
        expect(pm.validate(g, res), `${a.meta.id} seed ${seed}`).toBeNull();
        if (a.meta.id === 'postman' && res.exists) expect(res.extraWeight, `seed ${seed}`).toBe(bruteExtra(g));
      }
    }
  });
  it('postman refuses negative weights', () => {
    const g = input('envelope');
    g.edges[0].w = -1;
    expect(algo('postman').solve(g).error).toMatch(/non-negative/);
  });
});
