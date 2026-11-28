// Every number quoted in the Discrete Fourier Transform page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/fourier-transform/index.js';
import { abs } from '../../src/problems/fourier-transform/common.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const mults = (algo, preset) => run(algo, preset).summary['Complex multiplications'];
const top = (X, count) => X.map((z, k) => [abs(z), k]).sort((a, b) => b[0] - a[0]).slice(0, count).map(([, k]) => k).sort((a, b) => a - b);

describe('discrete Fourier transform claims', () => {
  it('direct DFT: n² multiplications (64, 169, 256, 4,096, 16,384, 144)', () => {
    expect(mults('naive-dft', 'impulse-8')).toBe(64);
    expect(mults('naive-dft', 'prime-13')).toBe(169);
    expect(mults('naive-dft', 'tone-16')).toBe(256);
    expect(mults('naive-dft', 'square-64')).toBe(4096);
    expect(mults('naive-dft', 'noisy-128')).toBe(16384);
    expect(mults('naive-dft', 'twelve')).toBe(144);
  });
  it('radix-2 FFT: (n/2) log2 n (12, 32, 192, 448); over 36 times fewer at 128', () => {
    expect(mults('fft-radix2', 'impulse-8')).toBe(12);
    expect(mults('fft-radix2', 'tone-16')).toBe(32);
    expect(mults('fft-radix2', 'square-64')).toBe(192);
    expect(mults('fft-radix2', 'noisy-128')).toBe(448);
    expect(16384 / 448).toBeGreaterThan(36);
  });
  it('radix-2 refuses 12 and 13 samples', () => {
    expect(run('fft-radix2', 'twelve').error).toBeTruthy();
    expect(run('fft-radix2', 'prime-13').error).toBeTruthy();
  });
  it('mixed radix: 36 on 12, 156 on 13, 448 on 128', () => {
    expect(mults('fft-mixed-radix', 'twelve')).toBe(36);
    expect(mults('fft-mixed-radix', 'prime-13')).toBe(156);
    expect(mults('fft-mixed-radix', 'noisy-128')).toBe(448);
  });
  it('tone of 16: only k = 2 and its mirror k = 14 are present', () => {
    const X = run('fft-radix2', 'tone-16').X;
    expect(top(X, 2)).toEqual([2, 14]);
    X.forEach((z, k) => k !== 2 && k !== 14 && expect(abs(z)).toBeLessThan(0.1));
  });
  it('noisy tone of 128: the two tallest bars are k = 10 and k = 118, mirror images', () => {
    const X = run('naive-dft', 'noisy-128').X;
    expect(top(X, 2)).toEqual([10, 118]);
    expect(X[118].re).toBeCloseTo(X[10].re, 6);
    expect(X[118].im).toBeCloseTo(-X[10].im, 6);
  });
});
