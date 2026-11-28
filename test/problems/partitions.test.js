// Every number quoted in the partitions page's claims, checked against the code.
import { describe, it, expect } from 'vitest';
import * as pm from '../../src/problems/partitions/index.js';

const run = (algo, preset) => pm.algorithms.find((a) => a.meta.id === algo).solve(pm.presets.find((p) => p.id === preset).input());
const p = pm.partitionCount;
const sumP = (n) => Array.from({ length: n }, (_, i) => p(i + 1)).reduce((s, v) => s + v, 0);

describe('partitions claims', () => {
  it('p(30) = 5,604, p(100) = 190,569,292, p(12) = 77, p(5) = 7', () => {
    expect([p(5), p(12), p(30), p(100)]).toEqual([7, 77, 5604, 190569292]);
  });
  it('n = 12: descending 259 reads and 270 writes, ascending 154 and 153, matching the paper', () => {
    expect(run('reverse-lex', 'n-12').stats).toEqual({ reads: 259, writes: 270 });
    expect(run('ascending', 'n-12').stats).toEqual({ reads: 154, writes: 153 });
    expect(sumP(12) - 12).toBe(259);
    expect(sumP(12) - 1).toBe(270);
    expect(2 * p(12)).toBe(154);
    expect(2 * p(12) - 1).toBe(153);
  });
  it('the formulas hold for every n from 1 to 30', () => {
    for (let n = 1; n <= 30; n++) {
      const d = pm.algorithms.find((a) => a.meta.id === 'reverse-lex').solve({ n }).stats;
      const a = pm.algorithms.find((x) => x.meta.id === 'ascending').solve({ n }).stats;
      expect(d).toEqual({ reads: sumP(n) - n, writes: sumP(n) - 1 });
      expect(a).toEqual({ reads: 2 * p(n), writes: 2 * p(n) - 1 });
    }
  });
  it('n = 30: descending 28,598 reads (about 5.1 per partition, estimate 1 + 0.78 sqrt n about 5.3); ascending 11,208', () => {
    expect(run('reverse-lex', 'n-30').stats.reads).toBe(28598);
    expect(Math.round((28598 / 5604) * 10) / 10).toBe(5.1);
    expect(Math.round((1 + 0.78 * Math.sqrt(30)) * 10) / 10).toBe(5.3);
    expect(run('ascending', 'n-30').stats.reads).toBe(11208);
  });
  it('orders for n = 5', () => {
    const show = (r) => r.partitions.map((x) => x.join('+'));
    expect(show(run('reverse-lex', 'n-5'))).toEqual(['5', '4+1', '3+2', '3+1+1', '2+2+1', '2+1+1+1', '1+1+1+1+1']);
    expect(show(run('ascending', 'n-5'))).toEqual(['1+1+1+1+1', '1+1+1+2', '1+1+3', '1+2+2', '1+4', '2+3', '5']);
  });
  it('ascending n = 12: the step after 1 + 11 writes six 2s', () => {
    const list = run('ascending', 'n-12').partitions.map((x) => x.join('+'));
    expect(list[list.indexOf('1+11') + 1]).toBe('2+2+2+2+2+2');
  });
  it('counting: table 5,050 additions for n = 100 (n(n+1)/2) and 465 for n = 30; pentagonal 1,004 and 158', () => {
    expect(run('count-dp', 'n-100').summary).toEqual({ Partitions: 190569292, Additions: 5050 });
    expect(run('pentagonal', 'n-100').summary).toEqual({ Partitions: 190569292, Additions: 1004 });
    expect(run('count-dp', 'n-30').stats.additions).toBe(465);
    expect(run('pentagonal', 'n-30').stats.additions).toBe(158);
  });
  it('generators refuse n above 30; counters refuse above 200', () => {
    expect(run('reverse-lex', 'n-100').error).toBeTruthy();
    expect(run('ascending', 'n-100').error).toBeTruthy();
    expect(pm.algorithms.find((a) => a.meta.id === 'pentagonal').solve({ n: 201 }).error).toBeTruthy();
    expect(pm.algorithms.find((a) => a.meta.id === 'pentagonal').solve({ n: 200 }).count).toBe(p(200));
  });
});
