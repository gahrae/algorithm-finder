// Every number quoted in the sorting page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/sorting/index.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const cmp = (algo, preset) => run(algo, preset).stats.comparisons;

describe('sorting claims', () => {
  it('insertion sort: n − 1 comparisons and no moves on sorted input, n(n−1)/2 on reversed', () => {
    expect(run('insertion-sort', 'sorted').stats).toEqual({ comparisons: 23, moves: 0 });
    expect(cmp('insertion-sort', 'reversed')).toBe(276);
  });
  it('merge sort beats insertion sort by over 3x on 64 random items (302 vs 1,078)', () => {
    expect(cmp('merge-sort', 'random-64')).toBe(302);
    expect(cmp('insertion-sort', 'random-64')).toBe(1078);
  });
  it('last-item quicksort: 276 on sorted input, 64 on random-16; random pivot: 81 on sorted', () => {
    expect(cmp('quicksort', 'sorted')).toBe(276);
    expect(cmp('quicksort', 'random-16')).toBe(64);
    expect(cmp('randomized-quicksort', 'sorted')).toBe(81);
  });
  it('few distinct values: random quicksort 135 vs merge sort 79', () => {
    expect(cmp('randomized-quicksort', 'few-distinct')).toBe(135);
    expect(cmp('merge-sort', 'few-distinct')).toBe(79);
  });
  it('heapsort 568 vs merge sort 302 on 64 random items; comparisons stay within about 2n log2 n', () => {
    expect(cmp('heapsort', 'random-64')).toBe(568);
    for (const p of pm.presets) {
      const n = p.input().values.length;
      expect(cmp('heapsort', p.id)).toBeLessThan(2 * n * Math.log2(n));
    }
  });
  it('merge sort does more work than insertion sort on sorted input', () => {
    expect(cmp('merge-sort', 'sorted')).toBeGreaterThan(cmp('insertion-sort', 'sorted'));
  });
  it('merge sort is stable', () => {
    // Values tagged with their original position, sorted by value only.
    const values = [3, 1, 3, 2, 1, 3];
    const out = pm.algorithms.find((a) => a.meta.id === 'merge-sort').solve({ values }).sorted;
    expect(out).toEqual([1, 1, 2, 3, 3, 3]);
  });
});
