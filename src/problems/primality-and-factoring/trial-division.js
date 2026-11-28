// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { parseN, factorText } from './arith.js';

export const meta = { id: 'trial-division', name: 'Trial division', exact: true };

export const pseudocode = [
  'factors ← empty list;  d ← 2',
  'while d · d ≤ n:',
  '    while d divides n: add d to factors;  n ← n / d',
  '    d ← next candidate (2, then 3, 5, 7, 9, … the odd numbers)',
  'if n > 1: add n to factors   (what is left is prime)',
  'n is prime if factors has exactly one entry',
];

export const MAX_DIVISIONS = 3000000;

/** Divide by 2 and then every odd number up to √n. Exact, but O(√n) divisions. */
export function solve(input) {
  const N = parseN(input);
  const trace = createTrace(1500);
  if (N === null) return { error: 'Enter a whole number.' };
  if (N < 2n) return { verdict: 'neither', factors: [], summary: { Verdict: 'neither prime nor composite', Factors: '–', 'Trial divisions': 0 }, trace: trace.finish({ line: 6, value: String(N), note: `${N} is neither prime nor composite.` }) };
  const factors = [];
  let n = N;
  let d = 2n;
  let divisions = 0;
  const show = () => factors.map((f) => ({ text: String(f), cls: 'good' }));
  trace.push({ line: 1, value: String(N), caption: `Try divisors up to √n ≈ ${approxSqrt(N)}.`, note: 'Start with the smallest possible divisor, 2.' });
  while (d * d <= n) {
    if (divisions >= MAX_DIVISIONS) return { error: `Needs more than ${MAX_DIVISIONS.toLocaleString()} trial divisions (√n is about ${approxSqrt(n)}); this demo stops there.` };
    divisions++;
    if (n % d === 0n) {
      while (n % d === 0n) {
        factors.push(d);
        n /= d;
        divisions++;
        trace.push({ line: 3, value: String(n), caption: `${d} divides it. Left to factor: ${n}.`, items: show(), vars: { d: String(d), divisions }, note: `Found the factor ${d}.` });
      }
    } else if (divisions <= 40 || (divisions & (divisions - 1)) === 0) {
      trace.push({ line: 4, value: String(n), caption: `${d} does not divide ${n}.`, items: show(), vars: { d: String(d), divisions }, note: `Not divisible by ${d}; try the next candidate.` });
    }
    d = d === 2n ? 3n : d + 2n;
  }
  if (n > 1n) {
    factors.push(n);
    trace.push({ line: 5, value: String(n), caption: `No divisor up to √${n}, so ${n} is prime.`, items: show(), vars: { divisions }, note: 'Whatever is left has no divisor up to its square root, so it is prime.' });
  }
  const verdict = factors.length === 1 ? 'prime' : 'composite';
  return {
    verdict,
    factors: factors.map(String),
    summary: { Verdict: verdict, Factors: factorText(factors), 'Trial divisions': divisions },
    trace: trace.finish({ line: 6, value: factorText(factors), caption: `${N} is ${verdict}.`, items: show(), vars: { divisions }, note: `${divisions.toLocaleString()} trial divisions.` }),
  };
}

const approxSqrt = (n) => Math.round(Math.sqrt(Number(n))).toLocaleString();
