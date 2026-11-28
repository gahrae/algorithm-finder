// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared bookkeeping for the subset generators: the size limit, the list
// of subsets produced, counts of items added or removed, and trace steps.
import { createTrace } from '../../lib/trace.js';

export const MAX_N = 12;

export const tooBig = (n) =>
  !Number.isInteger(n) || n < 0
    ? 'n must be a whole number, 0 or more.'
    : n > MAX_N
      ? `n = ${n} would give 2${sup(n)} = ${(2 ** n).toLocaleString('en-US')} subsets. This page lists at most 2${sup(MAX_N)} = ${(2 ** MAX_N).toLocaleString('en-US')}.`
      : null;

/** n written as a superscript, e.g. 2¹⁰. */
export const sup = (n) => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);

/** The subset as text, e.g. "{1, 3}". */
export const show = (set) => `{${set.join(', ')}}`;

export function makeGen(n) {
  const inSet = new Array(n).fill(false); // inSet[j]: is item j + 1 in the current subset?
  const subsets = [];
  const trace = createTrace(1500);
  const stats = { changes: 0 };
  const current = () => inSet.flatMap((b, j) => (b ? [j + 1] : []));
  return {
    inSet,
    subsets,
    stats,
    trace,
    current,
    /** Add or remove item j + 1: one change. */
    toggle(j) {
      stats.changes++;
      inSet[j] = !inSet[j];
    },
    output() {
      subsets.push(current());
    },
    step({ line, hot = [], note, vars = {} }) {
      const h = new Set(hot);
      trace.push({
        line,
        value: show(current()),
        items: inSet.map((b, j) => ({ text: j + 1, cls: h.has(j) ? 'hot' : b ? 'good' : 'muted' })),
        caption: `Subset ${subsets.length} of ${2 ** n}`,
        note,
        vars: { changes: stats.changes, ...vars },
      });
    },
    result(line, note, extra = {}) {
      return {
        subsets,
        count: subsets.length,
        summary: { Subsets: subsets.length, 'Items added or removed': stats.changes, ...extra },
        stats,
        trace: trace.finish({ line, value: `${subsets.length} subsets`, caption: `2${sup(n)} = ${(2 ** n).toLocaleString('en-US')}`, note, vars: { changes: stats.changes } }),
      };
    },
  };
}
