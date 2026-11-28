// Every number quoted in the Shortest Common Superstring page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/shortest-common-superstring/index.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const len = (algo, preset) => run(algo, preset).superstring.length;

describe('Shortest Common Superstring claims', () => {
  it('Wikipedia example: fabcde; 6 orders, 12 table entries', () => {
    expect(run('permutations', 'wikipedia').superstring).toBe('fabcde');
    expect(run('permutations', 'wikipedia').summary['Orders tried']).toBe(6);
    expect(run('subset-dp', 'wikipedia').summary['Table entries']).toBe(12);
  });
  it('greedy trap: greedy merges the overlap of 8 first and gets 18; the shortest is cabababababc (12)', () => {
    const steps = run('greedy-merge', 'greedy-bad').trace.steps.filter((s) => s.line === 3);
    expect(steps[0].vars.overlap).toBe(8);
    expect(steps[0].rows.map((r) => r.text)).toEqual(['cabababab', 'ababababc']);
    expect(len('greedy-merge', 'greedy-bad')).toBe(18);
    expect(run('permutations', 'greedy-bad').superstring).toBe('cabababababc');
    expect(run('permutations', 'greedy-bad').summary['Orders tried']).toBe(6);
    expect(len('subset-dp', 'greedy-bad')).toBe(12);
  });
  it('DNA reads: 8 reads, all methods 38 (the covered part of the sequence); 40,320 orders, 1,024 entries; 1,894 vs 627 comparisons', () => {
    const input = pm.presets.find((p) => p.id === 'dna-reads').input();
    expect(input.strings.split('\n').length).toBe(8);
    for (const a of ['greedy-merge', 'permutations', 'subset-dp']) expect(len(a, 'dna-reads')).toBe(38);
    expect(run('permutations', 'dna-reads').summary['Orders tried']).toBe(40320);
    expect(run('subset-dp', 'dna-reads').summary['Table entries']).toBe(1024);
    expect(run('greedy-merge', 'dna-reads').summary['Character comparisons']).toBe(1894);
    expect(run('subset-dp', 'dna-reads').summary['Character comparisons']).toBe(627);
  });
  it('ten words: permutations refuses, greedy and the subset method both give 30, 5,120 entries', () => {
    expect(run('permutations', 'words').error).toMatch(/8 strings/);
    expect(len('greedy-merge', 'words')).toBe(30);
    expect(len('subset-dp', 'words')).toBe(30);
    expect(run('subset-dp', 'words').summary['Table entries']).toBe(5120);
    expect([...Array(10)].reduce((p, _, i) => p * (i + 1), 1)).toBe(3628800);
  });
  it('contained strings: 13 for every method', () => {
    for (const a of ['greedy-merge', 'permutations', 'subset-dp']) expect(len(a, 'contained')).toBe(13);
  });
});
