// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { caesar, bestShift, isLetter, mod, round, cipherRows } from './common.js';

export const meta = { id: 'caesar-break', name: 'Breaking Caesar by letter frequency' };

export const pseudocode = [
  'encrypt the plaintext with the shift (the attacker sees only this ciphertext)',
  'count each letter of the ciphertext',
  'for each shift s from 0 to 25:',
  '    score how far the letter counts, shifted back by s, are from English (chi-squared)',
  'keep the shift with the lowest score and decrypt with it',
  'return the recovered shift and text',
];

/** Ciphertext-only attack: no key needed, just English letter frequencies. */
export function solve({ text, shift }) {
  const trace = createTrace(1500);
  const k = mod(Math.trunc(Number(shift) || 0), 26);
  const cipher = caesar(text, k);
  const letters = [...cipher].filter(isLetter);
  trace.push({ line: 1, rows: cipherRows(text, null, cipher), note: 'From here on the attack uses only the ciphertext.' });
  const { best, scores } = bestShift(letters);
  trace.push({ line: 2, rows: [{ label: 'Ciphertext', text: cipher }], vars: { letters: letters.length }, note: `${letters.length} letters to count.` });
  const shown = scores.map((s) => round(s, 0));
  for (let s = 0; s < 26; s++) {
    const marks = { [`0,${s}`]: 'hot' };
    trace.push({
      line: 4,
      rows: [{ label: 'Ciphertext', text: cipher }, { label: `Back ${s}`, text: caesar(cipher, -s) }],
      table: { title: 'Chi-squared score for each shift (lower is more English)', rows: ['score'], cols: [...Array(26).keys()], cells: [shown.map((v, i) => (i <= s ? v : ''))], marks },
      vars: { shift: s, score: round(scores[s], 1) },
    });
  }
  const recovered = caesar(cipher, -best);
  const table = { title: 'Chi-squared score for each shift (lower is more English)', rows: ['score'], cols: [...Array(26).keys()], cells: [shown], marks: { [`0,${best}`]: 'good' } };
  trace.push({ line: 5, rows: [{ label: 'Ciphertext', text: cipher }, { label: 'Recovered', text: recovered }], table, vars: { 'best shift': best }, note: `Shift ${best} makes the letters look most like English.` });
  const ok = recovered === text;
  return {
    method: 'caesar-break',
    ciphertext: cipher,
    foundKey: best,
    decrypted: recovered,
    recovered: ok,
    summary: { 'Key found': best, 'Text recovered': ok, 'Keys tried': 26 },
    trace: trace.finish({ line: 6, rows: [{ label: 'Ciphertext', text: cipher }, { label: 'Recovered', text: recovered }], table, vars: { 'best shift': best, 'true shift': k }, note: ok ? `Broken: shift ${best} recovers the plaintext without knowing the key.` : `The guess (shift ${best}) is wrong: the text is too short or too unusual for letter counts to work.` }),
  };
}
