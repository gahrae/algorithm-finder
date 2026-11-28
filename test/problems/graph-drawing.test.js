// Every number quoted in the graph drawing page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/graph-drawing/index.js';
import { crossings, lengthSpread } from '../../src/problems/graph-drawing/geometry.js';

const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(input(preset)).summary;
const X = 'Crossings';
const S = 'Edge length spread (%)';

describe('graph drawing claims', () => {
  it('grid: starts with 34 crossings; circle 18; both force methods 0; spread 6% vs 20%', () => {
    expect(crossings(input('grid'), input('grid').nodes)).toBe(34);
    expect(run('circular', 'grid')[X]).toBe(18);
    expect(run('spring', 'grid')).toMatchObject({ [X]: 0, [S]: 6 });
    expect(run('fruchterman-reingold', 'grid')).toMatchObject({ [X]: 0, [S]: 20 });
  });
  it('ring: circle 0 crossings and 0% spread; spring 0; Fruchterman–Reingold 1 crossing, 30%', () => {
    expect(run('circular', 'ring')).toMatchObject({ [X]: 0, [S]: 0 });
    expect(run('spring', 'ring')[X]).toBe(0);
    expect(run('fruchterman-reingold', 'ring')).toMatchObject({ [X]: 1, [S]: 30 });
  });
  it('groups: circle 60, spring 8, Fruchterman–Reingold 6', () => {
    expect(run('circular', 'groups')[X]).toBe(60);
    expect(run('spring', 'groups')[X]).toBe(8);
    expect(run('fruchterman-reingold', 'groups')[X]).toBe(6);
  });
  it('tree: circle 30, spring 0, Fruchterman–Reingold 1', () => {
    expect(run('circular', 'tree')[X]).toBe(30);
    expect(run('spring', 'tree')[X]).toBe(0);
    expect(run('fruchterman-reingold', 'tree')[X]).toBe(1);
  });
  it('cube: both force methods 2 crossings; spread 18% (spring) vs 9%', () => {
    expect(run('spring', 'cube')).toMatchObject({ [X]: 2, [S]: 18 });
    expect(run('fruchterman-reingold', 'cube')).toMatchObject({ [X]: 2, [S]: 9 });
  });
  it('the measures behave: a square has no crossings and 0% spread; a crossed square has 1', () => {
    const g = { nodes: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }], edges: [{ u: 0, v: 1 }, { u: 1, v: 2 }, { u: 2, v: 3 }, { u: 3, v: 0 }] };
    expect(crossings(g, g.nodes)).toBe(0);
    expect(lengthSpread(g, g.nodes)).toBe(0);
    const bow = [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 1, y: 0 }, { x: 0, y: 1 }];
    expect(crossings(g, bow)).toBe(1);
  });
});
