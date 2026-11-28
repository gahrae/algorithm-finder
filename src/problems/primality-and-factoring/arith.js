// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// BigInt helpers shared by the primality and factoring algorithms. Modular
// multiplications are counted so the algorithms can be compared.
import { mulberry32 } from '../../lib/rng.js';

/** Inputs stay below 2^64, where Miller–Rabin with the first 12 prime bases is exact. */
export const LIMIT = 2n ** 64n;
export const MAX_DIGITS = 20;

/** Parse the input's n (a string of digits) into a BigInt, or null. */
export function parseN(input) {
  const s = String(input?.n ?? '').trim();
  return /^[0-9]+$/.test(s) ? BigInt(s) : null;
}

export function makeCounter() {
  return { mulmods: 0 };
}

/** a·b mod n, counted. */
export function mulmod(a, b, n, c) {
  c.mulmods++;
  return (a * b) % n;
}

/** a^e mod n by repeated squaring, counting every multiplication. */
export function powmod(a, e, n, c) {
  let result = 1n % n;
  let base = a % n;
  while (e > 0n) {
    if (e & 1n) result = mulmod(result, base, n, c);
    e >>= 1n;
    if (e > 0n) base = mulmod(base, base, n, c);
  }
  return result;
}

export function gcd(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
}

/** Largest r with r² ≤ n. */
export function isqrt(n) {
  if (n < 2n) return n;
  let x = BigInt(Math.floor(Math.sqrt(Number(n))));
  while (x * x > n) x--;
  while ((x + 1n) * (x + 1n) <= n) x++;
  return x;
}

/** A repeatable stream of random bases in [2, n − 2], seeded from n. */
export function randomBases(n, count) {
  const r = mulberry32(Number(n % 4294967291n) + 17);
  const span = n - 3n;
  const out = [];
  for (let i = 0; i < count; i++) {
    const hi = BigInt(Math.floor(r() * 2 ** 32));
    const lo = BigInt(Math.floor(r() * 2 ** 32));
    out.push(2n + ((hi << 32n) | lo) % span);
  }
  return out;
}

export const FIRST_PRIMES = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n];

/** One Miller–Rabin round: true if base a proves n composite (n odd, n − 1 = 2^s·d). */
export function witness(a, n, d, s, c) {
  let x = powmod(a, d, n, c);
  const seq = [x];
  if (x === 1n || x === n - 1n) return { composite: false, seq };
  for (let r = 1; r < s; r++) {
    x = mulmod(x, x, n, c);
    seq.push(x);
    if (x === n - 1n) return { composite: false, seq };
  }
  return { composite: true, seq };
}

/** Reference primality check (Miller–Rabin with the first 12 primes; exact below 2^64). Not counted. */
export function isPrime(n) {
  if (n < 2n) return false;
  for (const p of FIRST_PRIMES) {
    if (n === p) return true;
    if (n % p === 0n) return false;
  }
  let d = n - 1n;
  let s = 0;
  while ((d & 1n) === 0n) {
    d >>= 1n;
    s++;
  }
  const c = makeCounter();
  return !FIRST_PRIMES.some((a) => witness(a, n, d, s, c).composite);
}

/** Verdict and factors in the shape every algorithm returns. */
export function factorText(factors) {
  return factors.length ? factors.map(String).join(' × ') : '–';
}
