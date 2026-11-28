// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { mulberry32 } from '../../lib/rng.js';
import { splitCurves, dist, fmt, link } from './curves.js';

export const meta = { id: 'hausdorff-early-break', name: 'Hausdorff distance (early break)' };

export const pseudocode = [
  'shuffle both vertex lists (fixed seed)',
  'for each direction (A to B, then B to A):',
  '    cmax ← 0',
  '    for each point x of the source list:',
  '        cmin ← ∞',
  '        for each point y of the target list:',
  '            if d(x, y) < cmax: stop scanning, x cannot raise cmax',
  '            cmin ← min(cmin, d(x, y))',
  '        if the scan finished: cmax ← max(cmax, cmin)',
  'return H ← the larger of the two cmax values',
];

function shuffled(list, r) {
  const a = list.map((_, i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Exact Hausdorff distance between vertex sets with the early-break rule:
 * stop scanning the target as soon as some distance is below the current
 * maximum, since that source point cannot change the answer.
 */
export function solve(points, { seed = 1 } = {}) {
  const trace = createTrace(1500);
  const { A, B, ia, ib } = splitCurves(points);
  if (!A.length || !B.length) {
    return { distance: null, pair: null, summary: { Distance: '–', 'Distance computations': 0, 'Early breaks': 0 }, trace: trace.finish({ line: 10, note: 'Need at least one point in each curve (two points in total).' }) };
  }
  const r = mulberry32(seed);
  const orderA = shuffled(A, r);
  const orderB = shuffled(B, r);
  trace.push({ line: 1, note: 'Shuffle the points, so that a far point tends to be met early and nearby points rarely need a full scan.' });

  let computations = 0;
  let breaks = 0;
  const run = (S, T, oS, oT, gS, gT, nameS, nameT) => {
    let cmax = 0;
    let pair = null;
    trace.push({ line: 3, vars: { from: nameS, to: nameT, cmax: 0 }, note: `Directed distance from ${nameS} to ${nameT}.` });
    for (const x of oS) {
      let cmin = Infinity;
      let arg = -1;
      let broke = false;
      for (const y of oT) {
        const dxy = dist(S[x], T[y]);
        computations++;
        if (dxy < cmax) {
          broke = true;
          breaks++;
          trace.push({
            line: 7,
            highlight: [gS[x]],
            candidate: [gS[x], gT[y]],
            shapes: pair ? [link(S[pair[0]], T[pair[1]], 'bad')] : [],
            vars: { cmax: fmt(cmax), 'd(x, y)': fmt(dxy), computations },
            note: `${nameS}${x} is within ${fmt(dxy)} of ${nameT}${y}, below cmax ${fmt(cmax)}: skip the rest of ${nameT}.`,
          });
          break;
        }
        if (dxy < cmin) {
          cmin = dxy;
          arg = y;
        }
      }
      if (!broke) {
        if (pair === null || cmin > cmax) {
          cmax = cmin;
          pair = [x, arg];
        }
        trace.push({
          line: 9,
          highlight: [gS[x]],
          candidate: [gS[x], gT[arg]],
          shapes: pair ? [link(S[pair[0]], T[pair[1]], 'bad')] : [],
          vars: { cmax: fmt(cmax), cmin: fmt(cmin), computations },
          note: `Full scan: nearest to ${nameS}${x} is ${nameT}${arg} at ${fmt(cmin)}. cmax is now ${fmt(cmax)}.`,
        });
      }
    }
    return { cmax, pair };
  };
  const ab = run(A, B, orderA, orderB, ia, ib, 'A', 'B');
  const ba = run(B, A, orderB, orderA, ib, ia, 'B', 'A');
  const useAB = ab.cmax >= ba.cmax;
  const best = useAB ? ab.cmax : ba.cmax;
  const [pa, pb] = useAB ? ab.pair : [ba.pair[1], ba.pair[0]];
  const result = trace.finish({
    line: 10,
    shapes: [link(A[pa], B[pb], 'bad'), { type: 'circle', x: (useAB ? A[pa] : B[pb]).x, y: (useAB ? A[pa] : B[pb]).y, r: best, cls: 'query' }],
    highlight: [ia[pa], ib[pb]],
    vars: { H: fmt(best), computations, 'early breaks': breaks },
    note: `Hausdorff distance ${fmt(best)} after ${computations} distance computations (all pairs would be ${2 * A.length * B.length} for both directions).`,
  });
  return { distance: best, pair: [ia[pa], ib[pb]], summary: { Distance: fmt(best), 'Distance computations': computations, 'Early breaks': breaks }, trace: result };
}
