// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { C, add, mul, root, show, spectrumTable, answer } from './common.js';

export const meta = { id: 'naive-dft', name: 'Direct DFT (the definition)' };

export const pseudocode = [
  'for k ← 0 to n − 1:',
  '    X[k] ← Σ_{j=0}^{n−1} x[j] · ω^(jk), where ω = e^(−2πi/n)   (n multiplications)',
  'return X',
];

/** Evaluate the sum in the definition for every frequency: n² multiplications. */
export function solve({ values }) {
  const n = values.length;
  const trace = createTrace(1500);
  const X = new Array(n).fill(null);
  let mults = 0;
  for (let k = 0; k < n; k++) {
    let s = C(0);
    for (let j = 0; j < n; j++) {
      s = add(s, mul(C(values[j]), root((j * k) % n, n)));
      mults++;
    }
    X[k] = s;
    trace.push({ line: 2, highlight: values.map((_, j) => j), table: spectrumTable(X, { [`2,${k}`]: 'hot' }), vars: { k, 'complex multiplications': mults }, note: `X[${k}] = ${show(s)}: every sample times a power of ω, ${n} multiplications.` });
  }
  return answer(values, X, mults, trace, 3);
}
