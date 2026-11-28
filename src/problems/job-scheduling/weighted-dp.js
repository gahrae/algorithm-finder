// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { orderBy, makeRun, weightOf } from './common.js';

export const meta = { id: 'weighted-dp', name: 'Weighted interval scheduling (dynamic programming)' };

export const pseudocode = [
  'sort the jobs by finish time: 1 … n',
  'for each j: p(j) ← how many jobs finish by the time j starts',
  'best(0) ← 0',
  'for j ← 1 to n: best(j) ← max(best(j − 1), w(j) + best(p(j)))',
  'walk back from n: take j when w(j) + best(p(j)) ≥ best(j − 1), then jump to p(j)',
  'return the taken jobs',
];

/** Largest total weight of non-overlapping jobs, by a table over jobs sorted by finish. */
export function solve({ rows = [] }) {
  const order = orderBy(rows, (r) => r.end);
  const run = makeRun(rows, order);
  const n = order.length;
  const job = (j) => rows[order[j - 1]]; // 1-based position in finish order
  // p[j]: number of jobs (in finish order) that end no later than job j starts.
  const p = [0];
  for (let j = 1; j <= n; j++) {
    let lo = 0;
    let hi = j - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (job(mid).end <= job(j).start) lo = mid;
      else hi = mid - 1;
    }
    p.push(lo);
  }
  run.step({ line: 2, note: 'For each job, find the last job that finishes before it starts.', table: table(rows, order, p, []) });
  const best = [0];
  for (let j = 1; j <= n; j++) {
    const take = weightOf(job(j)) + best[p[j]];
    best.push(Math.max(best[j - 1], take));
    run.state[order[j - 1]] = 'hot';
    run.step({
      line: 4,
      note: take > best[j - 1] ? `${job(j).name}: taking it gives ${weightOf(job(j))} + ${best[p[j]]} = ${take}, better than ${best[j - 1]} without it.` : `${job(j).name}: taking it gives ${take}, no better than ${best[j - 1]} without it.`,
      table: table(rows, order, p, best),
      vars: { j, 'best(j)': best[j] },
    });
    run.state[order[j - 1]] = 'accent';
  }
  const chosen = [];
  for (let j = n; j > 0; ) {
    if (weightOf(job(j)) + best[p[j]] >= best[j - 1]) {
      chosen.push(order[j - 1]);
      run.state[order[j - 1]] = 'good';
      run.step({ line: 5, note: `Take ${job(j).name}, then continue from job ${p[j]}.`, table: table(rows, order, p, best) });
      j = p[j];
    } else {
      run.state[order[j - 1]] = 'muted';
      j--;
    }
  }
  return run.result(chosen, 6, `Best total weight ${best[n]}.`);
}

function table(rows, order, p, best) {
  return {
    title: 'Jobs in finish order',
    cols: ['job', 'w', 'p(j)', 'best(j)'],
    rows: order.map((_, k) => k + 1),
    cells: order.map((i, k) => [rows[i].name, weightOf(rows[i]), p[k + 1], best[k + 1] ?? '']),
  };
}
