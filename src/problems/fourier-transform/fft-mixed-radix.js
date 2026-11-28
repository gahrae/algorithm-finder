// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { C, add, mul, root, spectrumTable, answer } from './common.js';

export const meta = { id: 'fft-mixed-radix', name: 'Mixed-radix FFT (any n)' };

export const pseudocode = [
  'fft(x): if n = 1, return x',
  '    p ← the smallest prime factor of n; q ← n / p',
  '    Y_s ← fft(x[s], x[s + p], x[s + 2p], …) for s = 0 … p − 1   (p transforms of size q)',
  '    for b ← 0 to q − 1: t_s ← ω_n^(sb) · Y_s[b] for s ≥ 1',
  '        X[b + aq] ← Σ_s ω_p^(sa) · t_s for a = 0 … p − 1   (a direct DFT of size p)',
  '    return X',
];

const smallestFactor = (n) => {
  for (let p = 2; p * p <= n; p++) if (n % p === 0) return p;
  return n;
};

/**
 * Cooley–Tukey for any composite n = p·q. Multiplications by 1 and −1 are
 * not counted, so for p = 2 it does exactly what the radix-2 version does.
 * When n is prime, p = n and this is the direct DFT.
 */
export function solve({ values }) {
  const n = values.length;
  const trace = createTrace(1500);
  let mults = 0;
  function fft(xs, idx) {
    const m = xs.length;
    if (m === 1) return [xs[0]];
    const p = smallestFactor(m);
    const q = m / p;
    const Y = Array.from({ length: p }, (_, s) => fft(xs.filter((_, i) => i % p === s), idx.filter((_, i) => i % p === s)));
    const X = new Array(m);
    for (let b = 0; b < q; b++) {
      const t = Y.map((ys, s) => {
        if (s === 0) return ys[b];
        mults++;
        return mul(root(s * b, m), ys[b]);
      });
      for (let a = 0; a < p; a++) {
        let sum = t[0];
        for (let s = 1; s < p; s++) {
          const e = (s * a) % p;
          if (e === 0) sum = add(sum, t[s]);
          else if (2 * e === p) sum = add(sum, C(-t[s].re, -t[s].im));
          else {
            sum = add(sum, mul(root(e, p), t[s]));
            mults++;
          }
        }
        X[b + a * q] = sum;
      }
    }
    trace.push({ line: 5, highlight: idx, muted: values.map((_, i) => i).filter((i) => !idx.includes(i)), table: spectrumTable(X, {}, `Transform of ${m} samples (split ${p} ways)`), vars: { size: m, p, 'complex multiplications': mults }, note: q === 1 ? `${m} is prime: a direct DFT of size ${m}.` : `Combine ${p} transforms of size ${q} into one of size ${m}.` });
    return X;
  }
  const X = n ? fft(values.map((v) => C(v)), values.map((_, i) => i)) : [];
  return answer(values, X, mults, trace, 6);
}
