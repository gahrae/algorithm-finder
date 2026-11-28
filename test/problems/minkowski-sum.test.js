// Every number quoted in the Minkowski sum page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/minkowski-sum/index.js';
import { splitInput, convexHull } from '../../src/problems/minkowski-sum/geometry.js';

const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(input(preset));
const sum = (algo, preset) => run(algo, preset).summary;

describe('Minkowski sum claims', () => {
  it('square plus triangle: 12 sums, 7 corners', () => {
    expect(sum('brute-force', 'square-triangle')).toMatchObject({ 'Point sums': 12, 'Sum corners': 7 });
  });
  it('16-gon plus 12-gon: all pairs 192 sums and 734 tests, hulls first 804 tests, edge merge 28 sums and 98 tests', () => {
    expect(sum('brute-force', 'polygons-16-12')).toMatchObject({ 'Point sums': 192, 'Orientation tests': 734, 'Sum corners': 28 });
    expect(sum('hull-first', 'polygons-16-12')['Orientation tests']).toBe(804);
    expect(sum('edge-merge', 'polygons-16-12')).toMatchObject({ 'Point sums': 28, 'Orientation tests': 98 });
  });
  it('point clouds: 450 sums / 1,749 tests; hulls first 72 / 408; edge merge 17 sums, 147 of 164 tests in the hulls', () => {
    expect(sum('brute-force', 'point-clouds')).toMatchObject({ 'Point sums': 450, 'Orientation tests': 1749 });
    expect(sum('hull-first', 'point-clouds')).toMatchObject({ 'Point sums': 72, 'Orientation tests': 408 });
    expect(sum('edge-merge', 'point-clouds')).toMatchObject({ 'Point sums': 17, 'Orientation tests': 164 });
    const { A, B } = splitInput(input('point-clouds'));
    let t = 0;
    convexHull(A, () => t++);
    convexHull(B, () => t++);
    expect(t).toBe(147);
  });
  it('two squares: 4 corners, fewer than 4 + 4', () => {
    expect(sum('edge-merge', 'two-squares')['Sum corners']).toBe(4);
  });
  it('robot and obstacle: same 8-corner answer; edge merge 8 sums, all pairs 15', () => {
    expect(sum('edge-merge', 'robot-obstacle')).toMatchObject({ 'Point sums': 8, 'Sum corners': 8 });
    expect(sum('brute-force', 'robot-obstacle')).toMatchObject({ 'Point sums': 15, 'Sum corners': 8 });
  });
  it('the sum never has more than m + n corners', () => {
    for (const p of pm.presets) {
      const { A, B } = splitInput(p.input());
      expect(sum('edge-merge', p.id)['Sum corners']).toBeLessThanOrEqual(convexHull(A).length + convexHull(B).length);
    }
  });
  it('all three agree on random inputs', () => {
    let s = 7;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 30; k++) {
      const pts = Array.from({ length: 2 + (k % 12) }, () => ({ x: Math.round(r() * 600), y: Math.round(r() * 400) }));
      for (const a of pm.algorithms) expect(pm.validate(pts, a.solve(pts))).toBeNull();
    }
  });
});
