// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { C, add, sub, mul, root, spectrumTable, answer } from './common.js';

export const meta = { id: 'fft-radix2', name: 'Radix-2 FFT (Cooley–Tukey)' };

export const pseudocode = [
  'fft(x): if n = 1, return x',
  '    E ← fft(even-indexed samples); O ← fft(odd-indexed samples)',
  '    for k ← 0 to n/2 − 1:',
  '        t ← ω^k · O[k], where ω = e^(−2πi/n)   (one multiplication)',
  '        X[k] ← E[k] + t; X[k + n/2] ← E[k] − t',
  '    return X',
];

/** Split into even and odd samples, transform each half, combine with n/2 multiplications. */
export function solve({ values }) {
  const n = values.length;
  const trace = createTrace(1500);
  if (n & (n - 1)) return { error: `The radix-2 FFT needs n to be a power of two; n = ${n}. Pad with zeros (which changes the transform) or use the mixed-radix version.` };
  let mults = 0;
  // idx: which original samples this call transforms (a stride pattern).
  function fft(xs, idx) {
    const m = xs.length;
    if (m === 1) return [xs[0]];
    const E = fft(xs.filter((_, i) => i % 2 === 0), idx.filter((_, i) => i % 2 === 0));
    const O = fft(xs.filter((_, i) => i % 2 === 1), idx.filter((_, i) => i % 2 === 1));
    const X = new Array(m);
    for (let k = 0; k < m / 2; k++) {
      const t = mul(root(k, m), O[k]);
      mults++;
      X[k] = add(E[k], t);
      X[k + m / 2] = sub(E[k], t);
    }
    trace.push({ line: 5, highlight: idx, muted: values.map((_, i) => i).filter((i) => !idx.includes(i)), table: spectrumTable(X, {}, `Transform of samples ${idx.length <= 8 ? idx.join(', ') : `${idx[0]}, ${idx[1]}, … (${m} samples)`}`), vars: { size: m, 'complex multiplications': mults }, note: `Combine two transforms of size ${m / 2} into one of size ${m}: ${m / 2} multiplications.` });
    return X;
  }
  const X = n ? fft(values.map((v) => C(v)), values.map((_, i) => i)) : [];
  return answer(values, X, mults, trace, 6);
}
