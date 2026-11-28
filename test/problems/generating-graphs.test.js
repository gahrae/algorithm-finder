// Every number quoted in the graph generation page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/generating-graphs/index.js';

const algo = (id) => pm.algorithms.find((a) => a.meta.id === id);
const input = (preset) => pm.presets.find((p) => p.id === preset).input();
const sum = (id, preset) => algo(id).solve(input(preset)).summary;
const connectedSeeds = (id, preset) => {
  let c = 0;
  for (let seed = 1; seed <= 200; seed++) if (algo(id).solve({ ...input(preset), seed }).summary.Components === 1) c++;
  return c;
};

describe('generating graphs claims', () => {
  it('connectivity threshold for n = 30 is about 0.113; G(n, p) connected for 1 of 200 seeds at p = 0.06 and 195 at p = 0.2', () => {
    expect(Math.log(30) / 30).toBeCloseTo(0.113, 3);
    expect(connectedSeeds('gnp', 'sparse')).toBe(1);
    expect(connectedSeeds('gnp', 'connected')).toBe(195);
    expect(connectedSeeds('gnm', 'sparse')).toBe(0);
    expect(connectedSeeds('prufer-tree', 'sparse')).toBe(200);
  });
  it('sparse, seed 1: G(n, p) 35 edges in 4 pieces; G(n, m) 10 pieces; tree 29 edges; 2-regular 2 cycles', () => {
    expect(sum('gnp', 'sparse')).toMatchObject({ Edges: 35, Components: 4 });
    expect(sum('gnm', 'sparse')).toMatchObject({ Edges: 26, Components: 10 });
    expect(sum('prufer-tree', 'sparse')).toMatchObject({ Edges: 29, Components: 1 });
    expect(sum('pairing-regular', 'sparse')).toMatchObject({ Components: 2 });
  });
  it('connected, seed 1: G(n, p) connected; 4-regular took 113 attempts, about 51 on average', () => {
    expect(sum('gnp', 'connected').Components).toBe(1);
    expect(sum('pairing-regular', 'connected').Attempts).toBe(113);
    let total = 0;
    for (let seed = 1; seed <= 200; seed++) total += algo('pairing-regular').solve({ ...input('connected'), seed }).summary.Attempts;
    expect(Math.round(total / 200)).toBe(51);
  });
  it('small: G(n, p) expects 16.5 and gives 18; G(n, m) gives exactly 16; 3-regular connected after 7 attempts', () => {
    expect(66 * 0.25).toBe(16.5);
    expect(sum('gnp', 'small').Edges).toBe(18);
    expect(sum('gnm', 'small').Edges).toBe(16);
    expect(sum('pairing-regular', 'small')).toMatchObject({ Components: 1, Attempts: 7 });
  });
  it('large: G(n, p) 1,770 numbers for 102 edges, max degree 7, average 3.4; G(n, m) 188 numbers, 5 repeats; tree 58 numbers; 3-regular 4 attempts, 90 edges', () => {
    expect(sum('gnp', 'large')).toMatchObject({ Edges: 102, 'Random numbers': 1770, 'Max degree': 7 });
    expect((2 * 102) / 60).toBe(3.4);
    expect(sum('gnm', 'large')).toMatchObject({ Edges: 89, 'Random numbers': 188, Rejected: 5 });
    expect(sum('prufer-tree', 'large')['Random numbers']).toBe(58);
    expect(sum('pairing-regular', 'large')).toMatchObject({ Edges: 90, Attempts: 4 });
  });
  it('dense: G(n, m) needs 96 rejected draws for 60 of 66 edges; 9-regular on 12 vertices gives up', () => {
    expect(sum('gnm', 'dense')).toMatchObject({ Edges: 60, Rejected: 96 });
    expect(algo('pairing-regular').solve(input('dense')).error).toMatch(/500 attempts/);
  });
  it('the same seed gives the same graph', () => {
    for (const a of pm.algorithms) expect(JSON.stringify(a.solve(input('small')).edges)).toBe(JSON.stringify(a.solve(input('small')).edges));
  });
});
