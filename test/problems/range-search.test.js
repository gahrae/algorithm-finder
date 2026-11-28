// Every number quoted in the range search page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/range-search/index.js';
import { mulberry32 } from '../../src/lib/rng.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const checked = (algo, preset) => run(algo, preset).summary['Points checked'];
const reported = (preset) => run('brute-force', preset).found.length;

describe('range search claims', () => {
  it('points stay inside the 600 x 400 drawing area', () => {
    for (const p of pm.presets) for (const q of p.input()) {
      expect(q.x).toBeGreaterThanOrEqual(0); expect(q.x).toBeLessThanOrEqual(600);
      expect(q.y).toBeGreaterThanOrEqual(0); expect(q.y).toBeLessThanOrEqual(400);
    }
  });
  it('big-box: 268 of 300 inside; brute 300, kd 295, x-sorted 276', () => {
    expect(reported('big-box')).toBe(268);
    expect(checked('brute-force', 'big-box')).toBe(300);
    expect(checked('kd-tree', 'big-box')).toBe(295);
    expect(checked('x-sorted', 'big-box')).toBe(276);
  });
  it('small-box: 4 inside; brute 300, grid 11 (300 inserts), kd 24 (8,249 to build)', () => {
    expect(reported('small-box')).toBe(4);
    expect(checked('brute-force', 'small-box')).toBe(300);
    expect(checked('grid', 'small-box')).toBe(11);
    expect(run('grid', 'small-box').summary['Setup steps']).toBe(300);
    expect(checked('kd-tree', 'small-box')).toBe(24);
    expect(run('kd-tree', 'small-box').summary['Setup steps']).toBe(8249);
  });
  it('wide-flat: 16 inside; grid 20, kd 74, x-sorted 300', () => {
    expect(reported('wide-flat')).toBe(16);
    expect(checked('grid', 'wide-flat')).toBe(20);
    expect(checked('kd-tree', 'wide-flat')).toBe(74);
    expect(checked('x-sorted', 'wide-flat')).toBe(300);
  });
  it('tall-thin: x-sorted checks exactly the 11 points inside; kd 39', () => {
    expect(reported('tall-thin')).toBe(11);
    expect(checked('x-sorted', 'tall-thin')).toBe(11);
    expect(checked('kd-tree', 'tall-thin')).toBe(39);
  });
  it('clustered: 250 in the cluster; 19 inside; grid 178, kd 47', () => {
    expect(pm.presets.find((p) => p.id === 'clustered').input().length).toBe(302);
    expect(reported('clustered')).toBe(19);
    expect(checked('grid', 'clustered')).toBe(178);
    expect(checked('kd-tree', 'clustered')).toBe(47);
  });
});

describe('range search algorithms', () => {
  it('agree with a direct check on random inputs with duplicates and edge points', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const r = mulberry32(seed);
      const n = seed % 30;
      const pts = Array.from({ length: n }, () => ({ x: 25 * Math.floor(r() * 24), y: 25 * Math.floor(r() * 16) }));
      for (const a of pm.algorithms) expect(pm.validate(pts, a.solve(pts)), `${a.meta.id} seed ${seed}`).toBeNull();
    }
  });
});
