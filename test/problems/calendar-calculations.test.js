// Every number quoted in the calendar page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/calendar-calculations/index.js';
import { isLeap } from '../../src/problems/calendar-calculations/dates.js';

const algo = (id) => pm.algorithms.find((a) => a.meta.id === id);
const run = (id, preset) => algo(id).solve(pm.presets.find((p) => p.id === preset).input());

describe('calendar claims', () => {
  it('every method matches JavaScript Date on a wide sweep of dates', () => {
    for (let y = 1; y <= 9999; y += 37) for (let m = 1; m <= 12; m++) for (const d of [1, 15, 28]) for (const a of pm.algorithms) expect(pm.validate({ year: y, month: m, day: d }, a.solve({ year: y, month: m, day: d }))).toBeNull();
  });
  it('leap years: 1600 and 2000 yes; 1700, 1800, 1900 no', () => {
    expect([1600, 2000].map(isLeap)).toEqual([true, true]);
    expect([1700, 1800, 1900].map(isLeap)).toEqual([false, false, false]);
  });
  it('1 March 1900 is a Thursday by all methods; doomsday 1900 is Wednesday', () => {
    for (const a of pm.algorithms) expect(run(a.meta.id, 'not-leap-1900').summary.Weekday).toBe('Thursday');
    expect(run('doomsday', 'not-leap-1900').trace.steps[2].value).toBe('Doomsday 1900: Wednesday');
  });
  it('1 January 2000: Saturday; day number 730,120 after 1,999 loop steps; doomsday date 4 January', () => {
    expect(run('zeller', 'y2k').summary.Weekday).toBe('Saturday');
    expect(run('count-days', 'y2k').summary).toEqual({ Weekday: 'Saturday', 'Day number': 730120, 'Loop steps': 1999 });
    expect(run('doomsday', 'y2k').trace.steps[3].value).toMatch(/^4 January/);
  });
  it('1 March 2000: textbook total is −24 and JavaScript % gives −3; this code totals 116; 2,001 steps and day 730,180', () => {
    const [q, m, K, J] = [1, 3, 0, 20];
    const textbook = q + Math.floor((13 * (m + 1)) / 5) + K + Math.floor(K / 4) + Math.floor(J / 4) - 2 * J;
    expect(textbook).toBe(-24);
    expect(textbook % 7).toBe(-3);
    expect(run('zeller', 'march-2000').trace.steps[2].value).toMatch(/= 116$/);
    expect(run('zeller', 'march-2000').summary.Weekday).toBe('Wednesday');
    expect(run('count-days', 'march-2000').summary).toEqual({ Weekday: 'Wednesday', 'Day number': 730180, 'Loop steps': 2001 });
  });
  it('13 August 2009 is day 733,632, a Thursday', () => {
    expect(run('count-days', 'rata-die').summary).toEqual({ Weekday: 'Thursday', 'Day number': 733632, 'Loop steps': 2015 });
  });
  it('4 April 1966: doomsday Monday from anchor Wednesday plus 5 + 6 + 1', () => {
    const r = run('doomsday', 'doomsday-1966');
    expect(r.summary.Weekday).toBe('Monday');
    expect(r.trace.steps[0].value).toBe('Century anchor: Wednesday');
    expect(r.trace.steps[2].items.map((i) => i.text)).toEqual(['⌊y/12⌋ = 5', 'y mod 12 = 6', '⌊6/4⌋ = 1']);
  });
  it('31 December 9999: counting takes 10,009 loop steps, Zeller none', () => {
    expect(run('count-days', 'far-future').summary['Loop steps']).toBe(10009);
    expect(run('zeller', 'far-future').summary['Loop steps']).toBe(0);
  });
});
