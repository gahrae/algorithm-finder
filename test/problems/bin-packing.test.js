// Every number quoted in the bin packing page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/bin-packing/index.js';
import { lowerBound } from '../../src/problems/bin-packing/pack.js';

const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(input(preset));
const bins = (algo, preset) => run(algo, preset).count;

describe('bin packing claims', () => {
  it('lower bounds of the presets', () => {
    expect(lowerBound(input('small-first'))).toBe(6);
    expect(lowerBound(input('random-40'))).toBe(14);
    expect(lowerBound(input('best-fit-wins'))).toBe(5);
  });
  it('next fit: 40 checks on 40 items vs 277 for first fit; 18 bins vs 14', () => {
    expect(run('next-fit', 'random-40').summary['Fit checks']).toBe(40);
    expect(run('first-fit', 'random-40').summary['Fit checks']).toBe(277);
    expect(bins('next-fit', 'random-40')).toBe(18);
    expect(bins('first-fit', 'random-40')).toBe(14);
  });
  it('halves and tenths: next fit 10 = 2 OPT - 2, first fit 6, exact needs 0 nodes', () => {
    expect(bins('next-fit', 'next-fit-worst')).toBe(10);
    expect(bins('first-fit', 'next-fit-worst')).toBe(6);
    expect(bins('exact', 'next-fit-worst')).toBe(6);
    expect(run('exact', 'next-fit-worst').summary['Search nodes']).toBe(0);
  });
  it('small items first: first fit and best fit 7, FFD 6', () => {
    expect(bins('first-fit', 'small-first')).toBe(7);
    expect(bins('best-fit', 'small-first')).toBe(7);
    expect(bins('first-fit-decreasing', 'small-first')).toBe(6);
  });
  it('16 random: online methods 9, FFD 8, exact 7 in 19 nodes', () => {
    for (const a of ['next-fit', 'first-fit', 'best-fit']) expect(bins(a, 'random-16')).toBe(9);
    expect(bins('first-fit-decreasing', 'random-16')).toBe(8);
    expect(bins('exact', 'random-16')).toBe(7);
    expect(run('exact', 'random-16').summary['Search nodes']).toBe(19);
  });
  it('FFD worst case: FFD 8 = 11/9 * 6 + 6/9; exact 6 after 81,892 nodes; first fit and next fit 6 in the listed order', () => {
    expect(bins('first-fit-decreasing', 'ffd-worst')).toBe(8);
    expect(bins('exact', 'ffd-worst')).toBe(6);
    expect(run('exact', 'ffd-worst').summary['Search nodes']).toBe(81892);
    expect(bins('first-fit', 'ffd-worst')).toBe(6);
    expect(bins('next-fit', 'ffd-worst')).toBe(6);
  });
  it('best fit vs first fit goes both ways', () => {
    expect(bins('best-fit', 'best-fit-wins')).toBe(5);
    expect(bins('first-fit', 'best-fit-wins')).toBe(6);
    expect(bins('best-fit', 'first-fit-wins')).toBe(6);
    expect(bins('first-fit', 'first-fit-wins')).toBe(5);
  });
  it('exact refuses 40 items', () => {
    expect(run('exact', 'random-40').error).toMatch(/limited to 24/);
  });
  it('exact never beats the lower bound and never loses to a heuristic', () => {
    for (const p of pm.presets) {
      const e = run('exact', p.id);
      if (e.error) continue;
      expect(e.count).toBeGreaterThanOrEqual(lowerBound(input(p.id)));
      for (const a of ['next-fit', 'first-fit', 'best-fit', 'first-fit-decreasing']) expect(e.count).toBeLessThanOrEqual(bins(a, p.id));
    }
  });
});
