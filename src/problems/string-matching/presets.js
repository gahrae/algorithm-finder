// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the string matching page.
import { mulberry32 } from '../../lib/rng.js';

function dna(n, seed) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => 'ACGT'[Math.floor(r() * 4)]).join('');
}

export const presets = [
  { id: 'english', name: 'Short English text', input: () => ({ text: 'the theory of the thermos is that there is heat', pattern: 'the' }) },
  { id: 'long-word', name: 'Searching for a long word', input: () => ({ text: 'a quick brown fox jumps over the lazy dog near the riverbank', pattern: 'riverbank' }) },
  { id: 'worst-case', name: 'aaaa…ab (brute force worst case)', input: () => ({ text: 'a'.repeat(40) + 'b', pattern: 'aaaaab' }) },
  { id: 'horspool-worst', name: 'aaaa… with baaaa (Horspool worst case)', input: () => ({ text: 'a'.repeat(40), pattern: 'baaaa' }) },
  { id: 'dna', name: 'DNA (4 letters)', input: () => ({ text: dna(60, 4), pattern: 'GATC' }) },
  { id: 'repeats', name: 'Overlapping matches', input: () => ({ text: 'abababababab', pattern: 'abab' }) },
  { id: 'no-match', name: 'No match', input: () => ({ text: 'searching for something that is not here at all', pattern: 'xyz' }) },
];
