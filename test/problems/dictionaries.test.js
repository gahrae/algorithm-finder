// Every number quoted in the Dictionaries page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/dictionaries/index.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const cmp = (algo, preset) => run(algo, preset).summary.Comparisons;

describe('Dictionaries claims', () => {
  it('tiny: unsorted array 10, hash table 7, BST 8', () => {
    expect(cmp('unsorted-array', 'tiny')).toBe(10);
    expect(cmp('hash-table', 'tiny')).toBe(7);
    expect(cmp('bst', 'tiny')).toBe(8);
  });
  it('random: unsorted 336, sorted 101, BST 121 (height 9), AVL 102 (15 rotations), hash 39', () => {
    expect(cmp('unsorted-array', 'random')).toBe(336);
    expect(cmp('sorted-array', 'random')).toBe(101);
    expect(run('bst', 'random').summary).toMatchObject({ Comparisons: 121, Height: 9 });
    expect(run('avl', 'random').summary).toMatchObject({ Comparisons: 102, Rotations: 15 });
    expect(cmp('hash-table', 'random')).toBe(39);
    expect(pm.presets.find((p) => p.id === 'random').input().rows).toHaveLength(30);
  });
  it('many finds: unsorted 140, sorted 83, AVL 92, hash 48', () => {
    expect(cmp('unsorted-array', 'many-finds')).toBe(140);
    expect(cmp('sorted-array', 'many-finds')).toBe(83);
    expect(cmp('avl', 'many-finds')).toBe(92);
    expect(cmp('hash-table', 'many-finds')).toBe(48);
  });
  it('sorted inserts: sorted array 20 moves; BST height 20 and 250 = unsorted; AVL height 5 and 87', () => {
    expect(run('sorted-array', 'sorted-inserts').summary.Moves).toBe(20);
    expect(run('bst', 'sorted-inserts').summary).toMatchObject({ Comparisons: 250, Height: 20 });
    expect(cmp('unsorted-array', 'sorted-inserts')).toBe(250);
    expect(run('avl', 'sorted-inserts').summary).toMatchObject({ Comparisons: 87, Height: 5 });
  });
  it('descending inserts: sorted array 210 moves, AVL 88 comparisons', () => {
    expect(run('sorted-array', 'descending-inserts').summary.Moves).toBe(210);
    expect(cmp('avl', 'descending-inserts')).toBe(88);
  });
  it('clustered keys: hash 191 in a table of at most 32, AVL 65', () => {
    expect(run('hash-table', 'clustered').summary).toMatchObject({ Comparisons: 191, 'Table size': 32 });
    expect(cmp('avl', 'clustered')).toBe(65);
  });
  it('AVL height stays under 1.44 log2(n + 2) on every preset', () => {
    for (const p of pm.presets) {
      const n = new Set(p.input().rows.filter((r) => r.op.startsWith('insert')).map((r) => r.op)).size;
      expect(run('avl', p.id).summary.Height).toBeLessThan(1.44 * Math.log2(n + 2));
    }
  });
});
