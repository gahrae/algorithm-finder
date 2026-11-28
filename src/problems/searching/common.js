// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for the searching algorithms: counting probes (array
// items read and compared with the target) and recording trace steps.
import { createTrace } from '../../lib/trace.js';

export const isSorted = (a) => a.every((v, i) => i === 0 || a[i - 1] <= v);

export const NEEDS_SORTED = 'Needs the values in increasing order. Sort them first, or use linear search.';

export function makeSearch(values, target) {
  const trace = createTrace(1500);
  const stats = { probes: 0 };
  return {
    a: values,
    stats,
    trace,
    /** Read a[i] and compare it with the target: one probe. */
    probe(i) {
      stats.probes++;
      return values[i];
    },
    step(s) {
      trace.push({ ...s, vars: { target, probes: stats.probes, ...s.vars } });
    },
    result(index, line, note) {
      const done = index >= 0 ? [index] : [];
      return {
        index,
        summary: { 'Found at': index >= 0 ? index : 'not found', Probes: stats.probes },
        stats,
        trace: trace.finish({ line, done, marks: index >= 0 ? { [index]: 'found' } : {}, note, vars: { target, probes: stats.probes } }),
      };
    },
  };
}
