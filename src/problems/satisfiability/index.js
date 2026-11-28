// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The satisfiability page's code: a formula in conjunctive normal form, one
// clause per row, written as DIMACS-style numbers (3 = x3, -3 = not x3).
import * as bruteForce from './brute-force.js';
import * as dpll from './dpll.js';
import * as walksat from './walksat.js';
import * as twoSat from './two-sat.js';
import { parse, satisfies } from './cnf.js';
import { random3Sat } from './presets.js';

export const algorithms = [bruteForce, dpll, walksat, twoSat];

export { presets } from './presets.js';

export const kind = 'records';
export const defaults = ['brute-force', 'dpll'];

let seed = 5;
export const options = {
  columns: [{ key: 'clause', label: 'Clause as numbers (1 -2 3 means x1 or not x2 or x3)', type: 'list' }],
  params: [{ key: 'seed', label: 'WalkSAT seed', type: 'number', min: 0 }],
  maxRows: 200,
  generators: [
    ['Random 3-SAT, 12 variables', () => ({ rows: random3Sat(12, 50, seed++), seed: 1 })],
    ['Random 3-SAT, 30 variables', () => ({ rows: random3Sat(30, 120, seed++), seed: 1 })],
  ],
  validate: (input) => (input.rows.some((r) => r.clause.some((x) => !Number.isInteger(x))) ? 'Literals must be whole numbers.' : null),
  hint: 'One clause per line, as numbers: 2 means x2 and -2 means not x2. A clause is true when at least one of its literals is. Green clauses are true, pink ones are false, and the darker row is the clause being looked at.',
};

export const edgeCases = () => [
  { name: 'no clauses', input: { rows: [], seed: 1 } },
  { name: 'one literal', input: { rows: [{ clause: [1] }], seed: 1 } },
  { name: 'x and not x', input: { rows: [{ clause: [1] }, { clause: [-1] }], seed: 1 } },
  { name: 'empty clause', input: { rows: [{ clause: [0] }], seed: 1 } },
  { name: 'repeated literal', input: { rows: [{ clause: [2, 2] }, { clause: [-2, 1] }], seed: 1 } },
];

/** The true answer, from DPLL (exact for every input size used here). */
export function truth(input) {
  return dpll.solve(input).satisfiable;
}

/** A "satisfiable" answer must come with an assignment that works; an "unsatisfiable" one must be right. */
export function validate(input, res) {
  const { clauses } = parse(input);
  if (res.satisfiable === true) {
    if (!Array.isArray(res.assignment)) return 'satisfiable, but no assignment given';
    if (!satisfies(clauses, res.assignment)) return 'the assignment leaves a clause false';
    return null;
  }
  if (res.satisfiable === false) return truth(input) === false ? null : 'said unsatisfiable, but the formula can be satisfied';
  if (res.satisfiable === null) return null; // local search may give up
  return 'no answer';
}

export function check(input, res) {
  const bad = validate(input, res);
  if (bad) return { ok: false, text: bad };
  if (res.satisfiable === true) return { ok: true, text: 'Assignment checked' };
  if (res.satisfiable === false) return { ok: true, text: 'Unsatisfiable (confirmed)' };
  return { ok: false, text: truth(input) ? 'Gave up, but it is satisfiable' : 'Gave up (it is unsatisfiable)' };
}

export function resultsNote(input) {
  const { clauses, n } = parse(input);
  return `${n} variable${n === 1 ? '' : 's'}, ${clauses.length} clause${clauses.length === 1 ? '' : 's'}. Trying every assignment would mean up to 2^${n} = ${(2 ** n).toLocaleString()} tries.`;
}
