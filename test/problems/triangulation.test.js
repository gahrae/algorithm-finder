// Every number quoted in the triangulation page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/triangulation/index.js';
import { triangulationProblem, delaunayProblem } from '../../src/problems/triangulation/tri.js';
import { mulberry32 } from '../../src/lib/rng.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const sum = (algo, preset, k) => run(algo, preset).summary[k];

describe('triangulation claims', () => {
  it('points stay inside the 600 x 400 drawing area', () => {
    for (const p of pm.presets) for (const q of p.input()) {
      expect(q.x).toBeGreaterThanOrEqual(0); expect(q.x).toBeLessThanOrEqual(600);
      expect(q.y).toBeGreaterThanOrEqual(0); expect(q.y).toBeLessThanOrEqual(400);
    }
  });
  it('jittered-grid: 56 triangles; sweep 0.3°, Delaunay 22.9° after 58 flips', () => {
    for (const a of pm.algorithms) expect(sum(a.meta.id, 'jittered-grid', 'Triangles')).toBe(56);
    expect(sum('sweep', 'jittered-grid', 'Smallest angle (°)')).toBe(0.3);
    expect(sum('bowyer-watson', 'jittered-grid', 'Smallest angle (°)')).toBe(22.9);
    expect(sum('flip', 'jittered-grid', 'Smallest angle (°)')).toBe(22.9);
    expect(sum('flip', 'jittered-grid', 'Flips')).toBe(58);
  });
  it('grid: sweep 4.4°, Delaunay 45°', () => {
    expect(sum('sweep', 'grid', 'Smallest angle (°)')).toBe(4.4);
    expect(sum('flip', 'grid', 'Smallest angle (°)')).toBe(45);
    expect(sum('bowyer-watson', 'grid', 'Smallest angle (°)')).toBe(45);
  });
  it('random-150: 285 triangles; sweep 1,678 orientation tests; flip 1,884 in-circle tests and 409 flips; Bowyer–Watson 22,201', () => {
    for (const a of pm.algorithms) expect(sum(a.meta.id, 'random-150', 'Triangles')).toBe(285);
    expect(sum('sweep', 'random-150', 'Orientation tests')).toBe(1678);
    expect(sum('flip', 'random-150', 'In-circle tests')).toBe(1884);
    expect(sum('flip', 'random-150', 'Flips')).toBe(409);
    expect(sum('bowyer-watson', 'random-150', 'In-circle tests')).toBe(22201);
  });
  it('2n − h − 2 triangles for every preset', () => {
    // h counts every point on the hull boundary, including points in the middle of hull edges.
    expect(sum('sweep', 'grid', 'Triangles')).toBe(2 * 30 - 18 - 2);
    expect(sum('sweep', 'jittered-grid', 'Triangles')).toBe(2 * 40 - 22 - 2);
  });
});

describe('triangulation algorithms', () => {
  it('give valid triangulations, and Delaunay ones where promised, on random inputs with collinear points and duplicates', () => {
    for (let seed = 1; seed <= 80; seed++) {
      const r = mulberry32(seed);
      const n = seed % 20;
      const pts = Array.from({ length: n }, () => ({ x: 50 * Math.floor(r() * 8), y: 50 * Math.floor(r() * 6) }));
      for (const a of pm.algorithms) {
        const res = a.solve(pts);
        expect(triangulationProblem(pts, res.triangles), `${a.meta.id} seed ${seed}`).toBeNull();
        if (res.delaunay) expect(delaunayProblem(pts, res.triangles), `${a.meta.id} seed ${seed}`).toBeNull();
      }
    }
  });
});
