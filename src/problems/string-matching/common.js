// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for the string matching algorithms: counting character
// comparisons and drawing the text with the pattern placed under it.

export function makeCounter() {
  return { comparisons: 0 };
}

/**
 * Two character rows: the text, and the pattern shifted to position s.
 * compared: { textIndex: 'good' | 'bad' } marks characters just compared.
 */
export function rows(text, pattern, s, { compared = {}, found = [] } = {}) {
  const tMarks = {};
  for (const f of found) for (let k = 0; k < pattern.length; k++) tMarks[f + k] = 'done';
  const pMarks = {};
  for (const [i, cls] of Object.entries(compared)) {
    tMarks[i] = cls;
    pMarks[Number(i) - s] = cls;
  }
  return [
    { label: 'Text', text, marks: tMarks },
    { label: 'Pattern', text: pattern, offset: s, marks: pMarks },
  ];
}

export function summary(found, counter, extra = {}) {
  return { Matches: found.length, 'Character comparisons': counter.comparisons, ...extra };
}
