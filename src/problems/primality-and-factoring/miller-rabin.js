// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { parseN, makeCounter, witness, FIRST_PRIMES } from './arith.js';

export const meta = { id: 'miller-rabin', name: 'Miller–Rabin test', exact: true };

export const LIMIT_64 = 2n ** 64n;

export const pseudocode = [
  'if n < 2 or n is even or n is one of the bases: answer directly',
  'write n − 1 = 2^s · d with d odd',
  'for each base a in 2, 3, 5, …, 37 (the first 12 primes):',
  '    x ← a^d mod n;  if x = 1 or x = n − 1: a says "maybe prime"; next base',
  '    square x up to s − 1 times; if it reaches n − 1: a says "maybe prime"; next base',
  '    otherwise return "composite"   (a is a strong witness)',
  'return "prime" (certain for n < 2^64, probable above)',
];

/** Strong probable-prime test with the first 12 prime bases: exact below 2^64. */
export function solve(input) {
  const n = parseN(input);
  const trace = createTrace(1500);
  if (n === null) return { error: 'Enter a whole number.' };
  const c = makeCounter();
  const done = (verdict, line, note, extra = {}) => ({
    verdict,
    summary: { Verdict: verdict, 'Modular multiplications': c.mulmods },
    trace: trace.finish({ line, value: verdict, caption: note, vars: { 'mod mults': c.mulmods }, ...extra, note }),
  });
  if (n < 2n) return done('neither', 1, `${n} is neither prime nor composite.`);
  if (FIRST_PRIMES.includes(n)) return done('prime', 1, `${n} is one of the small primes.`);
  if (n % 2n === 0n) return done('composite', 1, `${n} is even.`);
  let d = n - 1n;
  let s = 0;
  while ((d & 1n) === 0n) {
    d >>= 1n;
    s++;
  }
  trace.push({ line: 2, value: `n − 1 = 2^${s} · ${d}`, caption: `Each base checks a^${d}, then squares it up to ${s - 1} time${s === 2 ? '' : 's'}.`, note: 'Factor out the powers of 2 from n − 1.' });
  const rows = [];
  const cols = ['base', ...Array.from({ length: Math.min(s, 12) }, (_, r) => (r === 0 ? 'a^d' : `a^(2^${r}·d)`))];
  const table = () => ({ title: `Values mod n (n − 1 = ${n - 1n} shows as −1)`, cols, cells: rows.map((r) => r.cells), marks: Object.assign({}, ...rows.map((r) => r.marks)) });
  for (const a of FIRST_PRIMES) {
    const w = witness(a, n, d, s, c);
    const i = rows.length;
    const cells = [String(a), ...w.seq.slice(0, 12).map((x) => (x === n - 1n ? '−1' : String(x)))];
    const marks = {};
    const last = Math.min(w.seq.length, 12);
    marks[`${i},${last}`] = w.composite ? 'bad' : 'good';
    rows.push({ cells, marks });
    if (w.composite) {
      trace.push({ line: 6, value: `base ${a}: witness`, table: table(), vars: { a: String(a), 'mod mults': c.mulmods }, note: `The sequence never reaches −1 (and did not start at 1), so ${n} is composite.` });
      return done('composite', 6, `Base ${a} proves ${n} composite.`, { table: table() });
    }
    trace.push({ line: w.seq.length === 1 ? 4 : 5, value: `base ${a}: maybe prime`, table: table(), vars: { a: String(a), 'mod mults': c.mulmods }, note: w.seq.length === 1 ? `a^d is ${w.seq[0] === 1n ? '1' : '−1'}: consistent with a prime.` : 'Squaring reached −1: consistent with a prime.' });
  }
  const verdict = n < LIMIT_64 ? 'prime' : 'probably prime';
  return done(verdict, 7, n < LIMIT_64 ? 'All 12 bases agree; below 2^64 that is a proof.' : 'All 12 bases agree; above 2^64 this is very likely but not proved.', { table: table() });
}
