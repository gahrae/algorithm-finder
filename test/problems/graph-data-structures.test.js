// Every number quoted in the Graph data structures page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/graph-data-structures/index.js';

const run = (algo, preset) => {
  const g = pm.presets.find((p) => p.id === preset).input();
  return pm.algorithms.find((a) => a.meta.id === algo).solve(g, g.s, g.t).summary;
};

describe('Graph data structures claims', () => {
  it('grid (30 vertices, 49 edges): matrix 900 cells / 900 reads; lists 128 / 98; edge list 98 cells, 1,470 reads', () => {
    const g = pm.presets.find((p) => p.id === 'grid').input();
    expect([g.nodes.length, g.edges.length]).toEqual([30, 49]);
    expect(run('adjacency-matrix', 'grid')).toMatchObject({ 'Memory (cells)': 900, 'BFS reads': 900 });
    expect(run('adjacency-list', 'grid')).toMatchObject({ 'Memory (cells)': 128, 'BFS reads': 98 });
    expect(run('edge-list', 'grid')).toMatchObject({ 'Memory (cells)': 98, 'BFS reads': 1470 });
  });
  it('complete graph on 8: matrix 64 cells / 64 reads, lists 64 / 56 with a 5-entry edge test, edge list 224 reads', () => {
    expect(run('adjacency-matrix', 'complete')).toMatchObject({ 'Memory (cells)': 64, 'BFS reads': 64, 'Edge test reads': 1 });
    expect(run('adjacency-list', 'complete')).toMatchObject({ 'Memory (cells)': 64, 'BFS reads': 56, 'Edge test reads': 5 });
    expect(run('edge-list', 'complete')['BFS reads']).toBe(224);
  });
  it('follows: matrix 1 read, list 14 for the edge test', () => {
    expect(run('adjacency-matrix', 'follows')['Edge test reads']).toBe(1);
    expect(run('adjacency-list', 'follows')['Edge test reads']).toBe(14);
  });
  it('two parts: 6 reached; matrix 72 reads, lists 12', () => {
    expect(run('adjacency-matrix', 'two-parts')).toMatchObject({ Reached: 6, 'BFS reads': 72 });
    expect(run('adjacency-list', 'two-parts')['BFS reads']).toBe(12);
  });
});
