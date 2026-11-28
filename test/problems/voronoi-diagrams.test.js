// Every number quoted in the Voronoi page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/voronoi-diagrams/index.js';
import { voronoiProblem } from '../../src/problems/voronoi-diagrams/cells.js';
import { mulberry32 } from '../../src/lib/rng.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const sum = (algo, preset, k) => run(algo, preset).summary[k];

/** Share of a 1-unit lattice over the area that the pixel grid gives to a site that is not the nearest. */
function wrongShare(preset) {
  const pts = pm.presets.find((p) => p.id === preset).input();
  const g = run('pixel-grid', preset).grid;
  let wrong = 0;
  let total = 0;
  for (let y = 0.5; y < 400; y += 1) {
    for (let x = 0.5; x < 600; x += 1) {
      total++;
      const d = (i) => (pts[i].x - x) ** 2 + (pts[i].y - y) ** 2;
      const o = g.owner[Math.floor(y / g.size) * g.cols + Math.floor(x / g.size)];
      if (d(o) > Math.min(...pts.map((_, i) => d(i))) + 1e-9) wrong++;
    }
  }
  return wrong / total;
}

describe('Voronoi claims', () => {
  it('points stay inside the 600 x 400 drawing area', () => {
    for (const p of pm.presets) for (const q of p.input()) {
      expect(q.x).toBeGreaterThanOrEqual(0); expect(q.x).toBeLessThanOrEqual(600);
      expect(q.y).toBeGreaterThanOrEqual(0); expect(q.y).toBeLessThanOrEqual(400);
    }
  });
  it('random-12: pixel grid 28,800 distances; half-plane 132 cuts; dual 54 cuts', () => {
    expect(sum('pixel-grid', 'random-12', 'Distance computations')).toBe(28800);
    expect(sum('half-plane', 'random-12', 'Clips')).toBe(132);
    expect(sum('delaunay-dual', 'random-12', 'Clips')).toBe(54);
  });
  it('random-100: pixel grid 240,000 distances and about 8.5% of the area wrong; half-plane 9,900 cuts; dual 570 cuts and 10,000 in-circle tests', () => {
    expect(sum('pixel-grid', 'random-100', 'Distance computations')).toBe(240000);
    const share = wrongShare('random-100');
    expect(share).toBeGreaterThan(0.08);
    expect(share).toBeLessThan(0.09);
    expect(sum('half-plane', 'random-100', 'Clips')).toBe(9900);
    expect(sum('delaunay-dual', 'random-100', 'Clips')).toBe(570);
    expect(sum('delaunay-dual', 'random-100', 'In-circle tests')).toBe(10000);
  });
});

describe('Voronoi algorithms', () => {
  it('give correct cells on random inputs with duplicates, collinear and cocircular sites', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const r = mulberry32(seed);
      const n = seed % 14;
      const pts = Array.from({ length: n }, () => ({ x: 50 * Math.floor(1 + r() * 10), y: 50 * Math.floor(1 + r() * 6) }));
      for (const a of pm.algorithms) expect(voronoiProblem(pts, a.solve(pts)), `${a.meta.id} seed ${seed}`).toBeNull();
    }
  });
});
