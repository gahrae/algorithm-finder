// Every number quoted in the Longest Common Substring page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/longest-common-substring/index.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const cmp = (algo, preset) => run(algo, preset).summary['Character comparisons'];

describe('Longest Common Substring claims', () => {
  it('runs of a: brute force 22,140, table 1,600, suffix array 5,051', () => {
    expect(cmp('brute-force', 'repetitive')).toBe(22140);
    expect(cmp('dp', 'repetitive')).toBe(1600);
    expect(cmp('suffix-array', 'repetitive')).toBe(5051);
  });
  it('random DNA: table 6,400, suffix array 2,562', () => {
    expect(cmp('dp', 'dna')).toBe(6400);
    expect(cmp('suffix-array', 'dna')).toBe(2562);
  });
  it('sentences: suffix array 1,001 against 1,763', () => {
    expect(cmp('suffix-array', 'sentences')).toBe(1001);
    expect(cmp('dp', 'sentences')).toBe(1763);
    expect(run('dp', 'sentences').substring).toBe(' jumps over the lazy ');
  });
  it('BADANAT / CANADAS: length 3 (ADA or ANA); suffix array 83, table 49', () => {
    const r = run('dp', 'badanat');
    expect(r.length).toBe(3);
    expect(['ADA', 'ANA']).toContain(r.substring);
    expect(cmp('suffix-array', 'badanat')).toBe(83);
    expect(cmp('dp', 'badanat')).toBe(49);
  });
  it('disjoint letters: brute force and table both 400', () => {
    expect(cmp('brute-force', 'disjoint')).toBe(400);
    expect(cmp('dp', 'disjoint')).toBe(400);
    expect(run('brute-force', 'disjoint').length).toBe(0);
  });
});
