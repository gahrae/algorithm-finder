// Every number quoted in the optimization page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/optimization/index.js';

const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(input(preset));
const s = (algo, preset) => run(algo, preset).summary;
const at = (algo, preset) => pm.check(input(preset), run(algo, preset)).ok;

describe('optimization claims', () => {
  it('round bowl: gradient descent in 1 step (3 f, 2 gradients); Nelder–Mead 137 evaluations', () => {
    expect(s('gradient-descent', 'bowl')).toMatchObject({ Iterations: 1, 'Function evaluations': 3, 'Gradient evaluations': 2 });
    expect(at('gradient-descent', 'bowl')).toBe(true);
    expect(s('nelder-mead', 'bowl')['Function evaluations']).toBe(137);
  });
  it('narrow bowl: gradient descent 158 steps and 901 evaluations; Newton 1 step; coordinate search 2 rounds, 192 evaluations', () => {
    expect(s('gradient-descent', 'valley')).toMatchObject({ Iterations: 158, 'Function evaluations': 901 });
    expect(s('newton', 'valley').Iterations).toBe(1);
    expect(at('newton', 'valley')).toBe(true);
    expect(s('coordinate-golden', 'valley')).toMatchObject({ Iterations: 2, 'Function evaluations': 192 });
    expect(at('coordinate-golden', 'valley')).toBe(true);
  });
  it('Rosenbrock, 200 steps: gradient descent at (0.83, 0.68), f = 0.030, 1,868 evaluations; Newton 7 steps, 8 evaluations; Nelder–Mead 210; coordinate 0.072 after 17,607', () => {
    const g = run('gradient-descent', 'rosenbrock');
    expect(g.x).toBeCloseTo(0.83, 2);
    expect(g.y).toBeCloseTo(0.68, 2);
    expect(g.f).toBeCloseTo(0.030, 3);
    expect(g.summary['Function evaluations']).toBe(1868);
    expect(s('newton', 'rosenbrock')).toMatchObject({ Iterations: 7, 'Function evaluations': 8 });
    expect(at('newton', 'rosenbrock')).toBe(true);
    expect(s('nelder-mead', 'rosenbrock')['Function evaluations']).toBe(210);
    expect(at('nelder-mead', 'rosenbrock')).toBe(true);
    const c = run('coordinate-golden', 'rosenbrock');
    expect(c.f).toBeCloseTo(0.072, 3);
    expect(c.summary['Function evaluations']).toBe(17607);
  });
  it('Rosenbrock, 2,000 steps: gradient descent reaches (1, 1) after 1,505 steps and 13,450 evaluations', () => {
    expect(s('gradient-descent', 'rosenbrock-long')).toMatchObject({ Iterations: 1505, 'Function evaluations': 13450 });
    expect(at('gradient-descent', 'rosenbrock-long')).toBe(true);
  });
  it('Himmelblau from (0, 0): gradient descent to (3, 2) in 23 steps; Newton to the local maximum in 5; coordinate search to (3.584, −1.848) with 545', () => {
    const g = run('gradient-descent', 'himmelblau');
    expect(g.summary.Iterations).toBe(23);
    expect([g.x, g.y].map((v) => Math.round(v * 1000) / 1000)).toEqual([3, 2]);
    const n = run('newton', 'himmelblau');
    expect(n.summary.Iterations).toBe(5);
    expect(n.x).toBeCloseTo(-0.270845, 4);
    expect(n.y).toBeCloseTo(-0.923039, 4);
    expect(n.f).toBeCloseTo(181.617, 2);
    const c = run('coordinate-golden', 'himmelblau');
    expect(c.summary['Function evaluations']).toBe(545);
    expect(c.x).toBeCloseTo(3.584, 3);
    expect(c.y).toBeCloseTo(-1.848, 3);
  });
  it('sharp diagonal valley: gradient descent stuck at (0.1, 0.1), f = 0.16; Newton cannot step; Nelder–Mead 177 to (0.5, 0.5); coordinate stuck at (1.7, 1.7), f = 0.48', () => {
    const g = run('gradient-descent', 'kink');
    expect([g.x, g.y, g.f].map((v) => Math.round(v * 100) / 100)).toEqual([0.1, 0.1, 0.16]);
    expect(s('newton', 'kink').Iterations).toBe(0);
    expect(s('nelder-mead', 'kink')['Function evaluations']).toBe(177);
    expect(at('nelder-mead', 'kink')).toBe(true);
    const c = run('coordinate-golden', 'kink');
    expect([c.x, c.y, c.f].map((v) => Math.round(v * 100) / 100)).toEqual([1.7, 1.7, 0.48]);
  });
});
