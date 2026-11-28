// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared bookkeeping for the sorting algorithms: counts comparisons and
// moves, and records trace steps with the array as it is at that moment.
import { createTrace } from '../../lib/trace.js';

export function makeCounter(values, limit = 2500) {
  const a = [...values];
  const trace = createTrace(limit);
  const stats = { comparisons: 0, moves: 0 };
  return {
    a,
    stats,
    trace,
    /** a[i] < a[j]? counted. */
    less(i, j) {
      stats.comparisons++;
      return a[i] < a[j];
    },
    /** Compare two values (not positions), counted. */
    lessValue(x, y) {
      stats.comparisons++;
      return x < y;
    },
    swap(i, j) {
      stats.moves += 2;
      [a[i], a[j]] = [a[j], a[i]];
    },
    set(i, v) {
      stats.moves++;
      a[i] = v;
    },
    step(s) {
      trace.push({ array: [...a], ...s, vars: { comparisons: stats.comparisons, moves: stats.moves, ...s.vars } });
    },
    finish(line, note) {
      return trace.finish({ array: [...a], done: a.map((_, i) => i), line, note, vars: { comparisons: stats.comparisons, moves: stats.moves } });
    },
    result(line, note) {
      return { sorted: a, summary: { Comparisons: stats.comparisons, Moves: stats.moves }, stats, trace: this.finish(line, note) };
    },
  };
}
