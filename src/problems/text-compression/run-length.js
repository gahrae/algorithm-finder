// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { summary, textRow, marksFor } from './codecs.js';

export const meta = { id: 'run-length', name: 'Run-length encoding' };

export const pseudocode = [
  'i ← 0',
  'while i < n:',
  '    count how many times T[i] repeats from i (at most 255)',
  '    output the character (8 bits) and the count (8 bits)',
  '    i ← i + count',
  'return the runs',
];

const MAX_RUN = 255;
const BITS_PER_RUN = 16;

/** One pass over the text: each run becomes a (character, count) pair. */
export function solve({ text }) {
  const trace = createTrace(1500);
  const runs = [];
  let i = 0;
  trace.push({ line: 1, rows: textRow(text), note: 'Each run of one repeated character will become a character and a count.' });
  while (i < text.length) {
    let count = 1;
    while (i + count < text.length && text[i + count] === text[i] && count < MAX_RUN) count++;
    runs.push({ ch: text[i], count });
    trace.push({
      line: 4,
      rows: textRow(text, marksFor(i, i, i + count)),
      output: runs.map((r) => `${r.ch === ' ' ? '·' : r.ch}×${r.count}`).join(' '),
      vars: { i, run: count, 'bits so far': runs.length * BITS_PER_RUN },
      note: count > 1 ? `${count} copies of "${text[i]}" cost 16 bits instead of ${8 * count}.` : `A run of one "${text[i]}" still costs 16 bits, twice its original 8.`,
    });
    i += count;
  }
  const bits = runs.length * BITS_PER_RUN;
  return {
    method: 'rle',
    tokens: runs,
    bits,
    summary: summary(text, bits, { Runs: runs.length }),
    trace: trace.finish({ line: 6, rows: textRow(text, marksFor(text.length, 0, 0)), output: runs.map((r) => `${r.ch === ' ' ? '·' : r.ch}×${r.count}`).join(' '), vars: { runs: runs.length, bits }, note: `${runs.length} run${runs.length === 1 ? '' : 's'} at 16 bits each: ${bits} bits.` }),
  };
}
