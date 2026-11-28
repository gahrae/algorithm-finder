// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for the suffix array page: the queries, the right answers,
// binary search over a suffix array, and the rows and tables drawn in a step.

/** The query strings: the patterns field split on spaces. */
export const patternsOf = (input) => String(input?.patterns ?? '').split(/\s+/).filter(Boolean);

/** Every start position of p in t, by the obvious method (the reference answer). */
export function occurrences(t, p) {
  const out = [];
  if (!p) return out;
  for (let s = 0; s + p.length <= t.length; s++) if (t.startsWith(p, s)) out.push(s);
  return out;
}

/** Text row with the given positions marked, and the query under it. */
export function rows(text, { marks = {}, pattern = '', offset = 0, patternMarks = {} } = {}) {
  const out = [{ label: 'Text', text, marks }];
  if (pattern) out.push({ label: 'Query', text: pattern, offset, marks: patternMarks });
  return out;
}

const SHOW = 18;
const cut = (s) => (s.length > SHOW ? s.slice(0, SHOW) + '…' : s) || '(empty)';

/** The suffix array as a table: one row per rank. marks: { rank: cls }. */
export function saTable(text, sa, marks = {}, title = 'Suffix array: the suffixes in sorted order') {
  const m = {};
  for (const [r, cls] of Object.entries(marks)) for (let c = 0; c < 2; c++) m[`${r},${c}`] = cls;
  return { title, rows: sa.map((_, r) => r), cols: ['start', 'suffix'], cells: sa.map((i) => [i, cut(text.slice(i))]), marks: m };
}

/**
 * Find every occurrence of p using the suffix array: two binary searches
 * find the block of suffixes that start with p. Pushes one trace step per probe.
 */
export function searchSA(text, sa, p, counter, push) {
  const m = p.length;
  // -1 if the suffix at i sorts before p, 0 if it starts with p, +1 if after.
  const cmp = (i) => {
    for (let k = 0; k < m; k++) {
      if (i + k >= text.length) {
        counter.comparisons++;
        return -1;
      }
      counter.comparisons++;
      if (text[i + k] !== p[k]) return text[i + k] < p[k] ? -1 : 1;
    }
    return 0;
  };
  let lo = 0;
  let hi = sa.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    const c = cmp(sa[mid]);
    push({ rank: mid, start: sa[mid], lo, hi, c, phase: 'first' });
    if (c < 0) lo = mid + 1;
    else hi = mid;
  }
  const first = lo;
  hi = sa.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    const c = cmp(sa[mid]);
    push({ rank: mid, start: sa[mid], lo, hi, c, phase: 'last' });
    if (c <= 0) lo = mid + 1;
    else hi = mid;
  }
  return { first, last: lo, found: sa.slice(first, lo).sort((a, b) => a - b) };
}

/** The common search loop for the two suffix array methods. */
export function answerQueries(input, sa, counter, trace, lineFirst, lineReport) {
  const text = input.text ?? '';
  const found = {};
  for (const p of patternsOf(input)) {
    const res = searchSA(text, sa, p, counter, (s) => {
      if (trace.steps.length > 1400) return;
      const marks = {};
      for (let k = 0; k < p.length && s.start + k < text.length; k++) marks[s.start + k] = s.c === 0 ? 'good' : 'hot';
      const tmarks = {};
      for (let r = s.lo; r < s.hi; r++) tmarks[r] = 'accent';
      tmarks[s.rank] = s.c === 0 ? 'good' : 'hot';
      trace.push({ line: lineFirst, rows: rows(text, { marks, pattern: p, offset: s.start }), table: saTable(text, sa, tmarks), vars: { query: p, lo: s.lo, hi: s.hi, mid: s.rank, comparisons: counter.comparisons }, note: `Looking for the ${s.phase} suffix starting with "${p}": the one at rank ${s.rank} ${s.c < 0 ? 'sorts before it' : s.c > 0 ? 'sorts after it' : 'starts with it'}.` });
    });
    found[p] = res.found;
    const marks = {};
    for (const f of res.found) for (let k = 0; k < p.length; k++) marks[f + k] = 'good';
    const tmarks = {};
    for (let r = res.first; r < res.last; r++) tmarks[r] = 'good';
    trace.push({ line: lineReport, rows: rows(text, { marks, pattern: p, offset: res.found[0] ?? 0 }), table: saTable(text, sa, tmarks), vars: { query: p, comparisons: counter.comparisons }, note: res.found.length ? `"${p}" occurs ${res.found.length} time${res.found.length === 1 ? '' : 's'}: ranks ${res.first} to ${res.last - 1} of the suffix array, starting at ${res.found.join(', ')}.` : `"${p}" does not occur: no suffix starts with it.` });
  }
  return found;
}

export function summary(found, build, size, search) {
  return { Matches: Object.values(found).reduce((t, f) => t + f.length, 0), 'Build steps': build, 'Index size': size, 'Search comparisons': search };
}

/** Stable merge sort with a comparison function, so comparison counts are the same in every browser. */
export function mergeSort(a, cmp) {
  if (a.length < 2) return a.slice();
  const mid = a.length >> 1;
  const l = mergeSort(a.slice(0, mid), cmp);
  const r = mergeSort(a.slice(mid), cmp);
  const out = [];
  let i = 0;
  let j = 0;
  while (i < l.length && j < r.length) out.push(cmp(r[j], l[i]) < 0 ? r[j++] : l[i++]);
  while (i < l.length) out.push(l[i++]);
  while (j < r.length) out.push(r[j++]);
  return out;
}
