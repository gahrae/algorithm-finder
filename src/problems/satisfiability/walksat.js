// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { parse, view, clauseValue, makeTrace, answerText } from './cnf.js';
import { mulberry32 } from '../../lib/rng.js';

export const meta = { id: 'walksat', name: 'WalkSAT (random local search)' };

export const pseudocode = [
  'set every variable to a random value',
  'repeat up to the flip limit:',
  '    if every clause is true: return satisfiable',
  '    pick a false clause C at random',
  '    with probability p: flip a random variable of C',
  '    otherwise: flip the variable of C that makes the fewest true clauses false',
  'give up (this does not prove the formula unsatisfiable)',
];

export const NOISE = 0.5;
export const maxFlips = (n) => Math.max(1000, 100 * n);

/** Local search: start from a random assignment and repair one false clause at a time. */
export function solve(input) {
  const { clauses, n } = parse(input);
  const rand = mulberry32(Number.isFinite(input.seed) ? input.seed : 1);
  const trace = makeTrace();
  const assign = [undefined];
  for (let v = 1; v <= n; v++) assign.push(rand() < 0.5);
  trace.push(() => view(clauses, assign, n, { line: 1, note: 'Start from a random assignment.', vars: { flips: 0 } }));
  if (clauses.some((c) => c.length === 0)) {
    return { satisfiable: null, assignment: null, summary: { Answer: answerText(null), Flips: 0 }, trace: trace.finish(view(clauses, assign, n, { line: 7, note: 'An empty clause can never be true, and local search has nothing to flip.', vars: { flips: 0 } })) };
  }
  const limit = maxFlips(n);
  let flips = 0;
  // How many true clauses would become false if v were flipped.
  const breaks = (v) => {
    let b = 0;
    for (const c of clauses) {
      if (!c.some((l) => Math.abs(l) === v)) continue;
      const trueLits = c.filter((l) => assign[Math.abs(l)] === l > 0);
      if (trueLits.length > 0 && trueLits.every((l) => Math.abs(l) === v)) b++;
    }
    return b;
  };
  for (;;) {
    const falseClauses = [];
    clauses.forEach((c, i) => clauseValue(c, assign) === false && falseClauses.push(i));
    if (!falseClauses.length) {
      return { satisfiable: true, assignment: assign, summary: { Answer: answerText(true), Flips: flips }, trace: trace.finish(view(clauses, assign, n, { line: 3, note: `Every clause is true after ${flips} flips.`, vars: { flips } })) };
    }
    if (flips >= limit) break;
    const ci = falseClauses[Math.floor(rand() * falseClauses.length)];
    const c = clauses[ci];
    let v;
    let how;
    if (rand() < NOISE) {
      v = Math.abs(c[Math.floor(rand() * c.length)]);
      how = 'at random';
    } else {
      let best = Infinity;
      for (const l of c) {
        const b = breaks(Math.abs(l));
        if (b < best) {
          best = b;
          v = Math.abs(l);
        }
      }
      how = `as it breaks only ${best} true clause${best === 1 ? '' : 's'}`;
    }
    assign[v] = !assign[v];
    flips++;
    trace.push(() => view(clauses, assign, n, { line: how === 'at random' ? 5 : 6, hot: [ci], flip: [v], note: `Clause ${ci + 1} was false (${falseClauses.length} false in all); flip x${v} ${how}.`, vars: { flips, 'false clauses': falseClauses.length } }));
  }
  return { satisfiable: null, assignment: null, summary: { Answer: answerText(null), Flips: flips }, trace: trace.finish(view(clauses, assign, n, { line: 7, note: `Gave up after ${flips} flips. The formula may still be satisfiable; local search cannot tell.`, vars: { flips } })) };
}
