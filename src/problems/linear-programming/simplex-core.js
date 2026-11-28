// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The tableau simplex method for max c·x, Ax ≤ b, x ≥ 0, starting at the
// origin. Shared by the two pivot rules. It needs every right-hand side to
// be ≥ 0 so that the origin is a feasible starting corner.
import { createTrace } from '../../lib/trace.js';
import { answer, pt, round, value } from './lp.js';

const TOL = 1e-9;

/** rule(reducedCosts) → entering column, or −1 when optimal. tieBreak picks among rows with equal ratios. */
export function simplex(input, { rule, lines, maxPivots = 50 }) {
  const trace = createTrace(1500);
  const rows = (input.matrix ?? []).map(([a = 0, b = 0, r = 0]) => [a, b, r]);
  const c = input.c ?? [0, 0];
  const m = rows.length;
  const bad = rows.findIndex((r) => r[2] < 0);
  if (bad >= 0) return { error: `Constraint ${bad + 1} has a negative right-hand side, so the origin is not feasible. This version starts at the origin and would need a first phase to find a starting corner.` };
  // Columns: x, y, s1..sm, rhs. basis[i] = column basic in row i.
  const T = rows.map((r, i) => [r[0], r[1], ...rows.map((_, k) => (k === i ? 1 : 0)), r[2]]);
  const z = [-c[0], -c[1], ...rows.map(() => 0), 0];
  const basis = rows.map((_, i) => 2 + i);
  const names = ['x', 'y', ...rows.map((_, i) => `s${i + 1}`)];
  const where = () => {
    const p = { x: 0, y: 0 };
    basis.forEach((col, i) => {
      if (col === 0) p.x = T[i][m + 2];
      if (col === 1) p.y = T[i][m + 2];
    });
    return p;
  };
  const tableau = (mark = {}) => ({
    title: 'Simplex tableau',
    rows: [...basis.map((b) => names[b]), 'z'],
    cols: [...names, 'rhs'],
    cells: [...T, z].map((r) => r.map(round)),
    marks: mark,
  });
  let pivots = 0;
  const path = [where()];
  trace.push({ line: lines.start, point: where(), path: [...path], table: tableau(), vars: { pivots }, note: 'Start at the origin, where every slack variable is basic.' });
  while (pivots < maxPivots) {
    const e = rule(z.slice(0, m + 2));
    if (e < 0) break;
    let leave = -1;
    let bestRatio = Infinity;
    for (let i = 0; i < m; i++) {
      if (T[i][e] <= TOL) continue;
      const ratio = T[i][m + 2] / T[i][e];
      if (ratio < bestRatio - TOL || (Math.abs(ratio - bestRatio) <= TOL && basis[i] < basis[leave])) {
        bestRatio = ratio;
        leave = i;
      }
    }
    if (leave < 0) {
      const ray = { x: e === 0 ? 1 : 0, y: e === 1 ? 1 : 0 };
      basis.forEach((col, i) => {
        if (col === 0) ray.x = -T[i][e];
        if (col === 1) ray.y = -T[i][e];
      });
      const len = Math.hypot(ray.x, ray.y) || 1;
      trace.push({ line: lines.unbounded, point: where(), path: [...path], ray: { x: ray.x / len, y: ray.y / len }, table: tableau(Object.fromEntries(T.map((_, i) => [`${i},${e}`, 'bad']))), vars: { pivots }, note: `Increasing ${names[e]} never hits a constraint: the objective grows forever.` });
      return answer('unbounded', null, input, { Pivots: pivots }, trace.finish({ line: lines.unbounded, point: where(), path, note: 'Unbounded.', vars: { pivots } }));
    }
    trace.push({ line: lines.choose, point: where(), path: [...path], table: tableau({ [`${m},${e}`]: 'hot', [`${leave},${e}`]: 'hot' }), lines: basis[leave] >= 2 ? [basis[leave] - 2] : [], vars: { pivots, entering: names[e], leaving: names[basis[leave]] }, note: `${names[e]} enters (reduced cost ${round(z[e])}); ${names[basis[leave]]} leaves, the first constraint hit as ${names[e]} grows.` });
    const piv = T[leave][e];
    T[leave] = T[leave].map((v) => v / piv);
    for (let i = 0; i < m; i++) if (i !== leave && Math.abs(T[i][e]) > 0) T[i] = T[i].map((v, j) => v - T[i][e] * T[leave][j]);
    const f = z[e];
    for (let j = 0; j < z.length; j++) z[j] -= f * T[leave][j];
    basis[leave] = e;
    pivots++;
    path.push(where());
    trace.push({ line: lines.pivot, point: where(), path: [...path], table: tableau(), vars: { pivots, value: round(value(c, where())) }, note: `Pivot ${pivots}: now at ${pt(where())}, value ${round(value(c, where()))}.` });
  }
  const p = where();
  return answer('optimal', p, input, { Pivots: pivots }, trace.finish({ line: lines.done, point: p, best: p, path, table: tableau(), vars: { pivots }, note: `No reduced cost is negative: ${pt(p)} is optimal, after ${pivots} pivot${pivots === 1 ? '' : 's'}.` }));
}
