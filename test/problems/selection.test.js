// Every number quoted in the selection page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/selection/index.js';

const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(input(preset));
const cmp = (algo, preset) => run(algo, preset).stats.comparisons;

describe('selection claims', () => {
  it('median of 64: sort 302, quickselect 178 (about 2.8n), median of medians 373', () => {
    expect(cmp('sort-then-pick', 'median-64')).toBe(302);
    expect(cmp('quickselect', 'median-64')).toBe(178);
    expect(Math.round((178 / 64) * 10) / 10).toBe(2.8);
    expect(cmp('median-of-medians', 'median-64')).toBe(373);
  });
  it('smallest of 64: sort still 302, quickselect 89, last-item pivot 155', () => {
    expect(cmp('sort-then-pick', 'smallest-64')).toBe(302);
    expect(cmp('quickselect', 'smallest-64')).toBe(89);
    expect(cmp('quickselect-last', 'smallest-64')).toBe(155);
    expect(input('smallest-64').values.length - 1).toBe(63);
  });
  it('sorted, smallest: last-item pivot 496 = n(n-1)/2, random 99, median of medians 132', () => {
    expect(cmp('quickselect-last', 'sorted-smallest')).toBe(496);
    expect((32 * 31) / 2).toBe(496);
    expect(cmp('quickselect', 'sorted-smallest')).toBe(99);
    expect(cmp('median-of-medians', 'sorted-smallest')).toBe(132);
  });
  it('sorted, median: last-item 391, median of medians 148, quickselect 145, merge sort 80', () => {
    expect(cmp('quickselect-last', 'sorted-median')).toBe(391);
    expect(cmp('median-of-medians', 'sorted-median')).toBe(148);
    expect(cmp('quickselect', 'sorted-median')).toBe(145);
    expect(cmp('sort-then-pick', 'sorted-median')).toBe(80);
  });
  it('every algorithm gives the same answer on every preset', () => {
    for (const p of pm.presets) {
      const answers = pm.algorithms.map((a) => a.solve(p.input()).value);
      expect(new Set(answers).size).toBe(1);
    }
  });
  it('median of medians stays linear on larger inputs: under 10n comparisons for n = 1000', () => {
    const values = Array.from({ length: 1000 }, (_, i) => (i * 7919) % 1009);
    const res = pm.algorithms.find((a) => a.meta.id === 'median-of-medians').solve({ values, k: 500 });
    expect(res.value).toBe([...values].sort((a, b) => a - b)[499]);
    expect(res.stats.comparisons).toBeLessThan(10 * 1000);
  });
});
