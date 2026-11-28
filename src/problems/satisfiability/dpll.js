// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { parse, view, clauseValue, litText, makeTrace, answerText, complete } from './cnf.js';

export const meta = { id: 'dpll', name: 'DPLL (backtracking with unit propagation)' };

export const pseudocode = [
  'DPLL(assignment):',
  '    while some clause has all literals false except one unset literal ℓ: set ℓ true',
  '    if some clause has all literals false: return unsatisfiable (backtrack)',
  '    if every clause has a true literal: return satisfiable',
  '    pick an unset variable x',
  '    return DPLL(assignment + x true) or DPLL(assignment + x false)',
];

export const MAX_VARS = 200;

/** Backtracking search over partial assignments, forcing unit clauses as it goes. */
export function solve(input) {
  const { clauses, n } = parse(input);
  if (n > MAX_VARS) return { error: `Limited to ${MAX_VARS} variables here.` };
  const trace = makeTrace();
  const stats = { decisions: 0, propagations: 0, conflicts: 0 };
  const vars = () => ({ decisions: stats.decisions, propagations: stats.propagations, conflicts: stats.conflicts });

  function search(assign, depth) {
    // Unit propagation.
    for (let changed = true; changed; ) {
      changed = false;
      for (let i = 0; i < clauses.length; i++) {
        const c = clauses[i];
        const v = clauseValue(c, assign);
        if (v === false) {
          stats.conflicts++;
          trace.push(() => view(clauses, assign, n, { line: 3, hot: [i], note: `Clause ${i + 1} is false: back up.`, vars: { depth, ...vars() } }));
          return null;
        }
        if (v === undefined) {
          const open = c.filter((l) => assign[Math.abs(l)] === undefined);
          if (open.length === 1) {
            const l = open[0];
            assign[Math.abs(l)] = l > 0;
            stats.propagations++;
            changed = true;
            trace.push(() => view(clauses, assign, n, { line: 2, hot: [i], flip: [Math.abs(l)], note: `Clause ${i + 1} has one unset literal left, so ${litText(l)} must be true.`, vars: { depth, ...vars() } }));
          }
        }
      }
    }
    if (clauses.every((c) => clauseValue(c, assign) === true)) {
      trace.push(() => view(clauses, assign, n, { line: 4, note: 'Every clause is satisfied.', vars: { depth, ...vars() } }));
      return assign;
    }
    // Branch on the lowest-numbered unset variable that appears in an open clause.
    let x = 0;
    for (const c of clauses) {
      if (clauseValue(c, assign) !== undefined) continue;
      for (const l of c) if (assign[Math.abs(l)] === undefined && (x === 0 || Math.abs(l) < x)) x = Math.abs(l);
    }
    for (const value of [true, false]) {
      stats.decisions++;
      const next = [...assign];
      next[x] = value;
      trace.push(() => view(clauses, next, n, { line: 5, flip: [x], note: `Decision ${stats.decisions}: try x${x} = ${value ? 'true' : 'false'}.`, vars: { depth, ...vars() } }));
      const found = search(next, depth + 1);
      if (found) return found;
    }
    return null;
  }

  const found = search([undefined], 0);
  const summary = { Answer: answerText(Boolean(found)), Decisions: stats.decisions, 'Unit propagations': stats.propagations, Conflicts: stats.conflicts };
  if (found) {
    const assignment = complete(found, n);
    return { satisfiable: true, assignment, summary, stats, trace: trace.finish(view(clauses, assignment, n, { line: 4, note: `Satisfiable, after ${stats.decisions} decisions.`, vars: vars() })) };
  }
  return { satisfiable: false, assignment: null, summary, stats, trace: trace.finish(view(clauses, [], n, { line: 3, note: `Every branch ends in a false clause, so the formula is unsatisfiable (${stats.decisions} decisions).`, vars: vars() })) };
}
