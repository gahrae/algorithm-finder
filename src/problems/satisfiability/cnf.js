// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for the satisfiability algorithms. A formula is a list of
// clauses; a clause is a list of non-zero integers, where 3 means x3 and
// -3 means "not x3" (the DIMACS convention). A 0 in a clause is ignored.
// An assignment is an array indexed 1..n holding true, false or undefined.
import { createTrace } from '../../lib/trace.js';

export function parse(input) {
  const clauses = (input.rows ?? []).map((r) => (r.clause ?? []).filter((x) => x !== 0 && Number.isInteger(x)));
  const n = clauses.reduce((m, c) => Math.max(m, ...c.map(Math.abs)), 0);
  return { clauses, n };
}

/** true if some literal is true, false if all are false, undefined otherwise. */
export function clauseValue(clause, assign) {
  let open = false;
  for (const l of clause) {
    const v = assign[Math.abs(l)];
    if (v === undefined) open = true;
    else if (v === l > 0) return true;
  }
  return open ? undefined : false;
}

export const litText = (l) => (l > 0 ? `x${l}` : `¬x${-l}`);
export const clauseText = (c) => (c.length ? c.map(litText).join(' ∨ ') : '(empty clause)');

/** A trace step showing every clause's status and the assignment. */
export function view(clauses, assign, n, s = {}) {
  const rowClass = {};
  const rowNote = {};
  clauses.forEach((c, i) => {
    const v = clauseValue(c, assign);
    rowClass[i] = s.hot?.includes(i) ? 'hot' : v === true ? 'good' : v === false ? 'bad' : null;
    rowNote[i] = `${clauseText(c)}${v === true ? '  ✓' : v === false ? '  ✗' : ''}`;
  });
  const shown = Math.min(n, 40);
  const step = { rowClass, rowNote, ...s };
  delete step.hot;
  if (n > 0)
    step.table = {
      title: n > 40 ? 'Assignment (first 40 variables)' : 'Assignment',
      cols: Array.from({ length: shown }, (_, i) => `x${i + 1}`),
      cells: [Array.from({ length: shown }, (_, i) => (assign[i + 1] === undefined ? '·' : assign[i + 1] ? 'T' : 'F'))],
      marks: Object.fromEntries((s.flip ?? []).filter((v) => v <= shown).map((v) => [`0,${v - 1}`, 'hot'])),
    };
  delete step.flip;
  return step;
}

export function satisfies(clauses, assign) {
  return clauses.every((c) => clauseValue(c, assign) === true);
}

/** Fill unset variables with false so the answer is a full assignment. */
export function complete(assign, n) {
  const out = [undefined];
  for (let v = 1; v <= n; v++) out.push(assign[v] ?? false);
  return out;
}

export const answerText = (sat) => (sat === true ? 'satisfiable' : sat === false ? 'unsatisfiable' : 'gave up');

/** A trace that only builds a step's drawing while there is room for it. */
export function makeTrace(limit = 1500) {
  const trace = createTrace(limit);
  let skipped = 0;
  return {
    steps: trace.steps,
    push: (make) => {
      if (trace.steps.length < limit) trace.push(make());
      else skipped++;
    },
    finish: (step) => {
      const out = trace.finish(step);
      return { ...out, dropped: out.dropped + skipped };
    },
  };
}
