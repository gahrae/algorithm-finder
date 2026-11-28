// Every number quoted in the Approximate String Matching page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/approximate-string-matching/index.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const cells = (algo, preset) => run(algo, preset).summary['Cells computed'];

describe('Approximate String Matching claims', () => {
  it('survey in surgery, k = 2: 3 matches for every method; Sellers fills 42 cells', () => {
    for (const a of ['brute-force', 'sellers', 'ukkonen']) expect(run(a, 'survey').summary.Matches).toBe(3);
    expect(cells('sellers', 'survey')).toBe(42);
  });
  it('DNA, k = 1: brute force 34,080, Sellers 800, cut-off 337, one match', () => {
    expect(cells('brute-force', 'dna-small-k')).toBe(34080);
    expect(cells('sellers', 'dna-small-k')).toBe(800);
    expect(cells('ukkonen', 'dna-small-k')).toBe(337);
    expect(run('sellers', 'dna-small-k').summary.Matches).toBe(1);
  });
  it('DNA, k = 4: cut-off 761 of 800 cells, 36 matches', () => {
    expect(cells('ukkonen', 'dna-large-k')).toBe(761);
    expect(cells('sellers', 'dna-large-k')).toBe(800);
    expect(run('ukkonen', 'dna-large-k').summary.Matches).toBe(36);
  });
  it('typo, k = 1: cut-off 112 against 308', () => {
    expect(cells('ukkonen', 'typo')).toBe(112);
    expect(cells('sellers', 'typo')).toBe(308);
  });
  it('k = 0 finds exactly the exact occurrences', () => {
    expect(run('ukkonen', 'exact').ends).toEqual([3, 10]);
  });
});
