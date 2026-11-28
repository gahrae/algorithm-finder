// Every number quoted in the Set Cover page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/set-cover/index.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const size = (algo, preset) => run(algo, preset).chosen.length;
const names = (algo, preset) => {
  const input = pm.presets.find((p) => p.id === preset).input();
  return run(algo, preset).chosen.map((i) => input.rows[i].name);
};

describe('Set Cover claims', () => {
  it('small example: greedy finds {1,2,3} and {4,5}', () => {
    expect(names('greedy', 'wikipedia').sort()).toEqual(['S1', 'S4']);
    expect(size('exact', 'wikipedia')).toBe(2);
    expect(run('exact', 'wikipedia').summary['Search nodes']).toBe(3);
  });
  it('greedy trap: 62 elements; greedy takes 5 (32, 16, 8, 4, 2), primal-dual 4, exact 2 (T0, T1) in 17 nodes', () => {
    const input = pm.presets.find((p) => p.id === 'greedy-trap').input();
    expect(new Set(input.rows.flatMap((r) => r.elements)).size).toBe(62);
    expect(names('greedy', 'greedy-trap')).toEqual(['S5', 'S4', 'S3', 'S2', 'S1']);
    expect(input.rows.map((r) => r.elements.length)).toEqual([2, 4, 8, 16, 32, 31, 31]);
    expect(size('primal-dual', 'greedy-trap')).toBe(4);
    expect(run('primal-dual', 'greedy-trap').summary['Max frequency f']).toBe(2);
    expect(names('exact', 'greedy-trap').sort()).toEqual(['T0', 'T1']);
    expect(run('exact', 'greedy-trap').summary['Search nodes']).toBe(17);
  });
  it('greedy stays within H(32) times the optimum on the trap (about 8.1)', () => {
    const H = Array.from({ length: 32 }, (_, i) => 1 / (i + 1)).reduce((a, b) => a + b);
    expect(H * 2).toBeCloseTo(8.1, 1);
    expect(size('greedy', 'greedy-trap')).toBeLessThanOrEqual(H * 2);
  });
  it('popular element: greedy 2, primal-dual takes all 7 (f = 7)', () => {
    expect(size('greedy', 'popular-element')).toBe(2);
    expect(size('primal-dual', 'popular-element')).toBe(7);
    expect(run('primal-dual', 'popular-element').summary['Max frequency f']).toBe(7);
  });
  it('10-cycle: primal-dual takes all 10, the best is 5 after 63 nodes', () => {
    expect(size('primal-dual', 'cycle')).toBe(10);
    expect(run('primal-dual', 'cycle').summary['Max frequency f']).toBe(2);
    expect(size('exact', 'cycle')).toBe(5);
    expect(run('exact', 'cycle').summary['Search nodes']).toBe(63);
  });
  it('random-20: greedy 9, exact 8 after 126 nodes', () => {
    expect(size('greedy', 'random-20')).toBe(9);
    expect(size('exact', 'random-20')).toBe(8);
    expect(run('exact', 'random-20').summary['Search nodes']).toBe(126);
  });
  it('36 sets: exact refuses, greedy answers', () => {
    expect(run('exact', 'too-many').error).toMatch(/30 sets/);
    expect(run('greedy', 'too-many').error).toBeUndefined();
  });
});
