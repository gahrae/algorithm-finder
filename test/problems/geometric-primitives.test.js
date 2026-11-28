// Every number quoted in the robust geometric primitives page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/geometric-primitives/index.js';
import { exactSign, floatDet, screenSign } from '../../src/problems/geometric-primitives/predicates.js';
import { mulberry32 } from '../../src/lib/rng.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const wrong = (algo, preset) => run(algo, preset).summary['Wrong in sign map'];
const exactEvals = (algo, preset) => run(algo, preset).summary['Exact evaluations'];
const input = (preset) => pm.presets.find((p) => p.id === preset).input();

describe('robust primitives claims', () => {
  it('points stay inside the 600 x 400 drawing area', () => {
    for (const p of pm.presets) for (const q of p.input()) {
      expect(q.x).toBeGreaterThanOrEqual(0); expect(q.x).toBeLessThanOrEqual(600);
      expect(q.y).toBeGreaterThanOrEqual(0); expect(q.y).toBeLessThanOrEqual(400);
    }
  });
  it('clear: everything right; filtered needs no exact evaluations, exact needs 257', () => {
    for (const a of pm.algorithms) expect(wrong(a.meta.id, 'clear')).toBe(0);
    expect(exactEvals('filtered', 'clear')).toBe(0);
    expect(exactEvals('exact', 'clear')).toBe(257);
  });
  it('collinear-integers: plain float says on the line, correctly; filtered uses 38 exact evaluations', () => {
    const r = run('float-naive', 'collinear-integers');
    expect(r.sign).toBe(0);
    expect(pm.check(input('collinear-integers'), r).ok).toBe(true);
    expect(wrong('float-naive', 'collinear-integers')).toBe(0);
    expect(exactEvals('filtered', 'collinear-integers')).toBe(38);
  });
  it('kettner-a: plain float 114 wrong, all rounded to zero; epsilon 240; exact and filtered 0, filtered falls back 257 times', () => {
    expect(wrong('float-naive', 'kettner-a')).toBe(114);
    const cells = run('float-naive', 'kettner-a').trace.steps.at(-1).table.cells.flat();
    expect(cells.filter((c) => c === '0').length).toBeGreaterThanOrEqual(114);
    expect(wrong('epsilon', 'kettner-a')).toBe(240);
    expect(wrong('exact', 'kettner-a')).toBe(0);
    expect(wrong('filtered', 'kettner-a')).toBe(0);
    expect(exactEvals('filtered', 'kettner-a')).toBe(257);
  });
  it('kettner-a: every wrong plain-float answer is a false "on the line"', () => {
    const [p, q, r] = input('kettner-a');
    const u = 2 ** -49;
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const pp = { x: p.x + i * u, y: p.y + j * u };
      const s = screenSign(floatDet(pp, q, r));
      if (s !== exactSign(pp, q, r)) expect(s).toBe(0);
    }
  });
  it('sign-flip: plain float says right, exact says left; 226 wrong in the map', () => {
    expect(run('float-naive', 'sign-flip').sign).toBe(-1);
    expect(run('exact', 'sign-flip').sign).toBe(1);
    expect(run('filtered', 'sign-flip').sign).toBe(1);
    expect(wrong('float-naive', 'sign-flip')).toBe(226);
  });
  it('hair-off: epsilon says on the line, plain float and exact agree it is off', () => {
    expect(run('epsilon', 'hair-off').sign).toBe(0);
    expect(run('float-naive', 'hair-off').sign).toBe(run('exact', 'hair-off').sign);
    expect(run('exact', 'hair-off').sign).not.toBe(0);
  });
});

describe('robust primitives', () => {
  it('the filtered test always agrees with exact arithmetic, even on nearly collinear random inputs', () => {
    const r = mulberry32(7);
    const f = pm.algorithms.find((a) => a.meta.id === 'filtered');
    for (let k = 0; k < 300; k++) {
      const q = { x: r() * 600, y: r() * 400 };
      const s = { x: r() * 600, y: r() * 400 };
      const t = r();
      const p = { x: q.x + t * (s.x - q.x), y: q.y + t * (s.y - q.y) }; // on the line, up to rounding
      expect(f.solve([p, q, s]).sign).toBe(exactSign(p, q, s));
    }
  });
  it('exact sign is antisymmetric and agrees with integer arithmetic', () => {
    const r = mulberry32(3);
    for (let k = 0; k < 200; k++) {
      const pts = Array.from({ length: 3 }, () => ({ x: Math.floor(r() * 20), y: Math.floor(r() * 20) }));
      const [a, b, c] = pts;
      expect(exactSign(a, b, c)).toBe(-exactSign(a, c, b) || 0);
      expect(exactSign(a, b, c)).toBe(screenSign(floatDet(a, b, c)));
    }
  });
});
