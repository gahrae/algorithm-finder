// Every number quoted in the intersection detection page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/intersection-detection/index.js';
import { mulberry32 } from '../../src/lib/rng.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const tests = (algo, preset) => run(algo, preset).summary['Pair tests'];

describe('intersection detection claims', () => {
  it('points stay inside the 600 x 400 drawing area', () => {
    for (const p of pm.presets) for (const q of p.input()) {
      expect(q.x).toBeGreaterThanOrEqual(0); expect(q.x).toBeLessThanOrEqual(600);
      expect(q.y).toBeGreaterThanOrEqual(0); expect(q.y).toBeLessThanOrEqual(400);
    }
  });
  it('star: 12 segments, 66 tests and 66 intersecting pairs', () => {
    expect(tests('brute-force', 'star')).toBe(66);
    expect(run('brute-force', 'star').pairs.length).toBe(66);
  });
  it('short-30: 2 crossings; brute force 435 tests, sweep and prune 31 (+109 comparisons), Shamos–Hoey 1 test and 257 comparisons', () => {
    expect(run('brute-force', 'short-30').pairs.length).toBe(2);
    expect(tests('brute-force', 'short-30')).toBe(435);
    expect(tests('sweep-and-prune', 'short-30')).toBe(31);
    expect(run('sweep-and-prune', 'short-30').summary['Order comparisons']).toBe(109);
    expect(run('sweep-and-prune', 'short-30').pairs.length).toBe(2);
    expect(tests('shamos-hoey', 'short-30')).toBe(1);
    expect(run('shamos-hoey', 'short-30').summary['Order comparisons']).toBe(257);
  });
  it('ladder: no crossings; sweep and prune 190 tests, Shamos–Hoey 43', () => {
    expect(run('brute-force', 'ladder').pairs.length).toBe(0);
    expect(tests('brute-force', 'ladder')).toBe(190);
    expect(tests('sweep-and-prune', 'ladder')).toBe(190);
    expect(tests('shamos-hoey', 'ladder')).toBe(43);
    expect(run('shamos-hoey', 'ladder').pairs).toEqual([]);
  });
  it('ladder-crossed: 9 crossings; Shamos–Hoey stops after 32 tests with 1 pair', () => {
    expect(run('brute-force', 'ladder-crossed').pairs.length).toBe(9);
    expect(tests('shamos-hoey', 'ladder-crossed')).toBe(32);
    expect(run('shamos-hoey', 'ladder-crossed').pairs.length).toBe(1);
  });
});

describe('intersection detection algorithms', () => {
  it('match the exact all-pairs answer on random inputs full of touching, collinear and vertical segments', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const r = mulberry32(seed);
      const n = seed % 17;
      const pts = Array.from({ length: n }, () => ({ x: 50 * Math.floor(r() * 6), y: 50 * Math.floor(r() * 5) }));
      for (const a of pm.algorithms) expect(pm.validate(pts, a.solve(pts)), `${a.meta.id} seed ${seed}`).toBeNull();
    }
  });
  it('Shamos–Hoey says no exactly when there is no crossing, on random short segments', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const r = mulberry32(seed * 3);
      const pts = [];
      for (let k = 0; k < 8; k++) {
        const x = Math.floor(r() * 500);
        const y = Math.floor(r() * 350);
        pts.push({ x, y }, { x: x + Math.floor(r() * 80) - 40, y: y + Math.floor(r() * 80) - 40 });
      }
      const sh = pm.algorithms.find((a) => a.meta.id === 'shamos-hoey').solve(pts);
      expect(pm.validate(pts, sh), `seed ${seed}`).toBeNull();
    }
  });
});
