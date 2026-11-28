// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared bookkeeping for the permutation generators: the size limit, the
// list of permutations produced, swap counts and trace steps.
import { createTrace } from '../../lib/trace.js';

export const MAX_N = 8;

export const tooBig = (n) =>
  !Number.isInteger(n) || n < 0
    ? 'n must be a whole number, 0 or more.'
    : n > MAX_N
      ? `n = ${n} would give ${factorial(n).toLocaleString('en-US')} permutations. This page lists at most ${MAX_N}! = ${factorial(MAX_N).toLocaleString('en-US')}.`
      : null;

export function factorial(n) {
  let f = 1;
  for (let i = 2; i <= n; i++) f *= i;
  return f;
}

export function makeGen(n) {
  const a = Array.from({ length: n }, (_, i) => i + 1);
  const perms = [];
  const trace = createTrace(1500);
  const stats = { swaps: 0, comparisons: 0 };
  return {
    a,
    perms,
    stats,
    trace,
    swap(i, j) {
      stats.swaps++;
      [a[i], a[j]] = [a[j], a[i]];
    },
    /** Record the current arrangement as the next permutation. */
    output() {
      perms.push([...a]);
    },
    /** A step showing the arrangement; `hot` positions just changed, `label` maps a position to its box text. */
    step({ line, hot = [], accent = [], label, note, vars = {} }) {
      const h = new Set(hot);
      const acc = new Set(accent);
      trace.push({
        line,
        value: a.length ? a.join(' ') : '( )',
        items: a.map((v, i) => ({ text: label ? label(i) : v, cls: h.has(i) ? 'hot' : acc.has(i) ? 'accent' : undefined })),
        caption: `Permutation ${perms.length} of ${factorial(n)}`,
        note,
        vars: { swaps: stats.swaps, ...vars },
      });
    },
    result(line, note, extra = {}) {
      return {
        perms,
        count: perms.length,
        summary: { Permutations: perms.length, Swaps: stats.swaps, ...extra },
        stats,
        trace: trace.finish({ line, value: `${perms.length} permutations`, caption: `n! = ${factorial(n).toLocaleString('en-US')}`, note, vars: { swaps: stats.swaps } }),
      };
    },
  };
}
