// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The discrete Fourier transform problem's code: algorithms (display order),
// input kind, example inputs and checks.
import * as naiveDft from './naive-dft.js';
import * as fftRadix2 from './fft-radix2.js';
import * as fftMixed from './fft-mixed-radix.js';
import { mulberry32 } from '../../lib/rng.js';
import { C, add, mul, root } from './common.js';

export const algorithms = [naiveDft, fftRadix2, fftMixed];

export { presets } from './presets.js';

export const kind = 'array';
export const defaults = ['naive-dft', 'fft-radix2'];

let seed = 5;
export const options = {
  maxLength: 128,
  generators: [
    ['Random 16', () => ({ values: randomValues(16) })],
    ['Random 64', () => ({ values: randomValues(64) })],
    ['Random 24', () => ({ values: randomValues(24) })],
  ],
  hint: 'Type real sample values. While stepping, the bars are the input; at the end they show |X[k]|, the strength of each frequency k. The table gives each X[k] as a complex number.',
};

function randomValues(n) {
  const r = mulberry32(seed++ * 13);
  return Array.from({ length: n }, () => Math.round((r() * 10 - 5) * 10) / 10);
}

export const edgeCases = () => [
  { name: 'empty', input: { values: [] } },
  { name: 'one sample', input: { values: [7] } },
  { name: 'two samples', input: { values: [1, -1] } },
  { name: 'all zeros', input: { values: [0, 0, 0, 0] } },
  { name: 'three samples', input: { values: [1, 2, 3] } },
];

/** Reference transform, straight from the definition. */
export function reference(values) {
  const n = values.length;
  return Array.from({ length: n }, (_, k) => values.reduce((s, v, j) => add(s, mul(C(v), root((j * k) % n, n))), C(0)));
}

export function validate({ values }, res) {
  const want = reference(values);
  const X = res.X;
  if (!Array.isArray(X) || X.length !== want.length) return `X must have ${want.length} entries`;
  const tol = 1e-9 * Math.max(1, values.reduce((s, v) => s + Math.abs(v), 0));
  for (let k = 0; k < want.length; k++) {
    if (!X[k] || Math.abs(X[k].re - want[k].re) > tol || Math.abs(X[k].im - want[k].im) > tol) return `X[${k}] is wrong`;
  }
  return null;
}

export function check(input, res) {
  return validate(input, res) ? { ok: false, text: 'Wrong' } : { ok: true, text: 'Matches the definition' };
}

export function resultsNote({ values }) {
  const n = values.length;
  if (n < 2) return null;
  const pow2 = !(n & (n - 1));
  return `n = ${n}. The definition needs n² = ${n * n} multiplications${pow2 ? `; the radix-2 FFT needs (n/2)·log₂ n = ${(n / 2) * Math.log2(n)}` : '; n is not a power of two, so the radix-2 FFT does not apply'}.`;
}
