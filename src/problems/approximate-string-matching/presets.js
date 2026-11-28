// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs. Each "works well" / "falls short" claim links to one of these.
import { mulberry32 } from '../../lib/rng.js';

function dna(n, seed) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => 'ACGT'[Math.floor(r() * 4)]).join('');
}

/** Random DNA with a copy of the pattern, one letter changed, placed inside. */
function dnaWithHit() {
  const text = dna(100, 11);
  return text.slice(0, 60) + 'GATTACCA' + text.slice(68);
}

export const presets = [
  { id: 'survey', name: 'survey in surgery (k = 2)', input: () => ({ text: 'surgery', pattern: 'survey', k: 2 }) },
  { id: 'typo', name: 'Misspelt word in a sentence', input: () => ({ text: 'please sign for the pakage at the front desk', pattern: 'package', k: 1 }) },
  { id: 'dna-small-k', name: 'DNA, 1 error allowed', input: () => ({ text: dnaWithHit(), pattern: 'GATTACAA', k: 1 }) },
  { id: 'dna-large-k', name: 'DNA, 4 errors allowed', input: () => ({ text: dnaWithHit(), pattern: 'GATTACAA', k: 4 }) },
  { id: 'exact', name: 'k = 0 (exact matching)', input: () => ({ text: 'abracadabra', pattern: 'abra', k: 0 }) },
];
