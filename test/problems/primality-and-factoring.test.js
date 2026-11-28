// Every number quoted in the primality and factoring page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/primality-and-factoring/index.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const s = (algo, preset) => run(algo, preset).summary;

describe('primality and factoring claims', () => {
  it('trial division: 10! in 17 divisions; 8051 in 43; 1,000,000,007 in 15,811; semiprime 499,993; 2^61 − 1 refused', () => {
    expect(s('trial-division', 'smooth')['Trial divisions']).toBe(17);
    expect(s('trial-division', 'rho-example')).toMatchObject({ 'Trial divisions': 43, Factors: '83 × 97' });
    expect(s('trial-division', 'prime-1e9')['Trial divisions']).toBe(15811);
    expect(s('trial-division', 'semiprime')['Trial divisions']).toBe(499993);
    expect(run('trial-division', 'mersenne-61').error).toBeTruthy();
    expect(Math.round(Math.sqrt(2 ** 61) / 2 / 1e6)).toBe(759);
  });
  it('trial division takes 213 divisions on 56,052,361', () => {
    expect(s('trial-division', 'carmichael-big')['Trial divisions']).toBe(213);
  });
  it('Fermat: 220 mults on 1,000,000,007 vs Miller–Rabin 516; 60 on the semiprime', () => {
    expect(s('fermat', 'prime-1e9')).toMatchObject({ Verdict: 'probably prime', 'Modular multiplications': 220 });
    expect(s('miller-rabin', 'prime-1e9')).toMatchObject({ Verdict: 'prime', 'Modular multiplications': 516 });
    expect(s('fermat', 'semiprime')).toMatchObject({ Verdict: 'composite', 'Modular multiplications': 60 });
  });
  it('Carmichael 56,052,361 fools Fermat (5 rounds pass); Miller–Rabin catches it with the first base, 36 mults', () => {
    const f = run('fermat', 'carmichael-big');
    expect(f.verdict).toBe('probably prime');
    expect(f.trace.steps.at(-1).table.cells).toHaveLength(5);
    const m = run('miller-rabin', 'carmichael-big');
    expect(m.summary).toMatchObject({ Verdict: 'composite', 'Modular multiplications': 36 });
    expect(m.trace.steps.at(-1).table.cells).toHaveLength(1);
    expect(211 * 421 * 631).toBe(56052361);
  });
  it('Fermat catches 561 because a base shares a factor with it', () => {
    const f = run('fermat', 'carmichael-561');
    expect(f.verdict).toBe('composite');
    const witness = BigInt(f.trace.steps.at(-1).table.cells.at(-1)[0]);
    const g = (a, b) => (b ? g(b, a % b) : a);
    expect(g(witness, 561n)).toBeGreaterThan(1n);
  });
  it('Miller–Rabin: 2^61 − 1 proved prime with 1,428 mults; semiprime composite with 59', () => {
    expect(s('miller-rabin', 'mersenne-61')).toMatchObject({ Verdict: 'prime', 'Modular multiplications': 1428 });
    expect(s('miller-rabin', 'semiprime')).toMatchObject({ Verdict: 'composite', 'Modular multiplications': 59 });
  });
  it("Pollard's rho: 606 steps on the semiprime, 3 on 8051 (finds 97 first), 12 on 10!, 30 on 56,052,361", () => {
    expect(s('pollard-rho', 'semiprime')).toMatchObject({ 'Rho steps': 606, Factors: '999983 × 1000003' });
    const r = run('pollard-rho', 'rho-example');
    expect(r.summary['Rho steps']).toBe(3);
    expect(r.trace.steps.some((st) => /= 97$/.test(st.value) && /Found a factor: 97/.test(st.note))).toBe(true);
    expect(s('pollard-rho', 'smooth')['Rho steps']).toBe(12);
    expect(s('pollard-rho', 'carmichael-big')['Rho steps']).toBe(30);
  });
  it('Miller–Rabin rejects every composite preset with its first base', () => {
    for (const id of ['rho-example', 'carmichael-561', 'carmichael-big', 'semiprime']) {
      const m = run('miller-rabin', id);
      expect(m.verdict).toBe('composite');
      expect(m.trace.steps.at(-1).table.cells).toHaveLength(1);
    }
  });
});
