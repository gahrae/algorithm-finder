// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The cryptography problem's code: algorithms (display order), input kind,
// example inputs and checks. Classical ciphers and tiny-number RSA, for
// teaching only: real systems must use a vetted library such as Web Crypto.
import * as caesar from './caesar.js';
import * as vigenere from './vigenere.js';
import * as caesarBreak from './caesar-break.js';
import * as vigenereBreak from './vigenere-break.js';
import * as rsa from './rsa.js';
import { caesar as caesarText, vigenere as vigenereText, keyShifts, mod, rsaKey, modPow } from './common.js';

export const algorithms = [caesar, vigenere, caesarBreak, vigenereBreak, rsa];

export { presets } from './presets.js';

export const kind = 'text';
export const defaults = ['vigenere', 'vigenere-break'];
export const options = {
  fields: [
    { key: 'text', label: 'Plaintext', type: 'textarea', max: 400 },
    { key: 'shift', label: 'Caesar shift', type: 'number', min: 0, max: 25, width: '5em' },
    { key: 'key', label: 'Vigenère keyword', type: 'text', max: 40, width: '12em' },
    { key: 'p', label: 'RSA prime p', type: 'number', min: 2, max: 100000, width: '7em' },
    { key: 'q', label: 'RSA prime q', type: 'number', min: 2, max: 100000, width: '7em' },
    { key: 'e', label: 'RSA exponent e', type: 'number', min: 3, width: '7em' },
  ],
  hint: 'Type a message. The ciphers encrypt and decrypt it; the two attacks see only the ciphertext and try to recover the key from English letter frequencies. None of this is secure: use the Web Crypto API for real data.',
};

export const edgeCases = () => [
  { name: 'empty text', input: { text: '', shift: 3, key: 'KEY', p: 61, q: 53, e: 17 } },
  { name: 'one letter', input: { text: 'a', shift: 1, key: 'B', p: 61, q: 53, e: 17 } },
  { name: 'no letters', input: { text: '123 !?', shift: 5, key: 'KEY', p: 61, q: 53, e: 17 } },
  { name: 'empty keyword', input: { text: 'hello', shift: 0, key: '', p: 61, q: 53, e: 17 } },
  { name: 'p not prime', input: { text: 'hi', shift: 3, key: 'KEY', p: 60, q: 53, e: 17 } },
];

/** The ciphertext the method should have produced, worked out independently of the trace. */
function expectedCipher(input, method) {
  const k = mod(Math.trunc(Number(input.shift) || 0), 26);
  if (method === 'caesar' || method === 'caesar-break') return caesarText(input.text, k);
  if (method === 'vigenere' || method === 'vigenere-break') return vigenereText(input.text, keyShifts(input.key));
  const key = rsaKey(Number(input.p), Number(input.q), Number(input.e));
  return [...input.text].map((ch) => String(modPow(BigInt(ch.codePointAt(0)), key.e, key.n))).join(' ');
}

export function validate(input, res) {
  const want = expectedCipher(input, res.method);
  if (res.ciphertext !== want) return 'ciphertext does not match the cipher';
  if (res.method.endsWith('-break')) {
    // An attack may fail, but its answer must be the decryption under the key it reports.
    const again = res.method === 'caesar-break' ? caesarText(res.ciphertext, -res.foundKey) : vigenereText(res.ciphertext, res.foundKey, -1);
    if (again !== res.decrypted) return 'recovered text is not the decryption under the key found';
    if (res.recovered !== (res.decrypted === input.text)) return 'recovered flag is wrong';
    return null;
  }
  if (res.decrypted !== input.text) return 'decrypting does not give back the plaintext';
  return null;
}

export function check(input, res) {
  if (validate(input, res)) return { ok: false, text: 'Wrong' };
  if (res.method.endsWith('-break')) return { ok: true, text: res.recovered ? 'Broken without the key' : 'Attack failed' };
  return { ok: true, text: 'Decrypts back' };
}

export function resultsNote(input) {
  const letters = [...input.text].filter((ch) => /[A-Za-z]/.test(ch)).length;
  return `${input.text.length} characters, ${letters} letters. These ciphers are for learning only; real systems must use a vetted library such as the Web Crypto API.`;
}
