// Every number quoted in the job scheduling page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/job-scheduling/index.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const count = (algo, preset) => run(algo, preset).chosen.length;
const weight = (algo, preset) => run(algo, preset).weight;

describe('job scheduling claims', () => {
  it('long-first: earliest finish and shortest first keep 4, earliest start keeps 1', () => {
    expect(count('earliest-finish', 'long-first')).toBe(4);
    expect(count('shortest-first', 'long-first')).toBe(4);
    expect(count('earliest-start', 'long-first')).toBe(1);
  });
  it('room bookings: earliest finish 6 meetings (weight 11), earliest start 4, shortest first 6 with weight 9', () => {
    expect(count('earliest-finish', 'room-bookings')).toBe(6);
    expect(weight('earliest-finish', 'room-bookings')).toBe(11);
    expect(count('earliest-start', 'room-bookings')).toBe(4);
    expect(count('shortest-first', 'room-bookings')).toBe(6);
    expect(weight('shortest-first', 'room-bookings')).toBe(9);
    const names = run('earliest-start', 'room-bookings').chosen.map((i) => pm.presets[0].input().rows[i].name);
    expect(names).toContain('Workshop');
  });
  it('short bridge: shortest first keeps only Bridge; earliest finish and earliest start keep 2', () => {
    const r = run('shortest-first', 'short-bridge');
    expect(r.chosen).toEqual([1]);
    expect(count('earliest-finish', 'short-bridge')).toBe(2);
    expect(count('earliest-start', 'short-bridge')).toBe(2);
  });
  it('one heavy job: earliest finish 3 jobs worth 3, the dynamic program 1 job worth 10', () => {
    expect(count('earliest-finish', 'one-heavy')).toBe(3);
    expect(weight('earliest-finish', 'one-heavy')).toBe(3);
    expect(count('weighted-dp', 'one-heavy')).toBe(1);
    expect(weight('weighted-dp', 'one-heavy')).toBe(10);
  });
  it('random 14: dynamic program weight 29 with 4 jobs; earliest finish 6 jobs weight 16; earliest start weight 21', () => {
    expect(weight('weighted-dp', 'random-14')).toBe(29);
    expect(count('weighted-dp', 'random-14')).toBe(4);
    expect(count('earliest-finish', 'random-14')).toBe(6);
    expect(weight('earliest-finish', 'random-14')).toBe(16);
    expect(weight('earliest-start', 'random-14')).toBe(21);
  });
  it('earliest finish matches a brute-force maximum, and the DP matches a brute-force best weight, on random inputs', () => {
    const opts = pm.options.generators;
    for (let k = 0; k < 30; k++) {
      const input = opts[k % 2][1]();
      const rows = input.rows.slice(0, 12);
      let bestCount = 0;
      let bestWeight = 0;
      for (let mask = 0; mask < 1 << rows.length; mask++) {
        const pick = rows.filter((_, i) => mask & (1 << i));
        if (pick.some((a, i) => pick.some((b, j) => i < j && a.start < b.end && b.start < a.end))) continue;
        bestCount = Math.max(bestCount, pick.length);
        bestWeight = Math.max(bestWeight, pick.reduce((t, r) => t + r.weight, 0));
      }
      expect(pm.algorithms[0].solve({ rows }).chosen.length).toBe(bestCount);
      expect(pm.algorithms[3].solve({ rows }).weight).toBe(bestWeight);
    }
  });
});
