// Every number quoted in the Priority queues page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/priority-queues/index.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const cmp = (algo, preset) => run(algo, preset).summary.Comparisons;

describe('Priority queues claims', () => {
  it('mostly inserts: unsorted 57, heap 72, sorted 232', () => {
    expect(cmp('unsorted-array', 'mostly-inserts')).toBe(57);
    expect(cmp('binary-heap', 'mostly-inserts')).toBe(72);
    expect(cmp('sorted-array', 'mostly-inserts')).toBe(232);
  });
  it('fill then drain (30 + 30): unsorted 435, heap 202', () => {
    expect(cmp('unsorted-array', 'fill-then-drain')).toBe(435);
    expect(cmp('binary-heap', 'fill-then-drain')).toBe(202);
  });
  it('simulation: unsorted 380, sorted 382 (390 moves), heap 197', () => {
    expect(cmp('unsorted-array', 'simulation')).toBe(380);
    expect(run('sorted-array', 'simulation').summary).toEqual({ Comparisons: 382, Moves: 390 });
    expect(cmp('binary-heap', 'simulation')).toBe(197);
  });
  it('decreasing: sorted 19, heap 86', () => {
    expect(cmp('sorted-array', 'decreasing')).toBe(19);
    expect(cmp('binary-heap', 'decreasing')).toBe(86);
  });
  it('increasing: sorted 190 comparisons and 210 moves, heap 51', () => {
    expect(run('sorted-array', 'increasing').summary).toEqual({ Comparisons: 190, Moves: 210 });
    expect(cmp('binary-heap', 'increasing')).toBe(51);
  });
  it('mixed (24 inserts, 12 pops): sorted 69 and 73 moves, heap 86 and 134 moves', () => {
    const rows = pm.presets.find((p) => p.id === 'mixed').input().rows;
    expect(rows.filter((r) => r.op === 'pop')).toHaveLength(12);
    expect(run('sorted-array', 'mixed').summary).toEqual({ Comparisons: 69, Moves: 73 });
    expect(run('binary-heap', 'mixed').summary).toEqual({ Comparisons: 86, Moves: 134 });
  });
  it('heap stays within 1 + lg n per insert and 2 lg n per pop', () => {
    for (const p of pm.presets) {
      const rows = p.input().rows;
      let n = 0;
      let bound = 0;
      for (const r of rows) {
        if (r.op === 'pop') {
          if (n > 1) bound += 2 * Math.log2(n);
          n = Math.max(0, n - 1);
        } else {
          n++;
          bound += 1 + Math.log2(n);
        }
      }
      expect(cmp('binary-heap', p.id)).toBeLessThanOrEqual(bound);
    }
  });
});
