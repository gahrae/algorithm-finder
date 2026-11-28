// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { caesar, shiftChar, isLetter, mod, cipherRows } from './common.js';

export const meta = { id: 'caesar', name: 'Caesar cipher' };

export const pseudocode = [
  'k ← the shift (0 to 25)',
  'for each letter of the plaintext: replace it with the letter k places later, wrapping Z round to A',
  'to decrypt: shift each letter k places back',
  'return the ciphertext',
];

/** Every letter moves the same number of places along the alphabet. Teaching only. */
export function solve({ text, shift }) {
  const trace = createTrace(1500);
  const k = mod(Math.trunc(Number(shift) || 0), 26);
  const keys = [...text].map((ch) => (isLetter(ch) ? String.fromCharCode(65 + k) : ' ')).join('');
  const cipher = caesar(text, k);
  trace.push({ line: 1, rows: cipherRows(text, keys, ''), vars: { k }, note: `Shift ${k}: A becomes ${String.fromCharCode(65 + k)}, B becomes ${shiftChar('B', k)}, and so on.` });
  let out = '';
  let shifted = 0;
  for (let i = 0; i < text.length; i++) {
    out += shiftChar(text[i], k);
    if (!isLetter(text[i])) continue;
    shifted++;
    trace.push({ line: 2, rows: cipherRows(text, keys, out, i), vars: { k, letter: text[i], becomes: out[i] } });
  }
  const back = caesar(cipher, -k);
  trace.push({ line: 3, rows: [...cipherRows(text, keys, cipher), { label: 'Decrypted', text: back }], vars: { k }, note: 'Shifting back by the same amount gives the plaintext again.' });
  return {
    method: 'caesar',
    ciphertext: cipher,
    decrypted: back,
    summary: { Ciphertext: cipher.length > 32 ? cipher.slice(0, 32) + '…' : cipher, 'Decrypts back': back === text, 'Letters shifted': shifted },
    trace: trace.finish({ line: 4, rows: cipherRows(text, keys, cipher), vars: { k }, note: `Anyone can try all 26 shifts, so this hides nothing from a determined reader.` }),
  };
}
