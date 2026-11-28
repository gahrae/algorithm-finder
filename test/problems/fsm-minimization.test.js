// Every number quoted in the FSM minimization page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/fsm-minimization/index.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const sum = (algo, preset) => run(algo, preset).summary;

describe('FSM minimization claims', () => {
  it('contains 11: 10 states to 3; Moore 2 rounds (40 examined), Hopcroft 20, Brzozowski 6 subsets with a 3-state middle', () => {
    expect(sum('moore', 'contains-11')).toMatchObject({ 'States before': 10, 'States after': 3, Rounds: 2, 'Transitions examined': 40 });
    expect(sum('hopcroft', 'contains-11')['Transitions examined']).toBe(20);
    expect(sum('brzozowski', 'contains-11')).toMatchObject({ 'Subsets built': 6, 'Largest middle machine': 3 });
    const groups = run('moore', 'contains-11').blocks.map((b) => [...b].sort().join(' ')).sort();
    expect(groups).toEqual(['N0 N00 N10 Nε', 'N01 N1', 'Y00 Y01 Y10 Y11']);
  });
  it('parity: 6 states to 2 in the first round (which splits nothing)', () => {
    expect(sum('moore', 'parity')).toMatchObject({ 'States before': 6, 'States after': 2, Rounds: 1 });
  });
  it('unreachable: C, D, E dropped, 2 states, one round', () => {
    const r = run('moore', 'unreachable');
    expect(r.blocks.flat().sort()).toEqual(['A', 'B']);
    expect(r.summary).toMatchObject({ 'States after': 2, Rounds: 1 });
  });
  it('div3: already minimal, 3 states after 2 rounds', () => {
    expect(sum('moore', 'div3')).toMatchObject({ 'States before': 3, 'States after': 3, Rounds: 2 });
  });
  it('chain: Moore 9 rounds and 180 transitions examined; Hopcroft 20', () => {
    expect(sum('moore', 'chain')).toMatchObject({ 'States after': 10, Rounds: 9, 'Transitions examined': 180 });
    expect(sum('hopcroft', 'chain')['Transitions examined']).toBe(20);
  });
  it('6th symbol is 1: 8 states; Brzozowski middle machine 64, 72 subsets; Hopcroft 16', () => {
    expect(sum('brzozowski', 'kth-symbol')).toMatchObject({ 'States before': 8, 'States after': 8, 'Subsets built': 72, 'Largest middle machine': 64 });
    expect(sum('hopcroft', 'kth-symbol')['Transitions examined']).toBe(16);
  });
  it('every algorithm gives a minimal, equivalent machine on every preset', () => {
    for (const p of pm.presets) for (const a of pm.algorithms) expect(pm.validate(p.input(), a.solve(p.input())), `${a.meta.id} on ${p.id}`).toBeNull();
  });
});
