// Every number quoted in the point location page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/point-location/index.js';
import { locate } from '../../src/problems/point-location/poly.js';
import { mulberry32 } from '../../src/lib/rng.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const ids = pm.algorithms.map((a) => a.meta.id);

describe('point location claims', () => {
  it('points stay inside the 600 x 400 drawing area', () => {
    for (const p of pm.presets) for (const q of p.input()) {
      expect(q.x).toBeGreaterThanOrEqual(0); expect(q.x).toBeLessThanOrEqual(600);
      expect(q.y).toBeGreaterThanOrEqual(0); expect(q.y).toBeLessThanOrEqual(400);
    }
  });
  it('pocket: two crossings, outside for every general method', () => {
    expect(run('ray-casting', 'pocket').summary.Crossings).toBe(2);
    for (const a of ['ray-casting', 'winding-number', 'angle-summation']) expect(run(a, 'pocket').location).toBe('outside');
    expect(run('convex-binary-search', 'pocket').error).toBeTruthy();
  });
  it('through-corner: the ray hits a corner and counts 1 crossing, inside', () => {
    const p = pm.presets.find((x) => x.id === 'through-corner').input();
    expect(p.slice(1).some((c) => c.x === p[0].x && c.y < p[0].y)).toBe(true);
    expect(run('ray-casting', 'through-corner').summary.Crossings).toBe(1);
    for (const a of ids) expect(run(a, 'through-corner').location).toBe('inside');
  });
  it('comb: 15 crossings over 32 edges, inside; winding number 48 tests like ray casting', () => {
    const r = run('ray-casting', 'comb');
    expect(r.summary.Crossings).toBe(15);
    expect(r.summary['Edges looked at']).toBe(32);
    expect(r.location).toBe('inside');
    expect(r.summary['Orientation tests']).toBe(48);
    expect(run('winding-number', 'comb').summary['Orientation tests']).toBe(48);
    expect(run('winding-number', 'comb').location).toBe('inside');
  });
  it('pentagram: ray casting 2 crossings (outside), winding number −2 (inside) by both winding methods', () => {
    expect(run('ray-casting', 'pentagram').summary.Crossings).toBe(2);
    expect(run('ray-casting', 'pentagram').location).toBe('outside');
    expect(run('winding-number', 'pentagram').summary['Winding number']).toBe(-2);
    expect(run('winding-number', 'pentagram').location).toBe('inside');
    expect(run('angle-summation', 'pentagram').summary['Winding number']).toBe(-2);
    expect(run('convex-binary-search', 'pentagram').error).toBeTruthy();
  });
  it('convex-64: ray casting 64 edges and 66 tests, winding 66, angle 64 trig calls, binary search 9 (+126 setup)', () => {
    expect(run('ray-casting', 'convex-64').summary['Edges looked at']).toBe(64);
    expect(run('ray-casting', 'convex-64').summary['Orientation tests']).toBe(66);
    expect(run('winding-number', 'convex-64').summary['Orientation tests']).toBe(66);
    expect(run('angle-summation', 'convex-64').summary['Trig calls']).toBe(64);
    expect(run('convex-binary-search', 'convex-64').summary['Orientation tests']).toBe(9);
    expect(run('convex-binary-search', 'convex-64').summary['Setup tests']).toBe(126);
    for (const a of ids) expect(run(a, 'convex-64').location).toBe('inside');
  });
  it('on-edge: every method reports the boundary', () => {
    for (const a of ids) expect(run(a, 'on-edge').location).toBe('boundary');
  });
  it('concave: binary search refuses, the others say inside', () => {
    expect(run('convex-binary-search', 'concave').error).toBeTruthy();
    for (const a of ['ray-casting', 'winding-number', 'angle-summation']) expect(run(a, 'concave').location).toBe('inside');
  });
});

describe('point location algorithms', () => {
  it('match the exact reference on random polygons and grid-aligned queries', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const r = mulberry32(seed);
      const n = 1 + (seed % 9);
      // Coarse coordinates make corners on the ray and points on edges common.
      const pts = Array.from({ length: n }, () => ({ x: 50 * Math.floor(r() * 8), y: 50 * Math.floor(r() * 6) }));
      for (const a of pm.algorithms) {
        const res = a.solve(pts);
        if (res.error) continue;
        expect(res.location, `${a.meta.id} seed ${seed}`).toBe(locate(pts, res.rule));
      }
    }
  });
});
