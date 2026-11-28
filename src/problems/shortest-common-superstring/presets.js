// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the shortest common superstring page: one string per line.
import { mulberry32 } from '../../lib/rng.js';

/** Overlapping reads of length len taken from a random DNA string, in shuffled order. */
function reads(n, len, step, seed) {
  const r = mulberry32(seed);
  const genome = Array.from({ length: n }, () => 'ACGT'[Math.floor(r() * 4)]).join('');
  const out = [];
  for (let i = 0; i + len <= n; i += step) out.push(genome.slice(i, i + len));
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out.join('\n');
}

const k = 4;

export const presets = [
  { id: 'wikipedia', name: 'abc, cde, fab', input: () => ({ strings: 'abc\ncde\nfab' }) },
  { id: 'greedy-bad', name: 'Greedy trap: c(ab)⁴, (ba)⁴, (ab)⁴c', input: () => ({ strings: ['c' + 'ab'.repeat(k), 'ba'.repeat(k), 'ab'.repeat(k) + 'c'].join('\n') }) },
  { id: 'dna-reads', name: 'DNA reads from a 40-letter sequence', input: () => ({ strings: reads(40, 10, 4, 21) }) },
  { id: 'contained', name: 'Some strings inside others', input: () => ({ strings: 'banana\nnan\nana\nbandana\nband\nnab' }) },
  { id: 'words', name: 'Ten words (beyond trying every order)', input: () => ({ strings: 'tomato\natom\nmatter\nterse\nseat\neating\ningot\ngothic\nicon\nconcert' }) },
];
