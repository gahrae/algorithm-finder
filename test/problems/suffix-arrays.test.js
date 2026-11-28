// Every number quoted in the Suffix trees and arrays page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/suffix-arrays/index.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const sum = (algo, preset) => run(algo, preset).summary;

describe('Suffix trees and arrays claims', () => {
  it('one query: scan 46; sorting suffixes builds with 272 and searches with 18', () => {
    expect(sum('scan', 'one-query')['Search comparisons']).toBe(46);
    expect(sum('naive-sort', 'one-query')).toMatchObject({ 'Build steps': 272, 'Search comparisons': 18 });
  });
  it('DNA, eight queries: scan 357, suffix array search 174', () => {
    expect(pm.presets.find((p) => p.id === 'dna').input().patterns.split(' ')).toHaveLength(8);
    expect(sum('scan', 'dna')['Search comparisons']).toBe(357);
    expect(sum('prefix-doubling', 'dna')['Search comparisons']).toBe(174);
  });
  it('English, five queries: scan 218, suffix array 91, trie 17 steps with 633 nodes and 703 build steps; sort 272 vs doubling 422', () => {
    expect(sum('scan', 'english')['Search comparisons']).toBe(218);
    expect(sum('prefix-doubling', 'english')['Search comparisons']).toBe(91);
    expect(sum('suffix-trie', 'english')).toMatchObject({ 'Search comparisons': 17, 'Index size': 633, 'Build steps': 703 });
    expect(sum('naive-sort', 'english')['Build steps']).toBe(272);
    expect(sum('prefix-doubling', 'english')['Build steps']).toBe(422);
    expect(pm.presets.find((p) => p.id === 'english').input().text).toHaveLength(37);
  });
  it('40 a\'s: sorting 1,888, doubling 1,173 in 6 rounds; trie 41 nodes', () => {
    expect(sum('naive-sort', 'repetitive')['Build steps']).toBe(1888);
    const d = run('prefix-doubling', 'repetitive');
    expect(d.summary['Build steps']).toBe(1173);
    expect(d.trace.steps.at(-1).vars.rounds).toBe(6);
    expect(sum('suffix-trie', 'repetitive')['Index size']).toBe(41);
  });
  it('26 distinct letters: trie has 352 nodes (n(n+1)/2 + 1), suffix array 26 entries', () => {
    expect(sum('suffix-trie', 'distinct')['Index size']).toBe(352);
    expect(352).toBe((26 * 27) / 2 + 1);
    expect(sum('prefix-doubling', 'distinct')['Index size']).toBe(26);
  });
});
