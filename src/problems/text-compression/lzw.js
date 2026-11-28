// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { summary, textRow } from './codecs.js';

export const meta = { id: 'lzw', name: 'LZW (growing dictionary)' };

export const pseudocode = [
  'dictionary ← the 256 one-character strings, codes 0 to 255',
  'w ← empty',
  'for each character c of T:',
  '    if w + c is in the dictionary: w ← w + c',
  '    else: output the code of w; add w + c as the next code; w ← c',
  'output the code of w',
  'return the codes',
];

/** Bits per code: 9 while the dictionary has at most 512 entries, then 10, and so on. */
export const width = (size) => Math.max(9, Math.ceil(Math.log2(size)));

const show = (s) => s.replace(/ /g, '·');

/** Welch's 1984 method: codes stand for ever longer strings seen before. */
export function solve({ text }) {
  const trace = createTrace(1500);
  if ([...text].some((ch) => ch.charCodeAt(0) > 255)) return { error: 'This LZW starts from the 256 one-byte characters; remove other characters.' };
  const dict = new Map();
  for (let c = 0; c < 256; c++) dict.set(String.fromCharCode(c), c);
  const added = [];
  const codes = [];
  let bits = 0;
  const table = () => ({ title: 'Newest dictionary entries', rows: ['code', 'string'], cols: added.slice(-10).map((_, k) => k + 1), cells: [added.slice(-10).map((a) => a.code), added.slice(-10).map((a) => show(a.s))] });
  trace.push({ line: 1, rows: textRow(text), note: 'Codes 0 to 255 stand for single characters. Each new code will stand for a longer string seen in the text.' });
  let w = '';
  let start = 0;
  const emit = (i, note, line) => {
    const code = dict.get(w);
    bits += width(dict.size);
    codes.push(code);
    const marks = {};
    for (let k = 0; k < start; k++) marks[k] = 'done';
    for (let k = start; k < start + w.length; k++) marks[k] = 'good';
    if (i < text.length) marks[i] = 'hot';
    trace.push({ line, rows: textRow(text, marks), table: added.length ? table() : undefined, output: codes.join(' '), vars: { w: show(w), code, 'bits so far': bits }, note });
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (dict.has(w + c)) {
      w += c;
      continue;
    }
    const s = w + c;
    const next = dict.size;
    dict.set(s, next);
    added.push({ code: next, s });
    emit(i, `"${show(w)}" is the longest known string here: send code ${dict.get(w)} and learn "${show(s)}" as code ${next}.`, 5);
    start += w.length;
    w = c;
  }
  if (w) emit(text.length, `Send the code for the last string, "${show(w)}".`, 6);
  return {
    method: 'lzw',
    tokens: codes,
    bits,
    summary: summary(text, bits, { Codes: codes.length, 'Dictionary entries added': added.length }),
    trace: trace.finish({ line: 7, rows: textRow(text, Object.fromEntries([...text].map((_, k) => [k, 'done']))), table: added.length ? table() : undefined, output: codes.join(' '), vars: { codes: codes.length, bits }, note: `${codes.length} codes, ${bits} bits.` }),
  };
}
