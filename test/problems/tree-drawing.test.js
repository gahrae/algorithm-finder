// Every number quoted in the tree drawing page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/tree-drawing/index.js';
import { mulberry32 } from '../../src/lib/rng.js';

const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(input(preset)).summary;
const OFF = 'Parents off-centre';
const GAP = 'Closest pair (px)';

describe('tree drawing claims', () => {
  it('org chart: 14 people; slots 5 wide with 6 off-centre; tidy 6 wide with 0; radial closest 42 vs 80', () => {
    expect(input('org-chart').nodes.length).toBe(14);
    expect(run('level-slots', 'org-chart')).toMatchObject({ Width: 5, [OFF]: 6 });
    expect(run('tidy', 'org-chart')).toMatchObject({ Width: 6, [OFF]: 0, [GAP]: 80 });
    expect(run('radial', 'org-chart')[GAP]).toBe(42);
  });
  it('binary: 7 of 7 parents off-centre with slots, 0 with tidy', () => {
    expect(run('level-slots', 'binary')[OFF]).toBe(7);
    expect(run('tidy', 'binary')[OFF]).toBe(0);
  });
  it('lopsided: 2 columns against 3; radial closest 57 vs 90', () => {
    expect(run('level-slots', 'lopsided').Width).toBe(2);
    expect(run('tidy', 'lopsided')).toMatchObject({ Width: 3, [GAP]: 90 });
    expect(run('radial', 'lopsided')[GAP]).toBe(57);
  });
  it('bushy: 18 leaves; level drawings 31 px apart, radial 58', () => {
    const g = input('bushy');
    const deg = g.nodes.map((_, v) => g.edges.filter((e) => e.u === v || e.v === v).length);
    expect(deg.filter((d, v) => v > 0 && d === 1).length).toBe(18);
    expect(run('tidy', 'bushy')[GAP]).toBe(31);
    expect(run('level-slots', 'bushy')[GAP]).toBe(31);
    expect(run('radial', 'bushy')[GAP]).toBe(58);
  });
  it('deep: radial has 1 crossing, the level drawings none', () => {
    expect(run('radial', 'deep').Crossings).toBe(1);
    expect(run('tidy', 'deep').Crossings).toBe(0);
    expect(run('level-slots', 'deep').Crossings).toBe(0);
  });
  it('random trees: level drawings never cross; radial crosses on 4 of 40; tidy always centres parents', () => {
    let radialCrossed = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const r = mulberry32(seed);
      const n = 2 + Math.floor(r() * 25);
      const nodes = Array.from({ length: n }, (_, i) => ({ x: 10 * i, y: 0, label: String(i) }));
      const edges = [];
      for (let v = 1; v < n; v++) edges.push({ u: Math.floor(r() * v), v, w: 1 });
      const g = { nodes, edges, directed: false };
      for (const a of pm.algorithms) {
        const res = a.solve(structuredClone(g));
        expect(pm.validate(g, res), `${a.meta.id} seed ${seed}`).toBeNull();
        if (a.meta.id === 'radial') radialCrossed += res.summary.Crossings > 0 ? 1 : 0;
        else expect(res.summary.Crossings).toBe(0);
      }
      expect(pm.algorithms.find((a) => a.meta.id === 'tidy').solve(g).summary[OFF]).toBe(0);
    }
    expect(radialCrossed).toBe(4);
  });
});
