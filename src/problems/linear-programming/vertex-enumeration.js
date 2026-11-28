// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { halfPlanes, intersect, feasible, value, unboundedDirection, answer, pt, round } from './lp.js';

export const meta = { id: 'vertex-enumeration', name: 'Check every corner' };

export const pseudocode = [
  'lines ← the boundary line of every constraint, plus the axes x = 0 and y = 0',
  'for every pair of lines that cross:',
  '    p ← their crossing point; skip it unless it satisfies every constraint',
  '    if c · p beats the best so far: best ← p',
  'if no crossing point was feasible: return "infeasible"',
  'if the objective grows forever along some edge of the region: return "unbounded"',
  'return best',
];

/** The optimum, if it exists, is at a corner, and every corner is where two boundary lines cross. */
export function solve(input) {
  const trace = createTrace(1500);
  const planes = halfPlanes(input);
  const candidates = [];
  let best = null;
  let pairs = 0;
  let feasibleCount = 0;
  for (let i = 0; i < planes.length; i++)
    for (let j = i + 1; j < planes.length; j++) {
      const p = intersect(planes[i], planes[j]);
      if (!p) continue;
      pairs++;
      const ok = feasible(planes, p);
      candidates.push({ ...p, ok });
      const lines = [planes[i].index, planes[j].index];
      if (!ok) {
        trace.push({ line: 3, point: p, candidates: [...candidates], best, lines, vars: { 'points checked': pairs, 'feasible corners': feasibleCount }, note: `${planes[i].name} and ${planes[j].name} cross at ${pt(p)}, outside the region.` });
        continue;
      }
      feasibleCount++;
      const better = !best || value(input.c, p) > value(input.c, best) + 1e-12;
      if (better) best = p;
      trace.push({ line: 4, point: p, candidates: [...candidates], best, lines, vars: { 'points checked': pairs, 'feasible corners': feasibleCount, best: best ? round(value(input.c, best)) : '–' }, note: `Corner ${pt(p)} has value ${round(value(input.c, p))}${better ? ': the best so far.' : '.'}` });
    }
  const extra = { 'Points checked': pairs, 'Feasible corners': feasibleCount };
  if (!best) return answer('infeasible', null, input, extra, trace.finish({ line: 5, candidates, note: 'No crossing point satisfies every constraint: the problem is infeasible.' }));
  const ray = unboundedDirection(input);
  if (ray) return answer('unbounded', null, input, extra, trace.finish({ line: 6, candidates, point: best, ray, note: `The region is open in a direction where the objective keeps growing: unbounded.` }));
  return answer('optimal', best, input, extra, trace.finish({ line: 7, candidates, best, point: best, note: `Best corner ${pt(best)}, value ${round(value(input.c, best))}, after checking ${pairs} crossing points.` }));
}
