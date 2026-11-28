// Every number quoted in the searching page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/searching/index.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const probes = (algo, preset) => run(algo, preset).stats.probes;

describe('searching claims', () => {
  it('unsorted: linear search finds it in 12 probes; the others refuse', () => {
    expect(run('linear-search', 'unsorted').index).toBe(11);
    expect(probes('linear-search', 'unsorted')).toBe(12);
    for (const a of ['binary-search', 'interpolation-search', 'exponential-search']) expect(run(a, 'unsorted').error).toMatch(/increasing order/);
  });
  it('sorted-32: linear 23, binary 5, interpolation 4, exponential 9', () => {
    expect(probes('linear-search', 'sorted-32')).toBe(23);
    expect(probes('binary-search', 'sorted-32')).toBe(5);
    expect(probes('interpolation-search', 'sorted-32')).toBe(4);
    expect(probes('exponential-search', 'sorted-32')).toBe(9);
    expect(run('binary-search', 'sorted-32').index).toBe(22);
  });
  it('missing: linear 32, binary 5, exponential 9', () => {
    expect(run('linear-search', 'missing').index).toBe(-1);
    expect(probes('linear-search', 'missing')).toBe(32);
    expect(probes('binary-search', 'missing')).toBe(5);
    expect(probes('exponential-search', 'missing')).toBe(9);
  });
  it('near-start: linear 3, binary 6, exponential 4; target at position 2 of 64', () => {
    expect(run('linear-search', 'near-start').index).toBe(2);
    expect(pm.presets.find((p) => p.id === 'near-start').input().values).toHaveLength(64);
    expect(probes('linear-search', 'near-start')).toBe(3);
    expect(probes('binary-search', 'near-start')).toBe(6);
    expect(probes('exponential-search', 'near-start')).toBe(4);
  });
  it('evenly spaced: interpolation 3 probes, first guess is position 50; binary 6', () => {
    expect(probes('interpolation-search', 'evenly-spaced')).toBe(3);
    expect(probes('binary-search', 'evenly-spaced')).toBe(6);
    const steps = run('interpolation-search', 'evenly-spaced').trace.steps;
    expect(steps[0].pointers.pos).toBe(50);
  });
  it('outlier: interpolation 31 probes, each guess at the bottom of the range; binary 4', () => {
    expect(probes('interpolation-search', 'outlier')).toBe(31);
    expect(probes('binary-search', 'outlier')).toBe(4);
    const guesses = run('interpolation-search', 'outlier').trace.steps.filter((s) => s.pointers?.pos !== undefined);
    expect(guesses.every((s) => s.pointers.pos === s.pointers.lo)).toBe(true);
  });
  it('binary search never exceeds floor(log2 n) + 1 probes on any sorted preset', () => {
    for (const p of pm.presets) {
      const input = p.input();
      const res = pm.algorithms.find((a) => a.meta.id === 'binary-search').solve(input);
      if (res.error) continue;
      expect(res.stats.probes).toBeLessThanOrEqual(Math.floor(Math.log2(input.values.length)) + 1);
    }
  });
});
