// Every number quoted in the clique page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/clique/index.js';
import { mulberry32 } from '../../src/lib/rng.js';

const algo = (id) => pm.algorithms.find((a) => a.meta.id === id);
const preset = (id) => pm.presets.find((p) => p.id === id).input();
const run = (id, p) => algo(id).solve(preset(p));
const lbl = (p, vs) => vs.map((v) => preset(p).nodes[v].label).join('');

describe('clique claims', () => {
  it('presets stay inside the 600 x 400 drawing area', () => {
    for (const p of pm.presets) for (const n of p.input().nodes) {
      expect(n.x).toBeGreaterThanOrEqual(20); expect(n.x).toBeLessThanOrEqual(580);
      expect(n.y).toBeGreaterThanOrEqual(20); expect(n.y).toBeLessThanOrEqual(380);
    }
  });

  it('friends: 9 maximal cliques, 58 calls without pivot and 23 with; largest is ABCDE; greedy finds it in 5 picks', () => {
    expect(run('bron-kerbosch', 'friends').stats).toEqual({ calls: 58, maximal: 9 });
    expect(run('bron-kerbosch-pivot', 'friends').stats).toEqual({ calls: 23, maximal: 9 });
    expect(lbl('friends', run('bron-kerbosch-pivot', 'friends').vertices)).toBe('ABCDE');
    expect(run('greedy', 'friends')).toMatchObject({ size: 5, stats: { picks: 5 } });
    expect(lbl('friends', run('greedy', 'friends').vertices)).toBe('ABCDE');
  });

  it('four groups of three: 81 = 3^4 maximal cliques; 256 = 4^4 calls without pivot, 121 with; largest 4', () => {
    expect(run('bron-kerbosch', 'moon-moser').stats).toEqual({ calls: 256, maximal: 81 });
    expect(run('bron-kerbosch-pivot', 'moon-moser').stats).toEqual({ calls: 121, maximal: 81 });
    expect(run('bron-kerbosch-pivot', 'moon-moser').size).toBe(4);
  });

  it('random-20: 50 maximal cliques, 234 calls against 92; network: 71 maximal, 263 against 147, largest 4 and greedy finds 4', () => {
    expect(run('bron-kerbosch', 'random-20').stats).toEqual({ calls: 234, maximal: 50 });
    expect(run('bron-kerbosch-pivot', 'random-20').stats).toEqual({ calls: 92, maximal: 50 });
    expect(run('bron-kerbosch', 'network').stats).toEqual({ calls: 263, maximal: 71 });
    expect(run('bron-kerbosch-pivot', 'network').stats).toEqual({ calls: 147, maximal: 71 });
    expect(run('bron-kerbosch-pivot', 'network').size).toBe(4);
    expect(run('greedy', 'network').size).toBe(4);
    expect(preset('network').nodes).toHaveLength(40);
  });

  it('pivoting makes fewer calls on every preset', () => {
    for (const p of pm.presets) expect(run('bron-kerbosch-pivot', p.id).stats.calls, p.id).toBeLessThan(run('bron-kerbosch', p.id).stats.calls);
  });

  it('hub: A has 8 neighbours, the most; greedy takes it first and ends with 3; the largest clique is the 4 on the right', () => {
    const g = preset('hub');
    const deg = g.nodes.map((_, v) => g.edges.filter((e) => e.u === v || e.v === v).length);
    expect(deg[0]).toBe(8);
    expect(Math.max(...deg.slice(1))).toBeLessThanOrEqual(4);
    const gr = run('greedy', 'hub');
    expect(g.nodes[gr.order[0]].label).toBe('A');
    expect(gr.size).toBe(3);
    expect(lbl('hub', run('bron-kerbosch-pivot', 'hub').vertices)).toBe('JKLM');
  });

  it('both Bron–Kerbosch versions agree with brute force on small random graphs', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const r = mulberry32(seed);
      const n = 1 + Math.floor(r() * 12);
      const nodes = Array.from({ length: n }, (_, i) => ({ x: 30 + i * 40, y: 200 }));
      const edges = [];
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (r() < 0.5) edges.push({ u: a, v: b, w: 1 });
      const adj = new Set(edges.map((e) => `${e.u},${e.v}`));
      let best = 0;
      for (let m = 0; m < 1 << n; m++) {
        const vs = [...Array(n).keys()].filter((v) => (m >> v) & 1);
        if (vs.length > best && vs.every((a, i) => vs.slice(i + 1).every((b) => adj.has(`${a},${b}`)))) best = vs.length;
      }
      const g = { nodes, edges, directed: false };
      expect(algo('bron-kerbosch').solve(g).size).toBe(best);
      expect(algo('bron-kerbosch-pivot').solve(g).size).toBe(best);
      expect(algo('bron-kerbosch-pivot').solve(g).stats.maximal).toBe(algo('bron-kerbosch').solve(g).stats.maximal);
    }
  });
});
