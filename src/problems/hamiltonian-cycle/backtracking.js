// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { neighbours, label } from '../vertex-cover/graph-sets.js';
import { cycleEdges, pathEdges } from './cycle.js';

export const meta = { id: 'backtracking', name: 'Backtracking search', exact: true, maxN: 60 };

export const pseudocode = [
  'path ← [first vertex]',
  'extend(path):',
  '    if path holds every vertex: return (last joined to first)',
  '    for each unused neighbour w of the last vertex:',
  '        add w to path; if extend(path): return true',
  '        remove w from path   (dead end: back up)',
  '    return false',
  'if extend(path): return the cycle, else: no cycle exists',
];

const BUDGET = 3_000_000;

/** Depth-first search over simple paths from the first vertex. */
export function solve(graph) {
  const n = graph.nodes.length;
  if (n > meta.maxN) return { error: `Backtracking is limited to ${meta.maxN} vertices (${n} given).` };
  const nb = neighbours(graph).map((s) => [...s].sort((a, b) => a - b));
  const trace = createTrace(1500);
  if (n < 3) return none(graph, trace, 0, 0, n === 0 ? 'The graph is empty.' : 'A cycle needs at least three vertices.');
  const used = new Array(n).fill(false);
  const path = [0];
  used[0] = true;
  let extensions = 0;
  let backtracks = 0;
  let gaveUp = false;
  const view = (extra) => ({ pathEdges: pathEdges(graph, path), nodeClass: Object.fromEntries(path.map((v) => [v, 'chosen'])), order: [...path], vars: { length: path.length, extensions, backtracks }, ...extra });
  trace.push(view({ line: 1, current: 0, note: `Start at ${label(graph, 0)}. Any Hamiltonian cycle passes through it.` }));

  function extend() {
    if (path.length === n) return nb[path[n - 1]].includes(0);
    const last = path[path.length - 1];
    for (const w of nb[last]) {
      if (used[w]) continue;
      if (++extensions > BUDGET) {
        gaveUp = true;
        return false;
      }
      used[w] = true;
      path.push(w);
      trace.push(view({ line: 5, current: w, note: `Extend to ${label(graph, w)} (${path.length} of ${n}).` }));
      if (extend()) return true;
      if (gaveUp) return false;
      path.pop();
      used[w] = false;
      backtracks++;
      trace.push(view({ line: 6, current: last, note: `Nothing works after ${label(graph, w)}; back up to ${label(graph, last)}.` }));
    }
    return false;
  }
  const found = extend();
  if (gaveUp) return { error: `Backtracking gave up after ${BUDGET.toLocaleString()} extensions. Try a smaller graph.` };
  if (!found) return none(graph, trace, extensions, backtracks, `Every path from ${label(graph, 0)} was tried: no Hamiltonian cycle exists.`);
  const cycle = [...path];
  return {
    cycle,
    found: true,
    summary: { 'Cycle found': 'yes', Extensions: extensions, 'Back-ups': backtracks },
    stats: { extensions, backtracks },
    trace: trace.finish({ line: 8, pathEdges: cycleEdges(graph, cycle), nodeClass: Object.fromEntries(cycle.map((v) => [v, 'chosen'])), order: cycle, vars: { extensions, backtracks }, note: `Found a cycle through all ${n} vertices after ${extensions} extensions.` }),
  };
}

function none(graph, trace, extensions, backtracks, note) {
  return {
    cycle: [],
    found: false,
    summary: { 'Cycle found': 'no', Extensions: extensions, 'Back-ups': backtracks },
    stats: { extensions, backtracks },
    trace: trace.finish({ line: 8, vars: { extensions, backtracks }, note }),
  };
}
