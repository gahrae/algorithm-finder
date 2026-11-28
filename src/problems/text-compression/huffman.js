// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { summary, textRow, marksFor } from './codecs.js';

export const meta = { id: 'huffman', name: 'Huffman coding' };

export const pseudocode = [
  'count how often each character occurs',
  'make one leaf per character, weighted by its count',
  'while more than one tree is left:',
  '    join the two lightest trees under a new node; its weight is their sum',
  'read each code from the root: 0 for left, 1 for right',
  'output the tree, then the code of each character in turn',
  'return the bits',
];

const show = (ch) => (ch === ' ' ? '·' : ch === '\n' ? '↵' : ch);
const label = (t) => (t.ch !== undefined ? show(t.ch) : `{${t.chars.map(show).join('')}}`);

/** Builds an optimal prefix code from character counts, then encodes. */
export function solve({ text }) {
  const trace = createTrace(1500);
  const counts = new Map();
  for (const ch of text) counts.set(ch, (counts.get(ch) ?? 0) + 1);
  const chars = [...counts.keys()].sort();
  trace.push({
    line: 1,
    rows: textRow(text),
    table: { title: 'Character counts', rows: ['char', 'count'], cols: chars.map((_, i) => i + 1), cells: [chars.map(show), chars.map((c) => counts.get(c))] },
    note: 'Frequent characters will get short codes and rare ones long codes.',
  });
  if (!text.length) {
    return { method: 'huffman', tokens: { codes: {}, bits: '' }, bits: 0, summary: summary(text, 0, { 'Tree bits': 0, 'Data bits': 0 }), trace: trace.finish({ line: 7, rows: textRow(text), note: 'Nothing to encode.' }) };
  }
  // Ties are broken by creation order, so the result is repeatable.
  let order = 0;
  let forest = chars.map((ch) => ({ ch, w: counts.get(ch), chars: [ch], id: order++ }));
  const byWeight = (a, b) => a.w - b.w || a.id - b.id;
  trace.push({ line: 2, rows: textRow(text), list: forest.slice().sort(byWeight).map((t) => `${label(t)}:${t.w}`), listTitle: 'Trees (weight)', note: `${forest.length} leaves, one per distinct character.` });
  while (forest.length > 1) {
    forest.sort(byWeight);
    const [a, b] = forest.splice(0, 2);
    const node = { left: a, right: b, w: a.w + b.w, chars: [...a.chars, ...b.chars], id: order++ };
    forest.push(node);
    trace.push({
      line: 4,
      rows: textRow(text),
      list: forest.slice().sort(byWeight).map((t) => ({ text: `${label(t)}:${t.w}`, cls: t === node ? 'hot' : undefined })),
      listTitle: 'Trees (weight)',
      note: `Join ${label(a)} (${a.w}) and ${label(b)} (${b.w}) into a tree of weight ${node.w}.`,
    });
  }
  const codes = {};
  const walk = (t, prefix) => {
    if (t.ch !== undefined) codes[t.ch] = prefix || '0'; // a lone character still needs one bit
    else {
      walk(t.left, prefix + '0');
      walk(t.right, prefix + '1');
    }
  };
  walk(forest[0], '');
  const codeTable = { title: 'Code table', rows: ['char', 'count', 'code'], cols: chars.map((_, i) => i + 1), cells: [chars.map(show), chars.map((c) => counts.get(c)), chars.map((c) => codes[c])] };
  trace.push({ line: 5, rows: textRow(text), table: codeTable, note: 'Each code is the path from the root to the character. No code is the start of another, so the bits can be read back without separators.' });
  // The tree itself must be sent too: 1 bit per node, plus 8 bits per leaf for its character.
  const treeBits = 2 * chars.length - 1 + 8 * chars.length;
  let bits = '';
  for (let i = 0; i < text.length; i++) {
    bits += codes[text[i]];
    trace.push({ line: 6, rows: textRow(text, marksFor(i, i, i + 1)), table: { ...codeTable, marks: { [`2,${chars.indexOf(text[i])}`]: 'hot' } }, output: bits.length > 240 ? '…' + bits.slice(-240) : bits, vars: { 'tree bits': treeBits, 'data bits': bits.length } });
  }
  const total = treeBits + bits.length;
  return {
    method: 'huffman',
    tokens: { codes, bits },
    bits: total,
    summary: summary(text, total, { 'Tree bits': treeBits, 'Data bits': bits.length }),
    trace: trace.finish({ line: 7, rows: textRow(text, marksFor(text.length, 0, 0)), table: codeTable, output: bits.length > 240 ? '…' + bits.slice(-240) : bits, vars: { 'tree bits': treeBits, 'data bits': bits.length, total }, note: `${bits.length} bits of codes plus ${treeBits} bits to describe the tree: ${total} bits.` }),
  };
}
