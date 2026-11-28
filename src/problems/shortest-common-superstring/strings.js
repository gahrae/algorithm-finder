// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for the shortest common superstring algorithms: reading the
// strings, overlaps, merging an order, and drawing a layout.

/** The input strings: one per line, blanks dropped. */
export function stringsOf(input) {
  return String(input.strings ?? '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Drops duplicates and strings that occur inside another string: any
 * superstring of the rest contains them anyway.
 */
export function reduce(strings) {
  const uniq = [...new Set(strings)];
  return uniq.filter((s, i) => !uniq.some((t, j) => j !== i && t.length > s.length && t.includes(s)));
}

/** Longest k < min(|a|, |b|) such that a ends with the first k characters of b. Counts character comparisons. */
export function overlap(a, b, counter) {
  for (let k = Math.min(a.length, b.length) - 1; k > 0; k--) {
    let ok = true;
    for (let i = 0; i < k; i++) {
      counter.comparisons++;
      if (a[a.length - k + i] !== b[i]) {
        ok = false;
        break;
      }
    }
    if (ok) return k;
  }
  return 0;
}

/** All pairwise overlaps: ov[i][j] for i ≠ j. */
export function overlapMatrix(strs, counter) {
  return strs.map((a, i) => strs.map((b, j) => (i === j ? 0 : overlap(a, b, counter))));
}

/** Merges strings in the given order, each overlapping the previous one as much as possible. */
export function mergeOrder(strs, order, ov) {
  if (!order.length) return { text: '', starts: [] };
  let text = strs[order[0]];
  const starts = [0];
  for (let k = 1; k < order.length; k++) {
    const o = ov[order[k - 1]][order[k]];
    starts.push(text.length - o);
    text += strs[order[k]].slice(o);
  }
  return { text, starts };
}

/** Rows for the text view: the superstring, then each string placed where it occurs. */
export function layout(text, pieces, cls = 'good') {
  return [
    { label: 'Superstring', text, marks: {} },
    ...pieces.map(({ s, at }) => ({ label: s.length > 10 ? `${s.slice(0, 9)}…` : s, text: s, offset: Math.max(0, at), marks: Object.fromEntries([...s].map((_, i) => [i, cls])) })),
  ];
}

/** Where each original string first occurs in the superstring. */
export const placeAll = (text, strings) => strings.map((s) => ({ s, at: text.indexOf(s) }));

/** One row per string, for steps that have no layout yet. */
export const plain = (strs) => strs.map((s, i) => ({ label: `#${i + 1}`, text: s }));
