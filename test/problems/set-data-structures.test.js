// Every number quoted in the Set data structures (union-find) page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/set-data-structures/index.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input()).summary;
const acc = (algo, preset) => run(algo, preset)['Array accesses'];

describe('Set data structures claims', () => {
  it('many finds (8 unions, 50 finds on 12): quick-find 238, quick-union 590 with a tree of height 5, weighted 286', () => {
    const rows = pm.presets.find((p) => p.id === 'many-finds').input().rows;
    expect(rows.filter((r) => r.op.startsWith('find'))).toHaveLength(50);
    expect(acc('quick-find', 'many-finds')).toBe(238);
    expect(run('quick-union', 'many-finds')).toMatchObject({ 'Array accesses': 590, 'Tallest tree': 5 });
    expect(acc('weighted-quick-union', 'many-finds')).toBe(286);
  });
  it('40 elements merged: quick-find 1,677, quick-union and weighted 189', () => {
    expect(acc('quick-find', 'many-unions')).toBe(1677);
    expect(acc('quick-union', 'many-unions')).toBe(189);
    expect(acc('weighted-quick-union', 'many-unions')).toBe(189);
  });
  it('chain: quick-union height 15 and 367; weighted height 1 and 89', () => {
    expect(run('quick-union', 'chain')).toMatchObject({ 'Array accesses': 367, 'Tallest tree': 15 });
    expect(run('weighted-quick-union', 'chain')).toMatchObject({ 'Array accesses': 89, 'Tallest tree': 1 });
  });
  it('random (50 ops on 30): weighted 265, quick-union 445, quick-find 971, path compression 314', () => {
    expect(acc('weighted-quick-union', 'random')).toBe(265);
    expect(acc('quick-union', 'random')).toBe(445);
    expect(acc('quick-find', 'random')).toBe(971);
    expect(acc('path-compression', 'random')).toBe(314);
  });
  it('deep finds: weighted height 5 (= lg 32) and 595; path compression height 2 and 535', () => {
    expect(run('weighted-quick-union', 'deep-finds')).toMatchObject({ 'Array accesses': 595, 'Tallest tree': 5 });
    expect(run('path-compression', 'deep-finds')).toMatchObject({ 'Array accesses': 535, 'Tallest tree': 2 });
  });
  it('weighted quick-union never builds a tree taller than lg n', () => {
    for (const p of pm.presets) {
      const n = p.input().n;
      expect(run('weighted-quick-union', p.id)['Tallest tree']).toBeLessThanOrEqual(Math.log2(n));
    }
  });
});
