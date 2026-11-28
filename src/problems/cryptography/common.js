// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for the cryptography page: shifting letters, English letter
// frequencies, scoring a guess, and small-number RSA arithmetic with BigInt.
// These are teaching tools only. Real systems must use a vetted library.

/** Relative frequency (%) of A to Z in English text (Wikipedia, "Letter frequency", after Lewand). */
export const ENGLISH = [8.2, 1.5, 2.8, 4.3, 12.7, 2.2, 2.0, 6.1, 7.0, 0.16, 0.77, 4.0, 2.4, 6.7, 7.5, 1.9, 0.12, 6.0, 6.3, 9.1, 2.8, 0.98, 2.4, 0.15, 2.0, 0.074];
const TOTAL = ENGLISH.reduce((a, b) => a + b, 0);

export const isLetter = (ch) => /^[A-Za-z]$/.test(ch);
export const letterIndex = (ch) => ch.toUpperCase().charCodeAt(0) - 65;
export const mod = (a, m) => ((a % m) + m) % m;

/** Shift one letter by k places, keeping its case; other characters pass through. */
export function shiftChar(ch, k) {
  if (!isLetter(ch)) return ch;
  const base = ch === ch.toUpperCase() ? 65 : 97;
  return String.fromCharCode(base + mod(ch.charCodeAt(0) - base + k, 26));
}

export const caesar = (text, k) => [...text].map((ch) => shiftChar(ch, k)).join('');

/** Key letters as shifts: A = 0, B = 1, ... Non-letters in the key are ignored. */
export const keyShifts = (key) => [...String(key ?? '')].filter(isLetter).map(letterIndex);

/** Vigenère with shifts ks; sign −1 decrypts. The key only advances on letters. */
export function vigenere(text, ks, sign = 1) {
  let j = 0;
  return [...text].map((ch) => (isLetter(ch) ? shiftChar(ch, sign * ks[j++ % ks.length]) : ch)).join('');
}

/** The key letter used at each position of the text (blank for non-letters), for drawing. */
export function keyStream(text, ks) {
  let j = 0;
  return [...text].map((ch) => (isLetter(ch) ? String.fromCharCode(65 + ks[j++ % ks.length]) : ' ')).join('');
}

/** Chi-squared distance between letter counts and English: lower is more English-like. */
export function chiSquared(counts) {
  const n = counts.reduce((a, b) => a + b, 0);
  if (!n) return 0;
  let x = 0;
  for (let i = 0; i < 26; i++) {
    const expected = (n * ENGLISH[i]) / TOTAL;
    x += (counts[i] - expected) ** 2 / expected;
  }
  return x;
}

export function letterCounts(letters) {
  const c = new Array(26).fill(0);
  for (const ch of letters) c[letterIndex(ch)]++;
  return c;
}

/** Best Caesar shift for a run of letters: try all 26, keep the most English-looking. */
export function bestShift(letters) {
  const counts = letterCounts(letters);
  const scores = [];
  for (let s = 0; s < 26; s++) {
    // Undoing shift s moves count of cipher letter (i + s) to plain letter i.
    scores.push(chiSquared(counts.map((_, i) => counts[mod(i + s, 26)])));
  }
  let best = 0;
  for (let s = 1; s < 26; s++) if (scores[s] < scores[best]) best = s;
  return { best, scores };
}

/** Probability that two letters picked from the same column are equal. */
export function indexOfCoincidence(letters) {
  const n = letters.length;
  if (n < 2) return 0;
  const c = letterCounts(letters);
  return c.reduce((a, k) => a + k * (k - 1), 0) / (n * (n - 1));
}

export const round = (x, d = 3) => Math.round(x * 10 ** d) / 10 ** d;

/** Character rows: plaintext, key letters and ciphertext, with marks on position i. */
export function cipherRows(plain, keys, cipher, i = -1, doneTo = i) {
  const marks = (cls) => {
    const m = {};
    for (let k = 0; k < doneTo && k < plain.length; k++) m[k] = 'done';
    if (i >= 0) m[i] = cls;
    return m;
  };
  const rows = [{ label: 'Plaintext', text: plain, marks: marks('hot') }];
  if (keys !== null) rows.push({ label: 'Key', text: keys, marks: marks('accent') });
  rows.push({ label: 'Ciphertext', text: cipher, marks: marks('good') });
  return rows;
}

// ---- RSA with small numbers (BigInt) ----

export function isPrime(n) {
  if (!Number.isInteger(n) || n < 2) return false;
  for (let f = 2; f * f <= n; f++) if (n % f === 0) return false;
  return true;
}

const gcd = (a, b) => (b === 0n ? a : gcd(b, a % b));

/** Inverse of a modulo m by the extended Euclidean algorithm, or null. */
export function modInverse(a, m) {
  let [r0, r1] = [a % m, m];
  let [s0, s1] = [1n, 0n];
  while (r1 !== 0n) {
    const q = r0 / r1;
    [r0, r1] = [r1, r0 - q * r1];
    [s0, s1] = [s1, s0 - q * s1];
  }
  return r0 === 1n ? ((s0 % m) + m) % m : null;
}

/** Builds the key pair, or explains why the numbers can't be used. */
export function rsaKey(p, q, e) {
  if (!isPrime(p) || !isPrime(q)) return { error: 'p and q must both be prime.' };
  if (p === q) return { error: 'p and q must be different primes.' };
  if (p * q > 1e9) return { error: 'Keep p × q below a billion on this page; real keys use primes hundreds of digits long.' };
  const P = BigInt(p);
  const Q = BigInt(q);
  const n = P * Q;
  const lambda = ((P - 1n) * (Q - 1n)) / gcd(P - 1n, Q - 1n);
  if (!Number.isInteger(e) || e < 3 || BigInt(e) >= lambda) return { error: `e must be a whole number from 3 to ${lambda - 1n}.` };
  const E = BigInt(e);
  if (gcd(E, lambda) !== 1n) return { error: `e must share no factor with λ(n) = ${lambda}.` };
  return { n, lambda, e: E, d: modInverse(E, lambda) };
}

/** Square-and-multiply: b^x mod n, counting multiplications; steps lists each one. */
export function modPow(b, x, n, counter = { mults: 0 }, steps = null) {
  let result = 1n;
  let base = b % n;
  let exp = x;
  while (exp > 0n) {
    if (exp & 1n) {
      result = (result * base) % n;
      counter.mults++;
      steps?.push({ bit: 1, base, result });
    } else steps?.push({ bit: 0, base, result });
    exp >>= 1n;
    if (exp > 0n) {
      base = (base * base) % n;
      counter.mults++;
    }
  }
  return result;
}
