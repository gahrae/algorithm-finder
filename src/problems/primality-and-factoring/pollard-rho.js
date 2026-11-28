// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { parseN, gcd, isPrime, factorText } from './arith.js';

export const meta = { id: 'pollard-rho', name: "Pollard's rho", exact: false };

export const MAX_STEPS = 200000;

export const pseudocode = [
  'factor(n): if n is prime (Miller–Rabin): output n; stop.  If n is even: output 2; factor(n / 2)',
  'c ← 1;  x ← 2;  y ← 2',
  'repeat:  x ← f(x);  y ← f(f(y))   where f(v) = v² + c mod n',
  '    g ← gcd(|x − y|, n)',
  '    until g ≠ 1',
  'if g = n: try again with c ← c + 1',
  'otherwise: factor(g); factor(n / g)',
];

/** Floyd's tortoise and hare on x ↦ x² + c mod n; a repeat modulo a hidden prime p shows up as a gcd. */
export function solve(input) {
  const N = parseN(input);
  const trace = createTrace(1500);
  if (N === null) return { error: 'Enter a whole number.' };
  if (N < 2n) return { verdict: 'neither', factors: [], summary: { Verdict: 'neither prime nor composite', Factors: '–', 'Rho steps': 0 }, trace: trace.finish({ line: 1, value: String(N), note: `${N} is neither prime nor composite.` }) };
  const factors = [];
  let steps = 0;
  const show = () => [...factors].sort((a, b) => (a < b ? -1 : 1)).map((f) => ({ text: String(f), cls: 'good' }));
  let failed = false;

  function rho(n) {
    for (let c = 1n; c < 20n; c++) {
      let x = 2n;
      let y = 2n;
      let g = 1n;
      const f = (v) => (v * v + c) % n;
      let local = 0;
      while (g === 1n) {
        if (steps >= MAX_STEPS) return null;
        x = f(x);
        y = f(f(y));
        g = gcd(x - y, n);
        steps++;
        local++;
        if (local <= 12 || g !== 1n) trace.push({ line: g === 1n ? 4 : 5, value: `gcd(|${x} − ${y}|, ${n}) = ${g}`, caption: `c = ${c}, step ${local}: x = x${local}, y = x${2 * local}.`, items: show(), vars: { steps, c: String(c) }, note: g === 1n ? 'No common factor yet; move the tortoise one step and the hare two.' : g === n ? 'The gcd is n itself: the sequences met modulo every factor at once.' : `Found a factor: ${g}.` });
      }
      if (g !== n) return g;
      trace.push({ line: 6, value: String(n), caption: `Retry with c = ${c + 1n}.`, items: show(), vars: { steps }, note: 'This choice of c failed; change the polynomial and try again.' });
    }
    return null;
  }

  function factor(n) {
    if (failed || n === 1n) return;
    if (isPrime(n)) {
      factors.push(n);
      trace.push({ line: 1, value: String(n), caption: `${n} is prime.`, items: show(), vars: { steps }, note: `Miller–Rabin says ${n} is prime: record it.` });
      return;
    }
    if (n % 2n === 0n) {
      factors.push(2n);
      return factor(n / 2n);
    }
    const g = rho(n);
    if (g === null) {
      failed = true;
      return;
    }
    factor(g);
    factor(n / g);
  }

  trace.push({ line: 2, value: String(N), caption: 'Start the sequence at x = y = 2 with f(v) = v² + 1 mod n.', note: 'Look for a repeat modulo an unknown prime factor.' });
  factor(N);
  if (failed) return { error: `No factor found within ${MAX_STEPS.toLocaleString()} steps; the factors are probably too large for this demo.` };
  factors.sort((a, b) => (a < b ? -1 : 1));
  const verdict = factors.length === 1 ? 'prime' : 'composite';
  return {
    verdict,
    factors: factors.map(String),
    summary: { Verdict: verdict, Factors: factorText(factors), 'Rho steps': steps },
    trace: trace.finish({ line: 7, value: factorText(factors), caption: `${N} is ${verdict}.`, items: show(), vars: { steps }, note: `${steps.toLocaleString()} rho steps in all.` }),
  };
}
