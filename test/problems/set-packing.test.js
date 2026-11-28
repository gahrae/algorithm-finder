// Every number quoted in the Set Packing page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/set-packing/index.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const size = (algo, preset) => run(algo, preset).chosen.length;
const names = (algo, preset) => {
  const input = pm.presets.find((p) => p.id === preset).input();
  return run(algo, preset).chosen.map((i) => input.rows[i].name);
};

describe('Set Packing claims', () => {
  it('meetings: smallest-first packs 3 (the optimum) with 12 element checks', () => {
    expect(size('smallest-first', 'meetings')).toBe(3);
    expect(run('smallest-first', 'meetings').summary['Element checks']).toBe(12);
    expect(size('exact', 'meetings')).toBe(3);
  });
  it('small blocker: smallest-first takes A and packs 1; fewest-conflicts takes B and C', () => {
    expect(names('smallest-first', 'small-blocks')).toEqual(['A']);
    expect(names('fewest-conflicts', 'small-blocks')).toEqual(['B', 'C']);
    expect(size('exact', 'small-blocks')).toBe(2);
  });
  it('conflict trap: fewest-conflicts 2, smallest-first and exact 3 (39 nodes)', () => {
    expect(size('fewest-conflicts', 'conflict-trap')).toBe(2);
    expect(size('smallest-first', 'conflict-trap')).toBe(3);
    expect(size('exact', 'conflict-trap')).toBe(3);
    expect(run('exact', 'conflict-trap').summary['Search nodes']).toBe(39);
  });
  it('random-24: all triples; smallest-first 5 (48 checks), fewest-conflicts 7 (276 pair checks), exact 7 (11,872 nodes)', () => {
    const input = pm.presets.find((p) => p.id === 'random-24').input();
    expect(input.rows.every((r) => r.elements.length === 3)).toBe(true);
    expect(run('smallest-first', 'random-24').summary).toEqual({ 'Sets packed': 5, 'Element checks': 48 });
    expect(run('fewest-conflicts', 'random-24').summary).toEqual({ 'Sets packed': 7, 'Pair checks': 276 });
    expect(run('exact', 'random-24').summary).toEqual({ 'Sets packed': 7, 'Search nodes': 11872 });
  });
  it('too many: exact refuses 36 sets', () => {
    expect(pm.presets.find((p) => p.id === 'too-many').input().rows.length).toBe(36);
    expect(run('exact', 'too-many').error).toMatch(/30 sets/);
  });
  it('matching: 8 pairs, exact explores 63 nodes', () => {
    const input = pm.presets.find((p) => p.id === 'matching').input();
    expect(input.rows.length).toBe(8);
    expect(input.rows.every((r) => r.elements.length === 2)).toBe(true);
    expect(run('exact', 'matching').summary['Search nodes']).toBe(63);
  });
});
