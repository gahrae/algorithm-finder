// Every number quoted in the random number page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/random-numbers/index.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const s = (algo, preset) => run(algo, preset).summary;

describe('random number claims', () => {
  it('middle-square from 0540: 2916, 5030, 3009, then 0540 again; 4 distinct values in 200', () => {
    const r = run('middle-square', 'short-cycle');
    expect(r.values.slice(0, 5).map((u) => Math.round(u * 10000))).toEqual([2916, 5030, 3009, 540, 2916]);
    expect(r.stats.repeat).toEqual({ at: 4, cycle: 4 });
    expect(r.summary['Distinct outputs']).toBe(4);
  });
  it('middle-square from 1234: 55 non-zero numbers then 0 forever', () => {
    const r = run('middle-square', 'to-zero');
    const ints = r.values.map((u) => Math.round(u * 10000));
    expect(ints.slice(0, 55).every((x) => x !== 0)).toBe(true);
    expect(ints.slice(55).every((x) => x === 0)).toBe(true);
  });
  it('middle-square from 42: 0 after 3 outputs, all 1,200 rolls are a 1, chi-squared 6,000', () => {
    const r = run('middle-square', 'dice-1200');
    expect(r.values.slice(0, 4).map((u) => Math.round(u * 10000))).toEqual([17, 2, 0, 0]);
    expect(r.stats.counts).toEqual([1200, 0, 0, 0, 0, 0]);
    expect(r.stats.chi).toBe(6000);
  });
  it('LCG: chi-squared 3.04 (1,200) and 7.81 (5,000); 100% odd/even switches on every preset; 200 distinct from seed 540', () => {
    expect(s('lcg', 'dice-1200')['Chi-squared (die)']).toBe(3.04);
    expect(s('lcg', 'dice-5000')['Chi-squared (die)']).toBe(7.81);
    for (const p of pm.presets) expect(s('lcg', p.id)['Odd/even switches (%)']).toBe(100);
    expect(s('lcg', 'short-cycle')['Distinct outputs']).toBe(200);
  });
  it('Xorshift32: chi-squared 2.5 and 51.1% switches on 5,000; 48.7% on 1,200; 200 distinct from seed 540', () => {
    expect(s('xorshift', 'dice-5000')).toMatchObject({ 'Chi-squared (die)': 2.5, 'Odd/even switches (%)': 51.1 });
    expect(s('xorshift', 'dice-1200')['Odd/even switches (%)']).toBe(48.7);
    expect(s('xorshift', 'short-cycle')['Distinct outputs']).toBe(200);
  });
  it('Mulberry32: chi-squared 6 and 50.1% on 5,000; 9.31 on 1,200, the highest of the 32-bit generators but under 11.07', () => {
    expect(s('mulberry32', 'dice-5000')).toMatchObject({ 'Chi-squared (die)': 6, 'Odd/even switches (%)': 50.1 });
    const m = s('mulberry32', 'dice-1200')['Chi-squared (die)'];
    expect(m).toBe(9.31);
    expect(m).toBeGreaterThan(s('lcg', 'dice-1200')['Chi-squared (die)']);
    expect(m).toBeGreaterThan(s('xorshift', 'dice-1200')['Chi-squared (die)']);
    expect(m).toBeLessThan(11.07);
  });
  it('Mulberry32 here matches the site-wide generator in src/lib/rng.js', async () => {
    const { mulberry32 } = await import('../../src/lib/rng.js');
    const r = mulberry32(42);
    const ours = pm.algorithms.find((a) => a.meta.id === 'mulberry32').solve({ seed: 42, count: 5 }).values;
    expect(ours).toEqual([r(), r(), r(), r(), r()]);
  });
  it('xorshift with seed 0 starts from 1 instead of sticking at 0', () => {
    const v = pm.algorithms.find((a) => a.meta.id === 'xorshift').solve({ seed: 0, count: 3 }).values;
    expect(v.every((u) => u > 0)).toBe(true);
  });
});
