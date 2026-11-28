// Every number quoted in the Determinants and Permanents page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/determinants/index.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const mul = (algo, preset) => run(algo, preset).summary.Multiplications;

describe('determinants and permanents claims', () => {
  it('cofactor multiplications: 9, 205, 1,236, 69,280', () => {
    expect(mul('cofactor', 'three')).toBe(9);
    expect(mul('cofactor', 'triangular')).toBe(205);
    expect(mul('cofactor', 'random-6')).toBe(1236);
    expect(mul('cofactor', 'derangements-6')).toBe(1236);
    expect(mul('cofactor', 'random-8')).toBe(69280);
    expect(mul('cofactor', 'swap-needed')).toBe(9);
  });
  it('elimination: 8 on 3 × 3, 159 on 8 × 8, 69 on derangements, 4 on triangular', () => {
    expect(mul('elimination', 'three')).toBe(8);
    expect(mul('elimination', 'random-8')).toBe(159);
    expect(mul('elimination', 'derangements-6')).toBe(69);
    expect(mul('elimination', 'triangular')).toBe(4);
    expect(run('elimination', 'swap-needed').trace.steps.some((s) => /Swap rows/.test(s.note))).toBe(true);
  });
  it('the 1 to 9 matrix: determinant 0 (its last pivot is a rounding error below tolerance)', () => {
    expect(run('elimination', 'three').value).toBe(0);
    expect(run('cofactor', 'three').value).toBe(0);
  });
  it('derangements of 6: determinant −5, permanent 265', () => {
    expect(run('cofactor', 'derangements-6').value).toBe(-5);
    expect(run('elimination', 'derangements-6').value).toBeCloseTo(-5, 9);
    expect(run('permanent-brute-force', 'derangements-6').value).toBe(265);
    expect(run('ryser', 'derangements-6').value).toBe(265);
  });
  it('all ones 6 × 6: permanent 720', () => {
    expect(run('permanent-brute-force', 'all-ones-6').value).toBe(720);
    expect(run('ryser', 'all-ones-6').value).toBe(720);
  });
  it('permanent multiplications: brute 12 / 3,600 / 282,240; Ryser 14 / 315 / 1,785', () => {
    expect(mul('permanent-brute-force', 'three')).toBe(12);
    expect(mul('ryser', 'three')).toBe(14);
    expect(mul('permanent-brute-force', 'derangements-6')).toBe(3600);
    expect(mul('ryser', 'derangements-6')).toBe(315);
    expect(mul('permanent-brute-force', 'random-8')).toBe(282240);
    expect(mul('ryser', 'random-8')).toBe(1785);
  });
});
