// Every number quoted in the Bandwidth Reduction page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/bandwidth-reduction/index.js';
import { neighbours, bandwidth, fillIn } from '../../src/problems/bandwidth-reduction/common.js';

const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(input(preset));
const given = (preset) => {
  const g = input(preset);
  const adj = neighbours(g);
  const order = g.nodes.map((_, i) => i);
  return { b: bandwidth(adj, order), fill: fillIn(adj, order) };
};

describe('bandwidth reduction claims', () => {
  it('scrambled chain: 5 as given, 1 after Cuthill–McKee', () => {
    expect(given('scrambled-path').b).toBe(5);
    expect(run('cuthill-mckee', 'scrambled-path').bandwidth).toBe(1);
  });
  it('3 × 4 grid: 9 as given; CM 3 from a degree-2 corner; exact 3 after 43,121 partial orderings; fill-in 13 vs 11', () => {
    expect(given('grid-3x4').b).toBe(9);
    const cm = run('cuthill-mckee', 'grid-3x4');
    expect(cm.bandwidth).toBe(3);
    expect(neighbours(input('grid-3x4'))[cm.order[0]].size).toBe(2);
    const bf = run('brute-force', 'grid-3x4');
    expect(bf.bandwidth).toBe(3);
    expect(bf.summary['Partial orderings tried']).toBe(43121);
    expect(bf.summary['Fill-in']).toBe(13);
    expect(cm.summary['Fill-in']).toBe(11);
    expect(run('reverse-cuthill-mckee', 'grid-3x4').summary['Fill-in']).toBe(11);
  });
  it('5 × 6 grid: 27 as given, 5 after CM; fill-in 66 for both CM and RCM; exhaustive search refuses', () => {
    expect(given('grid-5x6').b).toBe(27);
    expect(run('cuthill-mckee', 'grid-5x6').bandwidth).toBe(5);
    expect(run('cuthill-mckee', 'grid-5x6').summary['Fill-in']).toBe(66);
    expect(run('reverse-cuthill-mckee', 'grid-5x6').summary['Fill-in']).toBe(66);
    expect(run('brute-force', 'grid-5x6').error).toBeTruthy();
  });
  it('star: as given 5, CM and RCM 7 (hub numbered second), exact 4 after 29 partial orderings', () => {
    expect(given('star').b).toBe(5);
    const g = input('star');
    const cm = run('cuthill-mckee', 'star');
    expect(cm.bandwidth).toBe(7);
    expect(neighbours(g)[cm.order[0]].size).toBe(1);
    expect(neighbours(g)[cm.order[1]].size).toBe(8);
    expect(run('reverse-cuthill-mckee', 'star').bandwidth).toBe(7);
    const bf = run('brute-force', 'star');
    expect(bf.bandwidth).toBe(4);
    expect(bf.summary['Partial orderings tried']).toBe(29);
  });
  it('star fill-in: CM 21, RCM 0, exact order 6', () => {
    expect(run('cuthill-mckee', 'star').summary['Fill-in']).toBe(21);
    expect(run('reverse-cuthill-mckee', 'star').summary['Fill-in']).toBe(0);
    expect(run('brute-force', 'star').summary['Fill-in']).toBe(6);
  });
  it('strip of 10: 1,033 partial orderings', () => {
    expect(run('brute-force', 'strip-10').summary['Partial orderings tried']).toBe(1033);
  });
  it('reversal never changes the bandwidth', () => {
    for (const p of pm.presets) expect(run('reverse-cuthill-mckee', p.id).bandwidth).toBe(run('cuthill-mckee', p.id).bandwidth);
  });
});
