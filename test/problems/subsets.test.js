// Every number quoted in the subsets page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/subsets/index.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const show = (subsets) => subsets.map((s) => `{${s.join(',')}}`).join(' ');
const changes = (algo, preset) => run(algo, preset).stats.changes;

describe('subsets claims', () => {
  it('n = 10: binary counting 2,036 changes (2^(n+1) - n - 2), Gray 1,023, recursion 2,046 with 2,047 calls', () => {
    expect(changes('binary-counting', 'n-10')).toBe(2036);
    expect(2 ** 11 - 10 - 2).toBe(2036);
    expect(changes('gray-code', 'n-10')).toBe(1023);
    expect(changes('backtracking', 'n-10')).toBe(2046);
    expect(run('backtracking', 'n-10').summary.Calls).toBe(2047);
    expect(run('gray-code', 'n-10').count).toBe(1024);
  });
  it('n = 4: binary 26, Gray 15, recursion 30 changes and 31 calls', () => {
    expect(changes('binary-counting', 'n-4')).toBe(26);
    expect(changes('gray-code', 'n-4')).toBe(15);
    expect(changes('backtracking', 'n-4')).toBe(30);
    expect(run('backtracking', 'n-4').summary.Calls).toBe(31);
  });
  it('binary counting n = 4: step 7 -> 8 removes three items and adds one', () => {
    const s = run('binary-counting', 'n-4').subsets;
    expect(s[7]).toEqual([1, 2, 3]);
    expect(s[8]).toEqual([4]);
  });
  it('orders for n = 3', () => {
    expect(show(run('binary-counting', 'n-3').subsets)).toBe('{} {1} {2} {1,2} {3} {1,3} {2,3} {1,2,3}');
    expect(show(run('gray-code', 'n-3').subsets)).toBe('{} {1} {1,2} {2} {2,3} {1,2,3} {1,3} {3}');
    expect(show(run('backtracking', 'n-3').subsets)).toBe('{} {3} {2} {2,3} {1} {1,3} {1,2} {1,2,3}');
  });
  it('Gray code: one item changes per step, flips follow 0 1 0 2 0 1 0 3, and the last subset is one item from the first', () => {
    const s = run('gray-code', 'n-4').subsets;
    const flips = s.slice(1).map((x, m) => {
      const prev = new Set(s[m]);
      const cur = new Set(x);
      const d = [...prev].filter((v) => !cur.has(v)).concat([...cur].filter((v) => !prev.has(v)));
      expect(d).toHaveLength(1);
      return d[0] - 1;
    });
    expect(flips.slice(0, 8)).toEqual([0, 1, 0, 2, 0, 1, 0, 3]);
    expect(s[s.length - 1]).toHaveLength(1);
  });
  it('refuses n above 12', () => {
    for (const a of pm.algorithms) expect(a.solve({ n: 13 }).error).toMatch(/8,192/);
  });
});
