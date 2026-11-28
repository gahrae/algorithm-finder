// Every number quoted in the satisfiability page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/satisfiability/index.js';
import { parse, satisfies } from '../../src/problems/satisfiability/cnf.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const sum = (algo, preset) => run(algo, preset).summary;

describe('satisfiability claims', () => {
  it('small: brute force succeeds on try 9 of 32', () => {
    expect(sum('brute-force', 'small')).toEqual({ Answer: 'satisfiable', 'Assignments tried': 9 });
    expect(parse(pm.presets[0].input()).n).toBe(5);
  });
  it('chain: brute force 65,536 tries; DPLL 0 decisions and 16 propagations; WalkSAT gives up after 1,600 flips', () => {
    expect(sum('brute-force', 'chain')['Assignments tried']).toBe(65536);
    expect(sum('dpll', 'chain')).toMatchObject({ Answer: 'satisfiable', Decisions: 0, 'Unit propagations': 16 });
    expect(sum('walksat', 'chain')).toEqual({ Answer: 'gave up', Flips: 1600 });
  });
  it('pigeonhole: 12 variables, brute force tries 4,096 and says no; DPLL says no; WalkSAT gives up after 1,200; 2-SAT refuses', () => {
    expect(parse(pm.presets.find((p) => p.id === 'pigeonhole').input()).n).toBe(12);
    expect(sum('brute-force', 'pigeonhole')).toEqual({ Answer: 'unsatisfiable', 'Assignments tried': 4096 });
    expect(run('dpll', 'pigeonhole').satisfiable).toBe(false);
    expect(sum('walksat', 'pigeonhole')).toEqual({ Answer: 'gave up', Flips: 1200 });
    expect(run('two-sat', 'pigeonhole').error).toBeTruthy();
  });
  it('random-40: brute force refuses; DPLL 601 decisions, 298 conflicts; WalkSAT 37 flips', () => {
    expect(run('brute-force', 'random-40').error).toBeTruthy();
    expect(sum('dpll', 'random-40')).toMatchObject({ Answer: 'satisfiable', Decisions: 601, Conflicts: 298 });
    expect(sum('walksat', 'random-40')).toEqual({ Answer: 'satisfiable', Flips: 37 });
  });
  it('random-40-unsat: DPLL proves no after 606 decisions; WalkSAT gives up after 4,000 flips', () => {
    expect(sum('dpll', 'random-40-unsat')).toMatchObject({ Answer: 'unsatisfiable', Decisions: 606 });
    expect(sum('walksat', 'random-40-unsat')).toEqual({ Answer: 'gave up', Flips: 4000 });
  });
  it('map labels: 11 clauses, 22 implication edges; WalkSAT 18 flips; DPLL agrees', () => {
    expect(pm.presets.find((p) => p.id === 'map-labels').input().rows.length).toBe(11);
    expect(sum('two-sat', 'map-labels')).toEqual({ Answer: 'satisfiable', 'Implication edges': 22 });
    expect(sum('walksat', 'map-labels')).toEqual({ Answer: 'satisfiable', Flips: 18 });
    expect(run('dpll', 'map-labels').satisfiable).toBe(true);
  });
  it('unsat 2-SAT: 8 edges, x1 and not x1 in one component', () => {
    const r = run('two-sat', 'unsat-2sat');
    expect(r.summary).toEqual({ Answer: 'unsatisfiable', 'Implication edges': 8 });
    expect(r.trace.steps.at(-1).note).toMatch(/^x1 and ¬x1/);
  });
  it('all exact methods agree with brute force on random small formulas', () => {
    for (let s = 1; s <= 40; s++) {
      const input = pm.options.generators[0][1]();
      const truth = pm.algorithms[0].solve(input).satisfiable;
      const d = pm.algorithms[1].solve(input);
      expect(d.satisfiable).toBe(truth);
      if (truth) expect(satisfies(parse(input).clauses, d.assignment)).toBe(true);
    }
    // 2-SAT on random 2-CNF formulas
    let seed = 99;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    for (let k = 0; k < 60; k++) {
      const rows = Array.from({ length: 10 }, () => ({ clause: [1 + Math.floor(rnd() * 6), 1 + Math.floor(rnd() * 6)].map((v) => (rnd() < 0.5 ? v : -v)) }));
      const truth = pm.algorithms[0].solve({ rows }).satisfiable;
      const t = pm.algorithms[3].solve({ rows });
      expect(t.satisfiable).toBe(truth);
      if (truth) expect(satisfies(parse({ rows }).clauses, t.assignment)).toBe(true);
    }
  });
});
