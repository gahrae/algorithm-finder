// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Digit arrays for the big-number algorithms. A number is an array of
// base-10 digits, least significant first, with no leading zeros
// (zero is the empty array). Every digit operation is counted.

export const fromString = (s) => {
  const t = String(s ?? '').replace(/^0+/, '');
  return [...t].reverse().map(Number);
};

export const toString = (d) => (d.length ? [...d].reverse().join('') : '0');

export const trim = (d) => {
  let n = d.length;
  while (n > 0 && d[n - 1] === 0) n--;
  return d.length === n ? d : d.slice(0, n);
};

export function makeCounter() {
  return { mults: 0, adds: 0 };
}

/** a + b, one counted addition per digit position. */
export function add(a, b, c) {
  const out = [];
  let carry = 0;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const s = (a[i] ?? 0) + (b[i] ?? 0) + carry;
    c.adds++;
    out.push(s % 10);
    carry = s >= 10 ? 1 : 0;
  }
  if (carry) out.push(carry);
  return out;
}

/** a − b for a ≥ b, one counted subtraction per digit position. */
export function sub(a, b, c) {
  const out = [];
  let borrow = 0;
  for (let i = 0; i < a.length; i++) {
    let s = a[i] - (b[i] ?? 0) - borrow;
    c.adds++;
    borrow = s < 0 ? 1 : 0;
    if (s < 0) s += 10;
    out.push(s);
  }
  return trim(out);
}

/** d · 10^k */
export const shift = (d, k) => (d.length ? [...new Array(k).fill(0), ...d] : []);

/** Checks the input: two strings of decimal digits. */
export function checkInput({ a, b }, max) {
  for (const [name, s] of [['First number', a], ['Second number', b]]) {
    if (typeof s !== 'string' || !/^[0-9]*$/.test(s)) return `${name}: digits 0 to 9 only.`;
    if (s.length > max) return `${name}: at most ${max} digits.`;
  }
  return null;
}

/** Compare digit arrays: −1, 0 or 1. */
export function cmp(a, b) {
  if (a.length !== b.length) return a.length < b.length ? -1 : 1;
  for (let i = a.length - 1; i >= 0; i--) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
  return 0;
}
