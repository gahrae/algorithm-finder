// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { parse, view, makeTrace, answerText, clauseValue } from './cnf.js';

export const meta = { id: 'brute-force', name: 'Try every assignment' };

export const pseudocode = [
  'for each of the 2ⁿ ways to set x1 … xn to true or false:',
  '    if every clause has a true literal: return satisfiable, with this assignment',
  'return unsatisfiable',
];

export const MAX_VARS = 16;

/** Count through all assignments in binary order until one satisfies every clause. */
export function solve(input) {
  const { clauses, n } = parse(input);
  if (n > MAX_VARS) return { error: `Trying every assignment is limited to ${MAX_VARS} variables here (2^${MAX_VARS} = ${2 ** MAX_VARS} assignments); this formula has ${n}.` };
  const trace = makeTrace();
  let tried = 0;
  for (let mask = 0; mask < 2 ** n; mask++) {
    const assign = [undefined];
    for (let v = 1; v <= n; v++) assign.push(Boolean(mask & (1 << (v - 1))));
    tried++;
    const failed = clauses.findIndex((c) => clauseValue(c, assign) === false);
    if (failed < 0) {
      return {
        satisfiable: true,
        assignment: assign,
        summary: { Answer: answerText(true), 'Assignments tried': tried },
        trace: trace.finish(view(clauses, assign, n, { line: 2, note: `Assignment ${tried} satisfies every clause.`, vars: { tried } })),
      };
    }
    trace.push(() => view(clauses, assign, n, { line: 2, hot: [failed], note: `Assignment ${tried}: clause ${failed + 1} is false.`, vars: { tried } }));
  }
  return {
    satisfiable: false,
    assignment: null,
    summary: { Answer: answerText(false), 'Assignments tried': tried },
    trace: trace.finish(view(clauses, [], n, { line: 3, note: `All ${tried} assignments fail, so the formula is unsatisfiable.`, vars: { tried } })),
  };
}
