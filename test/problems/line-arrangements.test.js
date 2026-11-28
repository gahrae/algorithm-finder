// Every number quoted in the line arrangements page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/line-arrangements/index.js';
import { reference, simpleCounts } from '../../src/problems/line-arrangements/lines.js';

const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(input(preset));
const counts = (r) => [r.vertices, r.edges, r.faces];

describe('line arrangements claims', () => {
  it('all three algorithms agree with the exact reference on every preset', () => {
    for (const p of pm.presets) {
      const ref = reference(input(p.id));
      for (const a of pm.algorithms) expect(counts(a.solve(input(p.id)))).toEqual(counts(ref));
    }
  });
  it('three lines: 3, 9, 7, and the faces grow 1, 2, 4, 7', () => {
    expect(counts(run('incremental', 'three-lines'))).toEqual([3, 9, 7]);
    const fs = run('incremental', 'three-lines').trace.steps.filter((s) => s.line === 5).map((s) => s.vars.F);
    expect(fs).toEqual([2, 4, 7]);
  });
  it('general position: 6 lines give 15, 36, 22, the simple-arrangement maximums', () => {
    expect(counts(run('face-splitting', 'general-6'))).toEqual([15, 36, 22]);
    expect(simpleCounts(6)).toEqual({ vertices: 15, edges: 36, faces: 22 });
    expect(run('face-splitting', 'general-6').cells.length).toBe(22);
  });
  it('grid: 16 cells', () => {
    expect(run('face-splitting', 'grid').faces).toBe(16);
  });
  it('star: 6 vertices and 16 faces; one vertex has 5 lines; lines through the centre add 2 faces each', () => {
    expect(counts(run('brute-force', 'star'))).toEqual([6, 21, 16]);
    expect(reference(input('star')).multi).toBe(1);
    const fs = run('incremental', 'star').trace.steps.filter((s) => s.line === 5).map((s) => s.vars.F);
    expect(fs.slice(0, 5)).toEqual([2, 4, 6, 8, 10]);
  });
  it('12 random lines: 66 vertices, 79 faces, 298 cell tests', () => {
    expect(run('brute-force', 'random-12').vertices).toBe(66);
    expect(run('brute-force', 'random-12').faces).toBe(79);
    expect(run('face-splitting', 'random-12').summary['Cell tests']).toBe(298);
  });
  it('30 random lines: 435 pair tests for both counting methods, 4,525 cell tests for face splitting', () => {
    expect(run('brute-force', 'random-30').summary['Pair tests']).toBe(435);
    expect(run('incremental', 'random-30').summary['Pair tests']).toBe(435);
    expect(run('face-splitting', 'random-30').summary['Cell tests']).toBe(4525);
  });
  it('V - E + F = 1 everywhere', () => {
    for (const p of pm.presets) for (const a of pm.algorithms) {
      const r = a.solve(input(p.id));
      expect(r.vertices - r.edges + r.faces).toBe(1);
    }
  });
});
