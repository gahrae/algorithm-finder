// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared parts of the partition algorithms: size limits, the read and
// write counters used to compare the generators, and trace steps.
import { createTrace } from '../../lib/trace.js';

/** Generators list every partition, so n stays small; p(30) = 5,604. */
export const MAX_LIST = 30;
/** Counters only add numbers; p(200) is about 4 × 10¹² and still exact as a JavaScript number. */
export const MAX_COUNT = 200;

export function badN(n, max) {
  if (!Number.isInteger(n) || n < 0) return 'n must be a whole number, 0 or more.';
  if (n > max) return max === MAX_LIST ? `Listing every partition is limited to n ≤ ${MAX_LIST} here (p(${MAX_LIST}) = 5,604). The counting methods go up to n = ${MAX_COUNT}.` : `Counting is limited to n ≤ ${MAX_COUNT} so the answer stays exact.`;
  return null;
}

/** p(n) by the table method; used for captions and to check answers. */
export function partitionCount(n) {
  const P = new Array(n + 1).fill(0);
  P[0] = 1;
  for (let k = 1; k <= n; k++) for (let m = k; m <= n; m++) P[m] += P[m - k];
  return P[n];
}

/** Bookkeeping for the generators: reads and writes of the parts array, in the style of Kelleher and O'Sullivan. */
export function makeGen(n) {
  const trace = createTrace(1500);
  const stats = { reads: 0, writes: 0 };
  const partitions = [];
  const total = partitionCount(n);
  return {
    stats,
    partitions,
    trace,
    visit(parts, { line, hot = [], note }) {
      partitions.push([...parts]);
      const h = new Set(hot);
      trace.push({
        line,
        value: parts.length ? parts.join(' + ') : '(empty sum)',
        items: parts.map((v, i) => ({ text: v, cls: h.has(i) ? 'hot' : undefined })),
        caption: `Partition ${partitions.length} of p(${n}) = ${total.toLocaleString('en-US')}`,
        note,
        vars: { reads: stats.reads, writes: stats.writes },
      });
    },
    result(line, note) {
      return {
        partitions,
        count: partitions.length,
        summary: { Partitions: partitions.length, Reads: stats.reads, Writes: stats.writes },
        stats,
        trace: trace.finish({ line, value: `p(${n}) = ${partitions.length.toLocaleString('en-US')}`, note, vars: { reads: stats.reads, writes: stats.writes } }),
      };
    },
  };
}
