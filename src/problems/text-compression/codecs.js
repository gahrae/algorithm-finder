// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Decoders for every method on the text compression page, kept apart from
// the encoders so each answer can be checked by decompressing it, plus the
// shared bit counting and drawing helpers.

/** Original size: 8 bits per character, as if each were one byte. */
export const originalBits = (text) => 8 * text.length;

export function summary(text, bits, extra = {}) {
  const orig = originalBits(text);
  return {
    'Original bits': orig,
    'Compressed bits': bits,
    'Size vs original': orig ? `${Math.round((100 * bits) / orig)}%` : '–',
    ...extra,
  };
}

/** One character row with marks, e.g. the current run or match. */
export function textRow(text, marks = {}, label = 'Text') {
  return [{ label, text, marks }];
}

/** Marks for characters already encoded (done) plus a highlighted range. */
export function marksFor(done, from, to, cls = 'hot') {
  const m = {};
  for (let i = 0; i < done; i++) m[i] = 'done';
  for (let i = from; i < to; i++) m[i] = cls;
  return m;
}

export const decoders = {
  /** runs: [{ ch, count }] */
  rle(runs) {
    return runs.map((r) => r.ch.repeat(r.count)).join('');
  },
  /** { codes: { ch: '01..' }, bits: '0101..' }: read bits until they spell a codeword. */
  huffman({ codes, bits }) {
    const back = new Map(Object.entries(codes).map(([ch, c]) => [c, ch]));
    let out = '';
    let cur = '';
    for (const b of bits) {
      cur += b;
      if (back.has(cur)) {
        out += back.get(cur);
        cur = '';
      }
    }
    if (cur) throw new Error('bits left over');
    return out;
  },
  /** tokens: [{ dist, len, next }]: copy len characters from dist back, then add next. */
  lz77(tokens) {
    let out = '';
    for (const t of tokens) {
      const start = out.length - t.dist;
      for (let k = 0; k < t.len; k++) out += out[start + k];
      out += t.next;
    }
    return out;
  },
  /** codes: numbers; the dictionary is rebuilt exactly as the encoder built it. */
  lzw(codes) {
    if (!codes.length) return '';
    const dict = new Map();
    for (let c = 0; c < 256; c++) dict.set(c, String.fromCharCode(c));
    let prev = dict.get(codes[0]);
    let out = prev;
    for (let i = 1; i < codes.length; i++) {
      const code = codes[i];
      // The one tricky case: a code the encoder made on the step just before.
      const entry = dict.has(code) ? dict.get(code) : prev + prev[0];
      out += entry;
      dict.set(dict.size, prev + entry[0]);
      prev = entry;
    }
    return out;
  },
};
