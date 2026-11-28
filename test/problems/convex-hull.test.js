// Every number quoted in the convex hull page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/convex-hull/index.js';
import { referenceHull, hullProblem } from '../../src/problems/convex-hull/geom.js';
import { mulberry32 } from '../../src/lib/rng.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const tests = (algo, preset) => run(algo, preset).summary['Orientation tests'];

describe('convex hull claims', () => {
  it('points stay inside the 600 x 400 drawing area', () => {
    for (const p of pm.presets) for (const q of p.input()) {
      expect(q.x).toBeGreaterThanOrEqual(0); expect(q.x).toBeLessThanOrEqual(600);
      expect(q.y).toBeGreaterThanOrEqual(0); expect(q.y).toBeLessThanOrEqual(400);
    }
  });
  it('few-corners: 4 corners; gift wrapping 472 vs Graham 914 (680 while sorting); monotone 461 + 677; quickhull 348', () => {
    expect(run('gift-wrapping', 'few-corners').hull.length).toBe(4);
    expect(tests('gift-wrapping', 'few-corners')).toBe(472);
    expect(tests('graham-scan', 'few-corners')).toBe(914);
    expect(run('graham-scan', 'few-corners').summary['Sort comparisons']).toBe(680);
    expect(tests('monotone-chain', 'few-corners')).toBe(461);
    expect(run('monotone-chain', 'few-corners').summary['Sort comparisons']).toBe(677);
    expect(tests('quickhull', 'few-corners')).toBe(348);
  });
  it('circle-40: every point is a corner; gift wrapping 1,520 = 40 x 38, Graham 191, monotone 112, quickhull 188', () => {
    expect(run('gift-wrapping', 'circle-40').hull.length).toBe(40);
    expect(tests('gift-wrapping', 'circle-40')).toBe(1520);
    expect(tests('graham-scan', 'circle-40')).toBe(191);
    expect(tests('monotone-chain', 'circle-40')).toBe(112);
    expect(tests('quickhull', 'circle-40')).toBe(188);
  });
  it('random-200: 13 corners; gift wrapping 2,574, Graham 1,661, monotone 781 + 1,283, quickhull 730', () => {
    expect(run('gift-wrapping', 'random-200').hull.length).toBe(13);
    expect(tests('gift-wrapping', 'random-200')).toBe(2574);
    expect(tests('graham-scan', 'random-200')).toBe(1661);
    expect(tests('monotone-chain', 'random-200')).toBe(781);
    expect(run('monotone-chain', 'random-200').summary['Sort comparisons']).toBe(1283);
    expect(tests('quickhull', 'random-200')).toBe(730);
  });
  it('grid: every algorithm gives the 4 true corners', () => {
    for (const a of pm.algorithms) expect(run(a.meta.id, 'grid').hull.length).toBe(4);
  });
});

describe('convex hull algorithms', () => {
  it('agree with the reference hull on random and degenerate inputs', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const r = mulberry32(seed);
      const n = seed % 12;
      // Coarse coordinates make collinear points and duplicates common.
      const pts = Array.from({ length: n }, () => ({ x: 100 * Math.floor(r() * 4), y: 100 * Math.floor(r() * 3) }));
      for (const a of pm.algorithms) {
        const res = a.solve(pts);
        expect(hullProblem(pts, res.hull), `${a.meta.id} seed ${seed}`).toBeNull();
        expect(res.hull.length).toBe(referenceHull(pts).length);
      }
    }
  });
});
