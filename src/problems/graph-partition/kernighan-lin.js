// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { neighbours, label } from '../vertex-cover/graph-sets.js';
import { cutSize, sideView } from './partition.js';

export const meta = { id: 'kernighan-lin', name: 'Kernighan–Lin', exact: false };

export const pseudocode = [
  'A ← first half of the vertices (input order); B ← the rest',
  'repeat:',
  '    D[v] ← (neighbours across) − (neighbours on own side)',
  '    while both sides have unlocked vertices:',
  '        pick unlocked a ∈ A, b ∈ B with largest D[a] + D[b] − 2·e(a,b)',
  '        pretend to swap them, lock both, update D',
  '    k ← how many pretend swaps give the largest total gain',
  '    if that total > 0: swap the first k pairs for real',
  'until a pass gains nothing',
];

/**
 * Passes of tentative swaps. Each pass may go through bad swaps on the way
 * to a better split, which lets it climb out of some local optima.
 */
export function solve(graph, { maxPasses = 50 } = {}) {
  const n = graph.nodes.length;
  const nb = neighbours(graph);
  const trace = createTrace(1500);
  const side = Array.from({ length: n }, (_, v) => (v < Math.floor(n / 2) ? 0 : 1));
  const start = cutSize(graph, side);
  let passes = 0;
  let swaps = 0;
  trace.push({ line: 1, ...sideView(graph, side), vars: { cut: start }, note: `Start with the first ${Math.floor(n / 2)} vertices on one side: ${start} edges cut.` });

  for (;;) {
    if (passes >= maxPasses || n < 2) break;
    passes++;
    const s = [...side];
    const D = Array.from({ length: n }, (_, v) => {
      let d = 0;
      for (const w of nb[v]) d += s[w] !== s[v] ? 1 : -1;
      return d;
    });
    const locked = new Array(n).fill(false);
    const pairs = [];
    trace.push({ line: 3, ...sideView(graph, s), nodeLabel: Object.fromEntries(D.map((d, v) => [v, `D ${d}`])), vars: { pass: passes, cut: cutSize(graph, s) }, note: `Pass ${passes}: D[v] is how many cut edges moving v alone would remove, minus how many it would add.` });
    for (;;) {
      let best = null;
      for (let a = 0; a < n; a++) {
        if (locked[a] || s[a] !== 0) continue;
        for (let b = 0; b < n; b++) {
          if (locked[b] || s[b] !== 1) continue;
          const g = D[a] + D[b] - (nb[a].has(b) ? 2 : 0);
          if (!best || g > best.g) best = { a, b, g };
        }
      }
      if (!best) break;
      const { a, b, g } = best;
      s[a] = 1;
      s[b] = 0;
      locked[a] = locked[b] = true;
      pairs.push(best);
      for (const v of [a, b])
        for (const w of nb[v]) {
          if (locked[w]) continue;
          // w's relation to v flipped: same side ↔ other side.
          D[w] += s[w] === s[v] ? -2 : 2;
        }
      const locks = Object.fromEntries(locked.map((x, v) => [v, x ? 'done' : null]).filter(([, x]) => x));
      trace.push({ line: 6, ...sideView(graph, s), nodeClass: { ...locks, [a]: 'hot', [b]: 'hot' }, vars: { pass: passes, gain: g, 'pretend cut': cutSize(graph, s) }, note: `Pretend to swap ${label(graph, a)} and ${label(graph, b)}: gain ${g}.` });
    }
    let total = 0;
    let bestTotal = 0;
    let k = 0;
    pairs.forEach((p, i) => {
      total += p.g;
      if (total > bestTotal) {
        bestTotal = total;
        k = i + 1;
      }
    });
    trace.push({ line: 7, ...sideView(graph, side), vars: { pass: passes, 'best k': k, 'total gain': bestTotal }, list: pairs.map((p, i) => ({ text: `${label(graph, p.a)}↔${label(graph, p.b)} ${p.g >= 0 ? '+' : ''}${p.g}`, cls: i < k ? 'good' : 'muted' })), listTitle: 'Pretend swaps (gain)', note: k ? `The first ${k} swap${k === 1 ? '' : 's'} together gain ${bestTotal}.` : 'No run of swaps gains anything.' });
    if (bestTotal <= 0) break;
    for (let i = 0; i < k; i++) {
      side[pairs[i].a] = 1;
      side[pairs[i].b] = 0;
    }
    swaps += k;
    trace.push({ line: 8, ...sideView(graph, side), vars: { pass: passes, cut: cutSize(graph, side) }, note: `Swap them for real: ${cutSize(graph, side)} edges cut.` });
  }
  const cut = cutSize(graph, side);
  return {
    side,
    cut,
    summary: { 'Edges cut': cut, Passes: passes, Swaps: swaps },
    stats: { passes, swaps, start },
    trace: trace.finish({ line: 9, ...sideView(graph, side), vars: { passes, swaps, cut }, note: `No pass improves it further. ${cut} edges cut (the starting split cut ${start}).` }),
  };
}
