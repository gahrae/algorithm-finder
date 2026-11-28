// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for the interval scheduling algorithms: job order, overlap
// test, the timeline drawing and the result object.
import { createTrace } from '../../lib/trace.js';

/** Jobs as [start, end) intervals: two jobs clash only if they share time. */
export const overlaps = (a, b) => a.start < b.end && b.start < a.end;

export const weightOf = (r) => (Number.isFinite(r.weight) ? r.weight : 1);

/** Indices 0..n-1 sorted by key, ties broken by input order. */
export function orderBy(rows, key) {
  return rows.map((_, i) => i).sort((i, j) => key(rows[i]) - key(rows[j]) || i - j);
}

/**
 * Timeline step: one lane per job in processing order.
 * state: { i: 'good' (kept) | 'hot' (being considered) | 'muted' (skipped) }; others are pending
 */
export function timeline(rows, order, state) {
  // The shared drawing spans 0 to the latest end over about 520 pixels; shorten
  // names that would not fit inside their bar (about 6 pixels a character).
  const span = Math.max(1, ...rows.map((r) => r.end)) - Math.min(0, ...rows.map((r) => r.start));
  const fit = (r) => {
    const chars = Math.floor(((r.end - r.start) / span) * 520 / 6);
    const name = String(r.name);
    return name.length <= chars ? name : chars >= 2 ? `${name.slice(0, chars - 1)}…` : '';
  };
  return {
    lanes: order,
    bars: order.map((i) => ({ lane: i, start: rows[i].start, end: rows[i].end, label: fit(rows[i]), cls: state[i] ?? 'accent' })),
  };
}

export function makeRun(rows, order) {
  const trace = createTrace(1500);
  const state = {};
  return {
    trace,
    state,
    step(s) {
      trace.push({ timeline: timeline(rows, order, state), hideTable: true, ...s });
    },
    result(chosen, line, note, extra = {}) {
      const sorted = [...chosen].sort((a, b) => rows[a].start - rows[b].start || a - b);
      const weight = sorted.reduce((t, i) => t + weightOf(rows[i]), 0);
      for (const i of order) state[i] = sorted.includes(i) ? 'good' : 'muted';
      return {
        chosen: sorted,
        weight,
        summary: { 'Jobs chosen': sorted.length, 'Total weight': weight, ...extra },
        trace: trace.finish({ timeline: timeline(rows, order, state), hideTable: true, line, note, list: sorted.map((i) => ({ text: rows[i].name, cls: 'good' })), listTitle: 'Chosen' }),
      };
    },
  };
}

/**
 * The greedy pattern shared by three rules: scan the jobs in the given
 * order and keep each one that does not clash with a job already kept.
 */
export function greedy(rows, order, describe) {
  const run = makeRun(rows, order);
  const chosen = [];
  for (const i of order) {
    const r = rows[i];
    const clash = chosen.find((j) => overlaps(rows[j], r));
    run.state[i] = 'hot';
    run.step({ line: 2, note: `Next by ${describe}: ${r.name} (${r.start} to ${r.end}).`, vars: { kept: chosen.length } });
    if (clash === undefined) {
      chosen.push(i);
      run.state[i] = 'good';
      run.step({ line: 4, note: `${r.name} fits, so keep it.`, vars: { kept: chosen.length } });
    } else {
      run.state[i] = 'muted';
      run.step({ line: 3, note: `${r.name} clashes with ${rows[clash].name}, so skip it.`, vars: { kept: chosen.length } });
    }
  }
  return run.result(chosen, 5, `Kept ${chosen.length} job${chosen.length === 1 ? '' : 's'}.`);
}
