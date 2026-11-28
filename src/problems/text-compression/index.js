// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The text compression problem's code: algorithms (display order), input
// kind, example inputs and checks. Every answer is checked by decompressing it.
import * as runLength from './run-length.js';
import * as huffman from './huffman.js';
import * as lz77 from './lz77.js';
import * as lzw from './lzw.js';
import { decoders } from './codecs.js';

export const algorithms = [runLength, huffman, lz77, lzw];

export { presets } from './presets.js';

export const kind = 'text';
export const defaults = ['huffman', 'lzw'];
export const options = {
  fields: [{ key: 'text', label: 'Text', type: 'textarea', max: 400 }],
  validate: (input) => ([...input.text].some((ch) => ch.charCodeAt(0) > 255) ? 'Use plain one-byte characters (no emoji or accented letters outside Latin-1).' : null),
  hint: 'Type any text. Each method compresses it, reports the size in bits (the original counts 8 bits per character), and the page checks the result by decompressing it.',
};

export const edgeCases = () => [
  { name: 'empty text', input: { text: '' } },
  { name: 'one character', input: { text: 'a' } },
  { name: 'one repeated character', input: { text: 'aaaa' } },
  { name: 'two characters', input: { text: 'ab' } },
];

/** null if decompressing the answer gives back the text and the bit count is a number. */
export function validate(input, res) {
  const decode = decoders[res.method];
  if (!decode) return `unknown method ${res.method}`;
  let back;
  try {
    back = decode(res.tokens);
  } catch (e) {
    return `decompression failed: ${e.message}`;
  }
  if (back !== input.text) return 'decompressing does not give back the original text';
  if (!Number.isInteger(res.bits) || res.bits < 0) return 'bit count must be a whole number';
  return null;
}

export function check(input, res, all) {
  if (validate(input, res)) return { ok: false, text: 'Does not decompress' };
  const best = Math.min(...all.filter((r) => r && !r.error).map((r) => r.bits));
  return { ok: true, text: res.bits === best ? 'Decompresses; smallest here' : 'Decompresses' };
}

export function resultsNote(input) {
  return `${input.text.length} characters, ${new Set(input.text).size} different. Sizes count every bit a decoder would need, including Huffman's tree.`;
}
