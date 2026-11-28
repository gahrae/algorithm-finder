// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the primality and factoring page. Each claim links to
// one of these.

export const presets = [
  { id: 'rho-example', name: '8051 (= 83 × 97)', input: () => ({ n: '8051' }) },
  { id: 'carmichael-561', name: '561, the smallest Carmichael number', input: () => ({ n: '561' }) },
  { id: 'carmichael-big', name: '56052361 (Carmichael, 211 × 421 × 631)', input: () => ({ n: '56052361' }) },
  { id: 'smooth', name: '3628800 (= 10!, many small factors)', input: () => ({ n: '3628800' }) },
  { id: 'prime-1e9', name: '1000000007 (prime)', input: () => ({ n: '1000000007' }) },
  { id: 'semiprime', name: '999985999949 (two 6-digit primes)', input: () => ({ n: '999985999949' }) },
  { id: 'mersenne-61', name: '2^61 − 1 (19-digit prime)', input: () => ({ n: '2305843009213693951' }) },
];
