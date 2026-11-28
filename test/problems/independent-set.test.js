// Every number quoted in the independent set page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/independent-set/index.js';
import { mulberry32 } from '../../src/lib/rng.js';

const algo = (id) => pm.algorithms.find((a) => a.meta.id === id);
const preset = (id) => pm.presets.find((p) => p.id === id).input();
const run = (id, p) => algo(id).solve(preset(p));
const size = (id, p) => run(id, p).size;
const labels = (p, vs) => vs.map((v) => preset(p).nodes[v].label).join('');

describe('independent set claims', () => {
  it('presets stay inside the 600 x 400 drawing area', () => {
    for (const p of pm.presets) for (const n of p.input().nodes) {
      expect(n.x).toBeGreaterThanOrEqual(20); expect(n.x).toBeLessThanOrEqual(580);
      expect(n.y).toBeGreaterThanOrEqual(20); expect(n.y).toBeLessThanOrEqual(380);
    }
  });

  it('branch and reduce: 14 in 13 calls on the 30-vertex network, 21 in 73 calls on the 50-vertex one, 1 call on the star', () => {
    expect(run('branch-and-reduce', 'network')).toMatchObject({ size: 14, stats: { calls: 13 } });
    expect(run('branch-and-reduce', 'network-50')).toMatchObject({ size: 21, stats: { calls: 73 } });
    expect(run('branch-and-reduce', 'star')).toMatchObject({ size: 6, stats: { calls: 1 } });
  });

  it('branch and reduce refuses graphs over 50 vertices', () => {
    const g = { nodes: Array.from({ length: 51 }, (_, i) => ({ x: 20 + i * 10, y: 200 })), edges: [], directed: false };
    expect(algo('branch-and-reduce').solve(g).error).toMatch(/limited to 50/);
  });

  it('greedy: optimal on star, Petersen (4), grid and the 30-vertex network; 20 against 21 on the 50-vertex one', () => {
    for (const p of ['star', 'petersen', 'grid', 'network']) expect(size('greedy-min-degree', p), p).toBe(size('branch-and-reduce', p));
    expect(size('branch-and-reduce', 'petersen')).toBe(4);
    expect(size('greedy-min-degree', 'network-50')).toBe(20);
    expect(size('branch-and-reduce', 'network-50')).toBe(21);
  });

  it('decoy: E is the only vertex with two neighbours, greedy takes it first and gets 3; the only largest set has 4 and contains A and F', () => {
    const g = preset('decoy');
    const deg = g.nodes.map((_, v) => g.edges.filter((e) => e.u === v || e.v === v).length);
    expect(deg.filter((d) => d === 2)).toHaveLength(1);
    expect(g.nodes[deg.indexOf(2)].label).toBe('E');
    expect(Math.min(...deg)).toBe(2);
    const gr = run('greedy-min-degree', 'decoy');
    expect(g.nodes[gr.order[0]].label).toBe('E');
    expect(gr.size).toBe(3);
    // Every independent set of size 4, by brute force: exactly one, containing A and F.
    const n = g.nodes.length;
    const fours = [];
    for (let m = 0; m < 1 << n; m++) {
      const vs = [...Array(n).keys()].filter((v) => (m >> v) & 1);
      if (vs.length === 4 && g.edges.every((e) => !(((m >> e.u) & 1) && ((m >> e.v) & 1)))) fours.push(vs);
    }
    expect(fours).toHaveLength(1);
    expect(labels('decoy', fours[0])).toContain('A');
    expect(labels('decoy', fours[0])).toContain('F');
    expect(size('branch-and-reduce', 'decoy')).toBe(4);
  });

  it('first fit: 1 on the star (hub first), 10 of 20 on the grid, 16 on the 50-vertex network, 13 on the 30-vertex one', () => {
    expect(size('first-fit', 'star')).toBe(1);
    expect(size('first-fit', 'grid')).toBe(10);
    expect(size('branch-and-reduce', 'grid')).toBe(10);
    expect(size('first-fit', 'network-50')).toBe(16);
    expect(size('first-fit', 'network')).toBe(13);
  });

  it('branch and reduce agrees with brute force on small random graphs; greedy is optimal on trees', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const r = mulberry32(seed);
      const n = 1 + Math.floor(r() * 13);
      const nodes = Array.from({ length: n }, (_, i) => ({ x: 30 + i * 40, y: 200 }));
      const edges = [];
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (r() < 0.35) edges.push({ u: a, v: b, w: 1 });
      let best = 0;
      for (let m = 0; m < 1 << n; m++) {
        const k = m.toString(2).replace(/0/g, '').length;
        if (k > best && edges.every((e) => !(((m >> e.u) & 1) && ((m >> e.v) & 1)))) best = k;
      }
      expect(algo('branch-and-reduce').solve({ nodes, edges, directed: false }).size).toBe(best);
      const tree = { nodes, edges: Array.from({ length: n - 1 }, (_, i) => ({ u: i + 1, v: Math.floor(r() * (i + 1)), w: 1 })), directed: false };
      expect(algo('greedy-min-degree').solve(tree).size).toBe(algo('branch-and-reduce').solve(tree).size);
    }
  });
});
