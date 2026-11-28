// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { summary, textRow } from './codecs.js';

export const meta = { id: 'lz77', name: 'LZ77 (sliding window)' };

export const pseudocode = [
  'i ← 0',
  'while i < n:',
  '    find the longest match for T[i..] that starts in the last W characters',
  '    output (distance back, length, next character)',
  '    i ← i + length + 1',
  'return the triples',
];

export const WINDOW = 255; // distance fits in 8 bits
export const MAX_LEN = 15; // length fits in 4 bits
export const BITS_PER_TOKEN = 8 + 4 + 8;

/** Lempel and Ziv's 1977 scheme: every output is a (distance, length, next character) triple. */
export function solve({ text }) {
  const trace = createTrace(1500);
  const n = text.length;
  const tokens = [];
  let comparisons = 0;
  trace.push({ line: 1, rows: textRow(text), note: `Each step copies the longest earlier match (looking back at most ${WINDOW} characters) and adds one new character.` });
  let i = 0;
  while (i < n) {
    let bestLen = 0;
    let bestDist = 0;
    // Leave one character over, so every triple has a next character.
    const limit = Math.min(MAX_LEN, n - i - 1);
    for (let start = Math.max(0, i - WINDOW); start < i; start++) {
      let len = 0;
      // The match may run on past i: the copy then repeats what it has just written.
      while (len < limit && (comparisons++, text[start + len] === text[i + len])) len++;
      if (len > bestLen) {
        bestLen = len;
        bestDist = i - start;
      }
    }
    tokens.push({ dist: bestDist, len: bestLen, next: text[i + bestLen] });
    const marks = {};
    for (let k = 0; k < i; k++) marks[k] = 'done';
    for (let k = 0; k < bestLen; k++) marks[i - bestDist + k] = 'accent';
    for (let k = 0; k < bestLen; k++) marks[i + k] = 'good';
    marks[i + bestLen] = 'hot';
    trace.push({
      line: 4,
      rows: textRow(text, marks),
      output: tokens.map((t) => `(${t.dist},${t.len},${t.next === ' ' ? '·' : t.next})`).join(' '),
      vars: { i, distance: bestDist, length: bestLen, 'bits so far': tokens.length * BITS_PER_TOKEN },
      note: bestLen ? `Copy ${bestLen} character${bestLen === 1 ? '' : 's'} from ${bestDist} back, then add "${text[i + bestLen]}".` : `No earlier match: send "${text[i]}" with distance and length 0.`,
    });
    i += bestLen + 1;
  }
  const bits = tokens.length * BITS_PER_TOKEN;
  return {
    method: 'lz77',
    tokens,
    bits,
    summary: summary(text, bits, { Triples: tokens.length, 'Character comparisons': comparisons }),
    trace: trace.finish({ line: 6, rows: textRow(text, Object.fromEntries([...text].map((_, k) => [k, 'done']))), output: tokens.map((t) => `(${t.dist},${t.len},${t.next === ' ' ? '·' : t.next})`).join(' '), vars: { triples: tokens.length, bits }, note: `${tokens.length} triples at ${BITS_PER_TOKEN} bits each: ${bits} bits.` }),
  };
}
