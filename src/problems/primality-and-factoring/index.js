// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The primality and factoring problem's code: algorithms (display order),
// input kind, example inputs and checks. Numbers are BigInts throughout.
import * as trialDivision from './trial-division.js';
import * as fermat from './fermat.js';
import * as millerRabin from './miller-rabin.js';
import * as pollardRho from './pollard-rho.js';
import { parseN, isPrime, MAX_DIGITS, LIMIT } from './arith.js';

export const algorithms = [trialDivision, fermat, millerRabin, pollardRho];

export { presets } from './presets.js';

export const kind = 'number';
export const defaults = ['trial-division', 'miller-rabin'];

export const options = {
  params: [{ key: 'n', label: 'Number n', type: 'text', help: 'A whole number below 2^64 (18446744073709551616).' }],
  validate: (input) => {
    const s = String(input.n ?? '').trim();
    if (!/^[0-9]+$/.test(s)) return 'Digits 0 to 9 only.';
    if (s.length > MAX_DIGITS || BigInt(s) >= LIMIT) return 'Keep n below 2^64 = 18446744073709551616.';
    return null;
  },
  hint: 'Type a whole number. The tests answer prime or composite; trial division and Pollard\'s rho also list the prime factors.',
};

export const edgeCases = () => [
  { name: 'zero', input: { n: '0' } },
  { name: 'one', input: { n: '1' } },
  { name: 'two', input: { n: '2' } },
  { name: 'three', input: { n: '3' } },
  { name: 'four', input: { n: '4' } },
  { name: 'a square of a prime', input: { n: '49' } },
  { name: 'a power of two', input: { n: '1024' } },
  { name: 'leading zeros', input: { n: '0013' } },
];

const truth = (n) => (n < 2n ? 'neither' : isPrime(n) ? 'prime' : 'composite');

/**
 * Valid answer: factors (if given) are primes that multiply to n, and a
 * "prime" or "composite" verdict is true. "probably prime" is allowed for
 * the probabilistic tests (it can be wrong; check() reports that).
 */
export function validate(input, res) {
  const n = parseN(input);
  const t = truth(n);
  if (!['prime', 'composite', 'probably prime', 'neither'].includes(res.verdict)) return `unknown verdict ${res.verdict}`;
  if (res.verdict === 'neither' && t !== 'neither') return `${n} is ${t}, not "neither"`;
  if ((res.verdict === 'prime' || res.verdict === 'composite') && res.verdict !== t) return `said ${res.verdict}, but ${n} is ${t}`;
  if (res.factors) {
    const fs = res.factors.map(BigInt);
    if (n >= 2n && fs.reduce((a, b) => a * b, 1n) !== n) return `factors ${res.factors.join(' × ')} do not multiply to ${n}`;
    const bad = fs.find((f) => !isPrime(f));
    if (bad !== undefined) return `factor ${bad} is not prime`;
  }
  return null;
}

export function check(input, res) {
  const bad = validate(input, res);
  if (bad) return { ok: false, text: 'Wrong' };
  const t = truth(parseN(input));
  if (res.verdict === 'probably prime' && t !== 'prime') return { ok: false, text: `Fooled: ${input.n} is composite` };
  return { ok: true, text: res.verdict === 'probably prime' ? 'Correct (n is prime)' : 'Correct' };
}

export function resultsNote(input) {
  const n = parseN(input);
  if (n === null || n < 4n) return null;
  return `n has ${String(n).length} digits; √n ≈ ${Math.round(Math.sqrt(Number(n))).toLocaleString()}, the most divisors trial division might try.`;
}
