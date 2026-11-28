// Every number quoted in the permutations page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/permutations/index.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const str = (perms) => perms.map((p) => p.join(''));
/** Positions that differ between consecutive permutations. */
const diffs = (perms) => perms.slice(1).map((p, k) => p.map((v, i) => (v !== perms[k][i] ? i : -1)).filter((i) => i >= 0));

describe('permutations claims', () => {
  it('n = 8: 40,320 permutations; lexicographic 62,212 swaps and 124,076 comparisons (1.54 and 3.08 each); Heap 40,319', () => {
    const lex = run('lexicographic', 'n-8');
    expect(lex.count).toBe(40320);
    expect(lex.stats).toEqual({ swaps: 62212, comparisons: 124076 });
    expect(Math.round((62212 / 40320) * 100) / 100).toBe(1.54);
    expect(Math.round((124076 / 40320) * 100) / 100).toBe(3.08);
    expect(run('heap', 'n-8').stats.swaps).toBe(40319);
  });
  it('lexicographic order for n = 3 is sorted order: 123 132 213 231 312 321', () => {
    expect(str(run('lexicographic', 'n-3').perms)).toEqual(['123', '132', '213', '231', '312', '321']);
  });
  it('lexicographic n = 4: 34 swaps in 23 steps; 1432 -> 2134 changes three positions', () => {
    const r = run('lexicographic', 'n-4');
    expect(r.stats.swaps).toBe(34);
    const s = str(r.perms);
    expect(s[s.indexOf('1432') + 1]).toBe('2134');
  });
  it('the 1 8 7 6 5 4 3 2 -> 2 1 3 4 5 6 7 8 step in the worked example', () => {
    const s = str(run('lexicographic', 'n-8').perms);
    expect(s[s.indexOf('18765432') + 1]).toBe('21345678');
  });
  it("Heap's: 23 swaps for n = 4, one pair per step; order for n = 3; n = 3 list is the start of n = 4", () => {
    const h4 = run('heap', 'n-4');
    expect(h4.stats.swaps).toBe(23);
    expect(diffs(h4.perms).every((d) => d.length === 2)).toBe(true);
    expect(str(run('heap', 'n-3').perms)).toEqual(['123', '213', '312', '132', '231', '321']);
    expect(str(h4.perms.slice(0, 6))).toEqual(['1234', '2134', '3124', '1324', '2314', '3214']);
  });
  it("Heap's n = 4 swaps some items that are not neighbours, including the first and last", () => {
    const d = diffs(run('heap', 'n-4').perms);
    expect(d.some(([i, j]) => j - i > 1)).toBe(true);
    expect(d.some(([i, j]) => i === 0 && j === 3)).toBe(true);
  });
  it('SJT: 23 swaps for n = 4, all adjacent; order for n = 3', () => {
    const s4 = run('sjt', 'n-4');
    expect(s4.stats.swaps).toBe(23);
    expect(diffs(s4.perms).every((d) => d.length === 2 && d[1] - d[0] === 1)).toBe(true);
    expect(str(run('sjt', 'n-3').perms)).toEqual(['123', '132', '312', '321', '231', '213']);
  });
  it('refuses n above 8', () => {
    for (const a of pm.algorithms) expect(a.solve({ n: 9 }).error).toMatch(/362,880/);
  });
});
