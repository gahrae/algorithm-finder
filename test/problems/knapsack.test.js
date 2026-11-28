// Every number quoted in the knapsack page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/knapsack/index.js';

const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(input(preset));

describe('knapsack claims', () => {
  it('greedy finds the optimum on the hiking example (24) and 16 random items (163)', () => {
    expect(run('greedy-ratio', 'camping').value).toBe(24);
    expect(pm.optimum(input('camping'))).toBe(24);
    expect(run('greedy-ratio', 'random-16').value).toBe(163);
    expect(run('dynamic-programming', 'random-16').value).toBe(163);
  });
  it('greedy 175 vs optimum 176 on 24 items; DP table 1,275 cells; brute force refuses (16,777,216 subsets)', () => {
    expect(run('greedy-ratio', 'many-items').value).toBe(175);
    expect(run('dynamic-programming', 'many-items')).toMatchObject({ value: 176, summary: { 'Table cells': 1275 } });
    const bf = run('brute-force', 'many-items');
    expect(bf.error).toMatch(/16,777,216/);
  });
  it('the single-item check turns 2 into 10 on the one-big-item preset', () => {
    const res = run('greedy-ratio', 'one-big-item');
    expect(res.value).toBe(10);
    // Without the check, greedy would stop at the small item.
    expect(res.trace.steps.some((s) => /worth 10, more than the greedy set's 2/.test(s.note))).toBe(true);
  });
  it('greedy trap: greedy 9 (item A), optimum 14 (B and C), 36% below; DP uses 44 cells; brute force 8 subsets', () => {
    const g = run('greedy-ratio', 'greedy-trap');
    expect(g.value).toBe(9);
    expect(g.summary.Items).toBe('A');
    const dp = run('dynamic-programming', 'greedy-trap');
    expect(dp).toMatchObject({ value: 14, summary: { Items: 'B C', 'Table cells': 44 } });
    expect(pm.check(input('greedy-trap'), g).text).toMatch(/^36% below/);
    expect(run('brute-force', 'greedy-trap').summary['Subsets tried']).toBe(8);
  });
  it('large weights: DP 130,013 cells vs brute force 4,096 subsets, same optimum', () => {
    const dp = run('dynamic-programming', 'large-weights');
    const bf = run('brute-force', 'large-weights');
    expect(dp.summary['Table cells']).toBe(130013);
    expect(bf.summary['Subsets tried']).toBe(4096);
    expect(dp.value).toBe(bf.value);
    expect(input('large-weights').rows.length).toBe(12);
  });
  it('16 random items: brute force 65,536 subsets vs DP 1,037 cells', () => {
    expect(run('brute-force', 'random-16').summary['Subsets tried']).toBe(65536);
    expect(run('dynamic-programming', 'random-16').summary['Table cells']).toBe(1037);
  });
  it('DP refuses fractional weights', () => {
    expect(pm.algorithms.find((a) => a.meta.id === 'dynamic-programming').solve({ rows: [{ name: 'a', weight: 1.5, value: 2 }], capacity: 3 }).error).toBeTruthy();
  });
  it('greedy is never below half the optimum on any preset', () => {
    for (const p of pm.presets) {
      const best = pm.optimum(p.input());
      expect(run('greedy-ratio', p.id).value * 2).toBeGreaterThanOrEqual(best);
    }
  });
});
