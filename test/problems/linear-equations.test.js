// Every number quoted in the Solving Linear Equations page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/linear-equations/index.js';

const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(input(preset));
const ops = (algo, preset) => run(algo, preset).summary['Multiplications and divisions'];
const sweeps = (algo, preset) => run(algo, preset).summary.Sweeps;
const close = (x, want) => want.forEach((v, i) => expect(x[i]).toBeCloseTo(v, 8));

describe('linear equations claims', () => {
  it('operation counts match n(n+1)/2 divisions + (2n³+3n²−5n)/6 multiplications: 17, 36, 232', () => {
    const formula = (n) => (n * (n + 1)) / 2 + (2 * n ** 3 + 3 * n ** 2 - 5 * n) / 6;
    expect(ops('gauss-naive', 'textbook-3x3')).toBe(17);
    expect(ops('gauss-naive', 'diagonally-dominant')).toBe(36);
    expect(ops('gauss-naive', 'dominant-8')).toBe(232);
    expect(ops('gauss-partial-pivoting', 'dominant-8')).toBe(232);
    for (const [p, n] of [['textbook-3x3', 3], ['diagonally-dominant', 4], ['dominant-8', 8]]) expect(ops('gauss-naive', p)).toBe(formula(n));
  });
  it('textbook example: (2, 3, −1); pivoting makes two swaps, plain none', () => {
    close(run('gauss-naive', 'textbook-3x3').x, [2, 3, -1]);
    expect(run('gauss-naive', 'textbook-3x3').summary['Row swaps']).toBe(0);
    expect(run('gauss-partial-pivoting', 'textbook-3x3').summary['Row swaps']).toBe(2);
    expect(ops('gauss-partial-pivoting', 'textbook-3x3')).toBe(17);
  });
  it('plain elimination: 4 × 4 dominant residual below 1e-15', () => {
    expect(run('gauss-naive', 'diagonally-dominant').summary['Largest residual |Ax − b|']).toBeLessThan(1e-15);
  });
  it('zero pivot: plain stops at column 2; pivoting solves (−10, 4, 11) with one swap', () => {
    expect(run('gauss-naive', 'zero-pivot').error).toMatch(/column 2/);
    const r = run('gauss-partial-pivoting', 'zero-pivot');
    close(r.x, [-10, 4, 11]);
    expect(r.summary['Row swaps']).toBe(1);
  });
  it('tiny pivot: plain gives x1 = 0 and misses b by 1; pivoting gives (1, 1) with 6 operations and one swap', () => {
    const naive = run('gauss-naive', 'tiny-pivot');
    expect(naive.x).toEqual([0, 1]);
    expect(naive.summary['Largest residual |Ax − b|']).toBe(1);
    const piv = run('gauss-partial-pivoting', 'tiny-pivot');
    close(piv.x, [1, 1]);
    expect(piv.summary).toMatchObject({ 'Multiplications and divisions': 6, 'Row swaps': 1 });
    expect(ops('gauss-naive', 'tiny-pivot')).toBe(6);
  });
  it('singular: plain hits a zero pivot, pivoting reports singular', () => {
    expect(run('gauss-naive', 'singular').error).toBeTruthy();
    expect(run('gauss-partial-pivoting', 'singular').singular).toBe(true);
  });
  it('Gauss–Seidel 11 sweeps vs Jacobi 28 on the 4 × 4; 14 vs 24 on the 8 × 8; both reach (1, 2, −1, 1)', () => {
    expect(sweeps('gauss-seidel', 'diagonally-dominant')).toBe(11);
    expect(sweeps('jacobi', 'diagonally-dominant')).toBe(28);
    expect(sweeps('gauss-seidel', 'dominant-8')).toBe(14);
    expect(sweeps('jacobi', 'dominant-8')).toBe(24);
    close(run('gauss-seidel', 'diagonally-dominant').x, [1, 2, -1, 1]);
    close(run('jacobi', 'diagonally-dominant').x, [1, 2, -1, 1]);
  });
  it('Gauss–Seidel: 896 operations on the 8 × 8 against 232 for elimination; 64 per sweep', () => {
    expect(ops('gauss-seidel', 'dominant-8')).toBe(896);
    expect(896 / 14).toBe(64);
  });
  it('not dominant: Gauss–Seidel diverges; elimination needs 6 operations', () => {
    expect(run('gauss-seidel', 'not-dominant').converged).toBe(false);
    expect(run('gauss-seidel', 'not-dominant').summary.Status).toBe('diverged');
    expect(ops('gauss-partial-pivoting', 'not-dominant')).toBe(6);
  });
  it('zero on the diagonal stops the iterative methods', () => {
    expect(run('gauss-seidel', 'zero-pivot').error).toBeTruthy();
  });
  it('Jacobi blows up on the textbook example', () => {
    expect(run('jacobi', 'textbook-3x3').summary.Status).toBe('diverged');
  });
});
