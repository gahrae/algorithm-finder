// Every number quoted in the shape similarity page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/shape-similarity/index.js';
import { splitCurves } from '../../src/problems/shape-similarity/curves.js';

const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(input(preset));
const sum = (algo, preset) => run(algo, preset).summary;
const work = (algo, preset) => sum(algo, preset)['Distance computations'];

/** Split every edge of both curves into pieces no longer than `step`, keeping the A/B halves equal in size. */
function densify(points, step) {
  const { A, B } = splitCurves(points);
  const dense = (C) => {
    const out = [C[0]];
    for (let k = 1; k < C.length; k++) {
      const p = C[k - 1];
      const q = C[k];
      const parts = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / step));
      for (let s = 1; s <= parts; s++) out.push({ x: p.x + ((q.x - p.x) * s) / parts, y: p.y + ((q.y - p.y) * s) / parts });
    }
    return out;
  };
  const a = dense(A);
  const b = dense(B);
  expect(a.length).toBe(b.length); // so the half-and-half split still separates them
  return [...a, ...b];
}

describe('shape similarity claims', () => {
  it('presets stay inside the drawing area and split as described', () => {
    for (const p of pm.presets) for (const q of p.input()) {
      expect(q.x).toBeGreaterThanOrEqual(0); expect(q.x).toBeLessThanOrEqual(600);
      expect(q.y).toBeGreaterThanOrEqual(0); expect(q.y).toBeLessThanOrEqual(400);
    }
    expect(splitCurves(input('uneven-sampling')).B.filter((p) => p.x <= 300).length).toBe(9);
    expect(splitCurves(input('uneven-sampling')).B.length).toBe(12);
  });

  it('similar: 69.4 for Hausdorff and Fréchet; 100 vs 101 distance computations', () => {
    expect(sum('hausdorff-brute', 'similar')).toEqual({ Distance: 69.4, 'Distance computations': 100 });
    expect(work('hausdorff-early-break', 'similar')).toBe(101);
    expect(sum('discrete-frechet', 'similar').Distance).toBe(69.4);
  });

  it('reversed: Hausdorff 20, Fréchet 480.4; early break does all 200 computations', () => {
    expect(sum('hausdorff-brute', 'reversed').Distance).toBe(20);
    expect(sum('discrete-frechet', 'reversed').Distance).toBe(480.4);
    expect(sum('hausdorff-early-break', 'reversed')).toMatchObject({ 'Distance computations': 200, 'Early breaks': 0 });
  });

  it('outlier: Hausdorff and Fréchet 198.3, DTW mean link 49.7', () => {
    expect(sum('hausdorff-brute', 'outlier').Distance).toBe(198.3);
    expect(sum('discrete-frechet', 'outlier').Distance).toBe(198.3);
    expect(sum('dtw', 'outlier')['Mean link']).toBe(49.7);
  });

  it('sparse: vertex methods say 107.7; densified to 10-unit pieces both give 40; within the longest-edge bound', () => {
    expect(sum('hausdorff-brute', 'sparse').Distance).toBe(107.7);
    expect(sum('discrete-frechet', 'sparse').Distance).toBe(107.7);
    const dense = densify(input('sparse'), 10);
    const H = pm.algorithms.find((a) => a.meta.id === 'hausdorff-brute').solve(dense).distance;
    const F = pm.algorithms.find((a) => a.meta.id === 'discrete-frechet').solve(dense).distance;
    expect(H).toBeCloseTo(40, 6);
    expect(F).toBeCloseTo(40, 6);
    const { A, B } = splitCurves(input('sparse'));
    const longest = Math.max(...[A, B].flatMap((C) => C.slice(1).map((p, k) => Math.hypot(p.x - C[k].x, p.y - C[k].y))));
    expect(longest).toBe(200);
    expect(run('discrete-frechet', 'sparse').distance - 40).toBeLessThanOrEqual(longest);
  });

  it('uneven sampling: DTW mean link 34, Fréchet 49.2, true gap 30', () => {
    expect(sum('dtw', 'uneven-sampling')['Mean link']).toBe(34);
    expect(sum('discrete-frechet', 'uneven-sampling').Distance).toBe(49.2);
  });

  it('large inputs: 14,400 vs 4,025 and 2,475 computations; Hausdorff 50; DTW total 4,854.4', () => {
    expect(work('hausdorff-brute', 'large-similar')).toBe(14400);
    expect(work('discrete-frechet', 'large-similar')).toBe(14400);
    expect(work('hausdorff-early-break', 'large-similar')).toBe(4025);
    expect(work('hausdorff-early-break', 'large-different')).toBe(2475);
    expect(sum('hausdorff-brute', 'large-similar').Distance).toBe(50);
    expect(sum('hausdorff-early-break', 'large-similar').Distance).toBe(50);
    expect(sum('dtw', 'large-similar')['Total cost']).toBe(4854.4);
  });

  it('early break always matches all pairs; discrete Fréchet is at least the Hausdorff distance', () => {
    for (const p of pm.presets) {
      const b = run('hausdorff-brute', p.id).distance;
      expect(run('hausdorff-early-break', p.id).distance).toBeCloseTo(b, 9);
      expect(run('discrete-frechet', p.id).distance).toBeGreaterThanOrEqual(b - 1e-9);
    }
  });
});
