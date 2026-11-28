// Every number quoted in the nearest neighbour page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/nearest-neighbor-search/index.js';
import { mulberry32 } from '../../src/lib/rng.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const dc = (algo, preset) => run(algo, preset).summary['Distance computations'];

describe('nearest neighbour claims', () => {
  it('points stay inside the 600 x 400 drawing area', () => {
    for (const p of pm.presets) for (const q of p.input()) {
      expect(q.x).toBeGreaterThanOrEqual(0); expect(q.x).toBeLessThanOrEqual(600);
      expect(q.y).toBeGreaterThanOrEqual(0); expect(q.y).toBeLessThanOrEqual(400);
    }
  });
  it('uniform-200: brute 200, grid 20 (200 inserts), kd 14 (4,686 to build), x-sweep 10 (fewest)', () => {
    expect(dc('brute-force', 'uniform-200')).toBe(200);
    expect(dc('grid', 'uniform-200')).toBe(20);
    expect(run('grid', 'uniform-200').summary['Setup steps']).toBe(200);
    expect(dc('kd-tree', 'uniform-200')).toBe(14);
    expect(run('kd-tree', 'uniform-200').summary['Setup steps']).toBe(4686);
    expect(dc('x-sweep', 'uniform-200')).toBe(10);
  });
  it('small-12: brute force 12', () => {
    expect(dc('brute-force', 'small-12')).toBe(12);
  });
  it('clustered: 180 of 200 in the cluster; grid 182, kd 15', () => {
    expect(pm.presets.find((p) => p.id === 'clustered').input().length).toBe(201);
    expect(dc('grid', 'clustered')).toBe(182);
    expect(dc('kd-tree', 'clustered')).toBe(15);
  });
  it('circle: grid 100 of 100, kd 99 of 100', () => {
    expect(dc('grid', 'circle')).toBe(100);
    expect(dc('kd-tree', 'circle')).toBe(99);
  });
  it('vertical-band: x-sweep 101 of 150, kd 30', () => {
    expect(dc('x-sweep', 'vertical-band')).toBe(101);
    expect(dc('kd-tree', 'vertical-band')).toBe(30);
  });
});

describe('nearest neighbour algorithms', () => {
  it('find a closest point on random inputs with ties and duplicates', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const r = mulberry32(seed);
      const n = seed % 25;
      const pts = Array.from({ length: n }, () => ({ x: 25 * Math.floor(r() * 24), y: 25 * Math.floor(r() * 16) }));
      for (const a of pm.algorithms) expect(pm.validate(pts, a.solve(pts)), `${a.meta.id} seed ${seed}`).toBeNull();
    }
  });
});
