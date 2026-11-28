// Every number quoted in the Linear Programming page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/linear-programming/index.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const pivots = (algo, preset) => run(algo, preset).summary.Pivots;
const near = (p, x, y) => {
  expect(p.x).toBeCloseTo(x, 6);
  expect(p.y).toBeCloseTo(y, 6);
};

describe('linear programming claims', () => {
  it('product mix: 8 crossing points, 5 corners, optimum (2, 6) worth 36', () => {
    const r = run('vertex-enumeration', 'factory');
    expect(r.summary).toMatchObject({ 'Points checked': 8, 'Feasible corners': 5 });
    near(r.point, 2, 6);
    expect(r.value).toBeCloseTo(36, 9);
  });
  it('product mix: Dantzig 2 pivots via (0, 6); Bland 3', () => {
    const r = run('simplex', 'factory');
    expect(r.summary.Pivots).toBe(2);
    const path = r.trace.steps.at(-1).path;
    near(path[0], 0, 0);
    near(path[1], 0, 6);
    near(path[2], 2, 6);
    expect(pivots('simplex-bland', 'factory')).toBe(3);
  });
  it('16 constraints, objective mostly y: 153 points and 18 corners; Dantzig 2 pivots, Bland 16', () => {
    expect(run('vertex-enumeration', 'many-sides').summary).toMatchObject({ 'Points checked': 153, 'Feasible corners': 18 });
    expect(pivots('simplex', 'many-sides')).toBe(2);
    expect(pivots('simplex-bland', 'many-sides')).toBe(16);
  });
  it('16 constraints, objective x + y: 9 pivots for both rules', () => {
    expect(pivots('simplex', 'many-sides-diagonal')).toBe(9);
    expect(pivots('simplex-bland', 'many-sides-diagonal')).toBe(9);
  });
  it('origin outside: simplex refuses, corners give (3, 1)', () => {
    expect(run('simplex', 'origin-outside').error).toBeTruthy();
    near(run('vertex-enumeration', 'origin-outside').point, 3, 1);
  });
  it('infeasible: none of 6 crossing points fits', () => {
    const r = run('vertex-enumeration', 'infeasible');
    expect(r.status).toBe('infeasible');
    expect(r.summary['Points checked']).toBe(6);
  });
  it('unbounded: both methods say so', () => {
    expect(run('vertex-enumeration', 'unbounded').status).toBe('unbounded');
    expect(run('simplex', 'unbounded').status).toBe('unbounded');
  });
  it('degenerate corner (2, 2): Bland stops after 2 pivots', () => {
    const r = run('simplex-bland', 'degenerate');
    expect(r.summary.Pivots).toBe(2);
    near(r.point, 2, 2);
  });
});
