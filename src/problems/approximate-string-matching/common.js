// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for approximate string matching: the reference answer,
// drawing the text with matches marked, and the dynamic programming table.

/**
 * Reference answer by Sellers' method: every index e of the text such that
 * some substring ending at e is within k edits of the pattern, and the
 * smallest edit distance from the pattern to any substring (empty included).
 */
export function reference(text, pattern, k) {
  const m = pattern.length;
  let col = Array.from({ length: m + 1 }, (_, i) => i);
  let best = m;
  const ends = [];
  for (let j = 0; j < text.length; j++) {
    const next = [0];
    for (let i = 1; i <= m; i++) next[i] = pattern[i - 1] === text[j] ? col[i - 1] : 1 + Math.min(col[i - 1], col[i], next[i - 1]);
    col = next;
    if (col[m] <= k) ends.push(j);
    best = Math.min(best, col[m]);
  }
  return { ends, best };
}

/** How the results table shows the best distance: a number when within k. */
export const showBest = (best, k) => (best <= k ? best : `> ${k}`);

/** Text row with matches ending at each reported index; pattern row under it. */
export function rows(text, pattern, { ends = [], current = null, span = null } = {}) {
  const marks = {};
  for (const e of ends) marks[e] = 'good';
  if (span) for (let i = span[0]; i <= span[1]; i++) marks[i] = marks[i] === 'good' ? 'good' : 'accent';
  if (current !== null && current >= 0) marks[current] = ends.includes(current) ? 'good' : 'hot';
  return [
    { label: 'Text', text, marks, pointers: current !== null && current >= 0 ? { [current]: 'j' } : {} },
    { label: 'Pattern', text: pattern, offset: span ? span[0] : 0 },
  ];
}

const WINDOW = 24;

/**
 * The dynamic programming table, showing at most WINDOW text columns ending
 * at column j. cols[c] is the column after reading c text characters;
 * undefined cells are drawn blank (not computed).
 */
export function table(text, pattern, cols, j, k, title) {
  const last = cols.length - 1;
  const from = Math.max(0, last - WINDOW + 1);
  const shown = cols.slice(from);
  const m = pattern.length;
  const marks = {};
  shown.forEach((col, c) => {
    if (col[m] !== undefined && col[m] <= k && from + c > 0) marks[`${m},${c}`] = 'good';
    if (from + c === last) for (let i = 0; i <= m; i++) if (col[i] !== undefined && !marks[`${i},${c}`]) marks[`${i},${c}`] = 'hot';
  });
  return {
    title,
    rows: ['', ...pattern],
    cols: shown.map((_, c) => (from + c === 0 ? '·' : text[from + c - 1])),
    cells: Array.from({ length: m + 1 }, (_, i) => shown.map((col) => (col[i] === undefined ? '' : col[i]))),
    marks,
  };
}

export function summary(ends, best, k, cells) {
  return { Matches: ends.length, 'Best distance': showBest(best, k), 'Cells computed': cells };
}
