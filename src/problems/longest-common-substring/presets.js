// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs. Each "works well" / "falls short" claim links to one of these.
import { mulberry32 } from '../../lib/rng.js';

function dna(n, seed) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => 'ACGT'[Math.floor(r() * 4)]).join('');
}

export const presets = [
  { id: 'badanat', name: 'BADANAT and CANADAS (two answers)', input: () => ({ a: 'BADANAT', b: 'CANADAS' }) },
  { id: 'sentences', name: 'Two similar sentences', input: () => ({ a: 'the quick brown fox jumps over the lazy dog', b: 'a quick brown dog jumps over the lazy fox' }) },
  { id: 'dna', name: 'Two random DNA strings', input: () => ({ a: dna(80, 21), b: dna(80, 22) }) },
  { id: 'repetitive', name: 'Long runs of one letter', input: () => ({ a: 'a'.repeat(40), b: 'a'.repeat(39) + 'b' }) },
  { id: 'disjoint', name: 'No letters in common', input: () => ({ a: 'abcdefghijabcdefghij', b: 'klmnopqrstklmnopqrst' }) },
];
