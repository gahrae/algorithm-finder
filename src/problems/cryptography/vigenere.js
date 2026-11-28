// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { vigenere, keyShifts, keyStream, shiftChar, isLetter, cipherRows } from './common.js';

export const meta = { id: 'vigenere', name: 'Vigenère cipher' };

export const pseudocode = [
  'write the keyword under the plaintext, repeating it, one key letter per plaintext letter',
  'for each letter: shift it by its key letter (A = 0, B = 1, …)',
  'to decrypt: shift each letter back by its key letter',
  'return the ciphertext',
];

/** A Caesar shift that changes from letter to letter, following a repeated keyword. Teaching only. */
export function solve({ text, key }) {
  const trace = createTrace(1500);
  const ks = keyShifts(key);
  if (!ks.length) return { error: 'The Vigenère cipher needs a keyword with at least one letter.' };
  const keys = keyStream(text, ks);
  const cipher = vigenere(text, ks);
  trace.push({ line: 1, rows: cipherRows(text, keys, ''), vars: { keyword: ks.map((s) => String.fromCharCode(65 + s)).join('') }, note: 'Each plaintext letter gets its own key letter; the keyword repeats.' });
  let out = '';
  for (let i = 0; i < text.length; i++) {
    out += cipher[i];
    if (!isLetter(text[i])) continue;
    trace.push({ line: 2, rows: cipherRows(text, keys, out, i), vars: { letter: text[i], key: keys[i], shift: keys.charCodeAt(i) - 65, becomes: shiftChar(text[i], keys.charCodeAt(i) - 65) } });
  }
  const back = vigenere(cipher, ks, -1);
  trace.push({ line: 3, rows: [...cipherRows(text, keys, cipher), { label: 'Decrypted', text: back }], note: 'Shifting each letter back by its key letter gives the plaintext.' });
  return {
    method: 'vigenere',
    ciphertext: cipher,
    decrypted: back,
    summary: { Ciphertext: cipher.length > 32 ? cipher.slice(0, 32) + '…' : cipher, 'Decrypts back': back === text, 'Letters shifted': [...text].filter(isLetter).length },
    trace: trace.finish({ line: 4, rows: cipherRows(text, keys, cipher), note: `The same plaintext letter can become different ciphertext letters, which hides simple letter counts.` }),
  };
}
