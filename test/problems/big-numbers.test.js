// Every number quoted in the big-number page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/big-numbers/index.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input()).summary;
const mults = (algo, preset) => run(algo, preset)['Digit multiplications'];
const ops = (algo, preset) => run(algo, preset)['All digit operations'];

describe('big-number multiplication claims', () => {
  it('schoolbook makes exactly n·m digit multiplications', () => {
    for (const p of pm.presets) {
      const { a, b } = p.input();
      expect(mults('schoolbook', p.id)).toBe(a.length * b.length);
    }
  });
  it('4 digits: schoolbook 16 mults and 48 ops; Karatsuba 85 ops; hybrid 48', () => {
    expect(run('schoolbook', 'four-digits')).toMatchObject({ 'Digit multiplications': 16, 'All digit operations': 48 });
    expect(ops('karatsuba', 'four-digits')).toBe(85);
    expect(ops('karatsuba-hybrid', 'four-digits')).toBe(48);
  });
  it('16 digits: Karatsuba 62 mults, 885 additions, 947 ops vs schoolbook 256 mults and 768 ops', () => {
    expect(run('karatsuba', 'sixteen-digits')).toMatchObject({ 'Digit multiplications': 62, 'Digit additions': 885, 'All digit operations': 947 });
    expect(run('schoolbook', 'sixteen-digits')).toMatchObject({ 'Digit multiplications': 256, 'All digit operations': 768 });
  });
  it('64 digits: schoolbook 12,288 ops, Karatsuba 9,869, hybrid 7,158', () => {
    expect(ops('schoolbook', 'sixty-four-digits')).toBe(12288);
    expect(ops('karatsuba', 'sixty-four-digits')).toBe(9869);
    expect(ops('karatsuba-hybrid', 'sixty-four-digits')).toBe(7158);
  });
  it('256 digits: mults 65,536 vs 5,242 (under 3^8 = 6,561) vs 14,934; ops 196,608 vs 92,574 vs 68,265', () => {
    expect(mults('schoolbook', 'two-fifty-six-digits')).toBe(65536);
    expect(mults('karatsuba', 'two-fifty-six-digits')).toBe(5242);
    expect(mults('karatsuba', 'two-fifty-six-digits')).toBeLessThan(3 ** 8);
    expect(mults('karatsuba-hybrid', 'two-fifty-six-digits')).toBe(14934);
    expect(ops('schoolbook', 'two-fifty-six-digits')).toBe(196608);
    expect(ops('karatsuba', 'two-fifty-six-digits')).toBe(92574);
    expect(ops('karatsuba-hybrid', 'two-fifty-six-digits')).toBe(68265);
  });
  it('64 × 4 digits: schoolbook 768 ops, Karatsuba 2,551, hybrid 1,555', () => {
    expect(ops('schoolbook', 'unbalanced')).toBe(768);
    expect(ops('karatsuba', 'unbalanced')).toBe(2551);
    expect(ops('karatsuba-hybrid', 'unbalanced')).toBe(1555);
  });
  it('doubling the length: schoolbook work x4, Karatsuba about x3', () => {
    expect(mults('schoolbook', 'two-fifty-six-digits') / mults('schoolbook', 'sixty-four-digits')).toBe(16);
    const r = mults('karatsuba', 'two-fifty-six-digits') / mults('karatsuba', 'sixty-four-digits');
    expect(r).toBeGreaterThan(8);
    expect(r).toBeLessThan(10);
  });
});
