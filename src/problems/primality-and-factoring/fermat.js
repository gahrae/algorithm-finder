// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { parseN, makeCounter, powmod, randomBases } from './arith.js';

export const meta = { id: 'fermat', name: 'Fermat test', exact: false };

export const ROUNDS = 5;

export const pseudocode = [
  'if n < 4: answer directly (2 and 3 are prime)',
  `repeat ${ROUNDS} times:`,
  '    pick a random base a with 2 ≤ a ≤ n − 2',
  '    if a^(n−1) mod n ≠ 1: return "composite"   (a is a Fermat witness)',
  'return "probably prime"',
];

/** Fermat's little theorem as a test: a^(n−1) ≡ 1 (mod n) for prime n. */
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
  if (n < 4n) return done(n < 2n ? 'neither' : 'prime', 1, `${n} is small enough to answer directly.`);
  const rows = [];
  const table = () => ({ title: 'Rounds', cols: ['base a', 'a^(n−1) mod n'], cells: rows.map((r) => [r.a, r.x]), marks: Object.fromEntries(rows.map((r, i) => [`${i},1`, r.x === '1' ? 'good' : 'bad'])) });
  for (const a of randomBases(n, ROUNDS)) {
    const x = powmod(a, n - 1n, n, c);
    rows.push({ a: String(a), x: String(x) });
    if (x !== 1n) {
      trace.push({ line: 4, value: `${a}^(n−1) mod n = ${x}`, table: table(), vars: { a: String(a), 'mod mults': c.mulmods }, note: `${x} ≠ 1, so n cannot be prime: ${a} is a Fermat witness.` });
      return done('composite', 4, `Base ${a} proves ${n} composite.`, { table: table() });
    }
    trace.push({ line: 4, value: `${a}^(n−1) mod n = 1`, table: table(), vars: { a: String(a), 'mod mults': c.mulmods }, note: `Base ${a} agrees with "prime" (or is a Fermat liar).` });
  }
  return done('probably prime', 5, `No witness in ${ROUNDS} random bases.`, { table: table() });
}
