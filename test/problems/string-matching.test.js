// Every number quoted in the string matching page's claims.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/string-matching/index.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input()).summary;
const cmp = (algo, preset) => run(algo, preset)['Character comparisons'];

describe('string matching claims', () => {
  it('worst case: brute force 216, KMP 88', () => {
    expect(cmp('naive', 'worst-case')).toBe(216);
    expect(cmp('kmp', 'worst-case')).toBe(88);
  });
  it('long word: brute force 63, Horspool 16, KMP 72; Rabin–Karp has one false alarm', () => {
    expect(cmp('naive', 'long-word')).toBe(63);
    expect(cmp('horspool', 'long-word')).toBe(16);
    expect(cmp('kmp', 'long-word')).toBe(72);
    expect(run('rabin-karp', 'long-word')['False alarms']).toBe(1);
  });
  it('English: brute force finds 5 matches with 58 comparisons', () => {
    expect(run('naive', 'english')).toMatchObject({ Matches: 5, 'Character comparisons': 58 });
  });
  it('repeats: KMP 16 vs brute force 24', () => {
    expect(cmp('kmp', 'repeats')).toBe(16);
    expect(cmp('naive', 'repeats')).toBe(24);
  });
  it('Horspool worst case: 180 vs brute force 36', () => {
    expect(cmp('horspool', 'horspool-worst')).toBe(180);
    expect(cmp('naive', 'horspool-worst')).toBe(36);
  });
  it('no match: Rabin–Karp compares no characters; Horspool jumps 3 at a time', () => {
    expect(cmp('rabin-karp', 'no-match')).toBe(0);
    const input = pm.presets.find((p) => p.id === 'no-match').input();
    const steps = pm.algorithms.find((a) => a.meta.id === 'horspool').solve(input).trace.steps.filter((s) => s.vars?.['next shift']);
    const jumps = steps.map((s) => s.vars['next shift']);
    expect(jumps.filter((j) => j === 3).length / jumps.length).toBeGreaterThan(0.8);
  });
});
