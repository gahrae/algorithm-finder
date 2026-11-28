// Every number quoted in the Kd-trees page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/kd-trees/index.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input()).summary;

describe('Kd-trees claims', () => {
  it('80 random points: brute force 80; median tree 17 distances after 1,226 build comparisons; inserted tree depth 11, 15 distances, 474 build', () => {
    expect(run('brute-force', 'random-80')['Distances computed']).toBe(80);
    expect(run('kd-tree', 'random-80')).toMatchObject({ 'Distances computed': 17, 'Build steps': 1226 });
    expect(run('kd-tree-inserted', 'random-80')).toMatchObject({ 'Tree depth': 11, 'Distances computed': 15, 'Build steps': 474 });
  });
  it('ring: the kd-tree measures all 30, like brute force', () => {
    expect(run('kd-tree', 'circle')['Distances computed']).toBe(30);
    expect(run('brute-force', 'circle')['Distances computed']).toBe(30);
    expect(pm.presets.find((p) => p.id === 'circle').input()).toHaveLength(31);
  });
  it('sorted arrivals (40 points): median tree depth 6, 13 distances, 306 build; inserted depth 29, 20 distances, 578 build', () => {
    expect(run('kd-tree', 'sorted')).toMatchObject({ 'Tree depth': 6, 'Distances computed': 13, 'Build steps': 306 });
    expect(run('kd-tree-inserted', 'sorted')).toMatchObject({ 'Tree depth': 29, 'Distances computed': 20, 'Build steps': 578 });
  });
  it('every method finds the same nearest point on every preset', () => {
    for (const p of pm.presets) {
      const pts = p.input();
      for (const a of pm.algorithms) expect(pm.validate(pts, a.solve(pts))).toBeNull();
    }
  });
});
