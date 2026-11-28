// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for longest common substring: the reference length, the
// answer object and the two-string drawing.

/** Length of a longest common substring, by the dynamic programming table. */
export function referenceLength(a, b) {
  let best = 0;
  let prev = new Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    const cur = new Array(b.length + 1).fill(0);
    for (let j = 1; j <= b.length; j++) if (a[i - 1] === b[j - 1]) best = Math.max(best, (cur[j] = prev[j - 1] + 1));
    prev = cur;
  }
  return best;
}

/** The answer: a substring of length len starting at i in a and at j in b. */
export function answer(a, len, i, j) {
  return { length: len, substring: a.slice(i, i + len), posA: len ? i : null, posB: len ? j : null };
}

/**
 * Rows for the two strings. best = [i, j, len] marks the best found so far
 * (green); hot = [i, j, len] marks the characters being compared now.
 */
export function rows(a, b, { best = null, hot = null, bad = null } = {}) {
  const ma = {};
  const mb = {};
  if (best && best[2]) for (let t = 0; t < best[2]; t++) (ma[best[0] + t] = 'good'), (mb[best[1] + t] = 'good');
  if (hot) for (let t = 0; t < hot[2]; t++) (ma[hot[0] + t] = 'hot'), (mb[hot[1] + t] = 'hot');
  if (bad) {
    if (bad[0] < a.length) ma[bad[0]] = 'bad';
    if (bad[1] < b.length) mb[bad[1]] = 'bad';
  }
  return [
    { label: 'A', text: a, marks: ma },
    { label: 'B', text: b, marks: mb },
  ];
}

export function summary(res, comparisons, extra = {}) {
  return { Length: res.length, Substring: res.substring ? `"${res.substring}"` : '(none)', 'Character comparisons': comparisons, ...extra };
}
