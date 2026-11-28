// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Textbook RSA with tiny primes, to show the arithmetic. Not secure: no
// padding, tiny keys, one character at a time. Use the Web Crypto API instead.
import { createTrace } from '../../lib/trace.js';
import { rsaKey, modPow } from './common.js';

export const meta = { id: 'rsa', name: 'RSA with small numbers (square-and-multiply)' };

export const pseudocode = [
  'n ← p × q;  λ ← lcm(p − 1, q − 1);  d ← the inverse of e modulo λ',
  'for each character: m ← its character code (must be below n)',
  '    c ← m^e mod n, by square-and-multiply:',
  '        go through the bits of e; square the base each time, multiply it in when the bit is 1',
  '    check: c^d mod n gives m back',
  'return the numbers c',
];

const show = (ch) => (ch === ' ' ? '·' : ch);

/** Public key (n, e), private key d; each character code is raised to the power e mod n. */
export function solve({ text, p, q, e }) {
  const trace = createTrace(1500);
  const key = rsaKey(Number(p), Number(q), Number(e));
  if (key.error) return { error: key.error };
  const { n, lambda, d } = key;
  const chars = [...text];
  const big = chars.find((ch) => BigInt(ch.codePointAt(0)) >= n);
  if (big !== undefined) return { error: `n = ${n} is too small for the character "${big}" (code ${big.codePointAt(0)}); pick larger primes.` };
  trace.push({ line: 1, rows: [{ label: 'Plaintext', text }], vars: { n: String(n), 'λ(n)': String(lambda), e: String(key.e), d: String(d) }, note: `Public key (n = ${n}, e = ${key.e}); private key d = ${d}. Anyone who factors n can work out d.` });
  const counter = { mults: 0 };
  const ms = [];
  const cs = [];
  const backs = [];
  const table = () => ({ title: 'Each character as a number', rows: ['char', 'm', 'c = mᵉ mod n'], cols: ms.map((_, i) => i + 1), cells: [chars.slice(0, ms.length).map(show), ms.map(String), cs.map(String)] });
  for (let i = 0; i < chars.length; i++) {
    const m = BigInt(chars[i].codePointAt(0));
    const steps = i === 0 ? [] : null;
    const before = counter.mults;
    const c = modPow(m, key.e, n, counter, steps);
    const encMults = counter.mults - before;
    ms.push(m);
    cs.push(c);
    if (steps) {
      steps.forEach((s, k) => trace.push({ line: 4, rows: [{ label: 'Plaintext', text, marks: { 0: 'hot' } }], table: { title: `Square-and-multiply for ${m}^${key.e} mod ${n}, reading the bits of e from the right`, rows: ['bit', 'base', 'result'], cols: steps.map((_, j) => j + 1), cells: [steps.map((x) => x.bit), steps.map((x) => String(x.base)), steps.map((x) => String(x.result))], marks: { [`2,${k}`]: 'hot' } }, vars: { bit: s.bit } }));
    }
    trace.push({ line: 3, rows: [{ label: 'Plaintext', text, marks: { [i]: 'hot' } }], table: table(), vars: { m: String(m), c: String(c), 'multiplications': encMults }, note: `${m}^${key.e} mod ${n} = ${c}, using ${encMults} multiplications instead of ${key.e - 1n}.` });
    const back = modPow(c, d, n, counter);
    backs.push(back);
    trace.push({ line: 5, rows: [{ label: 'Plaintext', text, marks: { [i]: 'good' } }], table: table(), vars: { c: String(c), [`c^d mod n`]: String(back) } });
  }
  const decrypted = backs.map((b) => String.fromCodePoint(Number(b))).join('');
  const cipherText = cs.join(' ');
  return {
    method: 'rsa',
    ciphertext: cipherText,
    decrypted,
    summary: { Ciphertext: cs.length > 6 ? cs.slice(0, 6).join(' ') + ' …' : cipherText, 'Decrypts back': decrypted === text, 'Multiplications': counter.mults, d: Number(d) },
    trace: trace.finish({ line: 6, rows: [{ label: 'Plaintext', text }, { label: 'Decrypted', text: decrypted }], table: ms.length ? table() : undefined, vars: { n: String(n), e: String(key.e), d: String(d), multiplications: counter.mults }, note: `${counter.mults} modular multiplications to encrypt and decrypt ${chars.length} characters.` }),
  };
}
