// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { vigenere, keyShifts, bestShift, indexOfCoincidence, isLetter, round } from './common.js';

export const meta = { id: 'vigenere-break', name: 'Breaking Vigenère (coincidence index, then frequencies)' };

export const pseudocode = [
  'encrypt the plaintext with the keyword (the attacker sees only this ciphertext)',
  'for each key length L from 1 to the maximum:',
  '    split the ciphertext letters into L columns; average their index of coincidence',
  'L ← the shortest length whose average is close to the best (multiples of the true length score as well)',
  'for each column: find its Caesar shift by letter frequency',
  'decrypt with the key letters found',
  'return the recovered keyword and text',
];

export const MAX_KEY = 12;

/** Ciphertext-only attack on a repeating key: find its length, then treat each column as a Caesar cipher. */
export function solve({ text, key }) {
  const trace = createTrace(1500);
  const ks = keyShifts(key);
  if (!ks.length) return { error: 'The Vigenère cipher needs a keyword with at least one letter.' };
  const cipher = vigenere(text, ks);
  const letters = [...cipher].filter(isLetter);
  trace.push({ line: 1, rows: [{ label: 'Plaintext', text }, { label: 'Ciphertext', text: cipher }], note: 'From here on the attack uses only the ciphertext.' });
  const columns = (L) => Array.from({ length: L }, (_, c) => letters.filter((_, i) => i % L === c));
  const maxL = Math.max(1, Math.min(MAX_KEY, Math.floor(letters.length / 2)));
  const ic = [];
  for (let L = 1; L <= maxL; L++) {
    const cols = columns(L);
    ic.push(cols.reduce((a, col) => a + indexOfCoincidence(col), 0) / L);
    trace.push({
      line: 3,
      rows: [{ label: 'Ciphertext', text: cipher }],
      table: { title: 'Average index of coincidence by key length (English ≈ 0.067, random ≈ 0.038)', rows: ['avg'], cols: ic.map((_, i) => i + 1), cells: [ic.map((v) => round(v))], marks: { [`0,${L - 1}`]: 'hot' } },
      vars: { L },
    });
  }
  const top = Math.max(...ic);
  const L = ic.findIndex((v) => v >= 0.9 * top) + 1;
  const icTable = { title: 'Average index of coincidence by key length (English ≈ 0.067, random ≈ 0.038)', rows: ['avg'], cols: ic.map((_, i) => i + 1), cells: [ic.map((v) => round(v))], marks: { [`0,${L - 1}`]: 'good' } };
  trace.push({ line: 4, rows: [{ label: 'Ciphertext', text: cipher }], table: icTable, vars: { 'key length': L }, note: `Guess a key length of ${L}.` });
  const found = [];
  columns(L).forEach((col, c) => {
    const { best } = bestShift(col);
    found.push(best);
    trace.push({ line: 5, rows: [{ label: 'Ciphertext', text: cipher }, { label: `Column ${c + 1}`, text: col.join('') }], table: icTable, vars: { column: c + 1, letters: col.length, 'key letter': String.fromCharCode(65 + best) } });
  });
  const keyFound = found.map((s) => String.fromCharCode(65 + s)).join('');
  const recovered = vigenere(cipher, found, -1);
  const ok = recovered === text;
  trace.push({ line: 6, rows: [{ label: 'Ciphertext', text: cipher }, { label: 'Recovered', text: recovered }], table: icTable, vars: { 'key found': keyFound } });
  return {
    method: 'vigenere-break',
    ciphertext: cipher,
    foundKey: found,
    decrypted: recovered,
    recovered: ok,
    summary: { 'Key found': keyFound, 'Text recovered': ok, 'Keys tried': maxL },
    trace: trace.finish({ line: 7, rows: [{ label: 'Ciphertext', text: cipher }, { label: 'Recovered', text: recovered }], table: icTable, vars: { 'key found': keyFound }, note: ok ? `Broken: keyword ${keyFound} recovers the plaintext.` : `Not broken: with ${letters.length} letters the columns are too short for letter counts to be reliable.` }),
  };
}
