// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { neighbours } from '../vertex-cover/graph-sets.js';
import { cutSize, sideView, sideLabels } from './partition.js';

export const meta = { id: 'spectral', name: 'Spectral bisection (Fiedler vector)', exact: false };

export const pseudocode = [
  'L ← degree matrix − adjacency matrix   (the Laplacian)',
  'x ← eigenvector of L for its 2nd-smallest eigenvalue (Fiedler)',
  '    (here: repeat x ← (cI − L)·x, minus its average, rescaled)',
  'sort the vertices by their value in x',
  'put the lower half on one side and the upper half on the other',
];

/**
 * The Fiedler vector gives each vertex a position on a line so that joined
 * vertices tend to be close. Cutting that line in the middle gives a
 * balanced split.
 */
export function solve(graph, { iterations = 10000 } = {}) {
  const n = graph.nodes.length;
  const nb = neighbours(graph).map((s) => [...s]);
  const trace = createTrace(1500);
  const deg = nb.map((a) => a.length);
  const c = 2 * Math.max(1, ...deg) + 1;
  // A fixed, uneven start so results repeat exactly.
  let x = Array.from({ length: n }, (_, i) => Math.sin(1 + 1.7 * i) + 0.01 * i);
  const project = (v) => {
    const mean = v.reduce((a, b) => a + b, 0) / (n || 1);
    const w = v.map((t) => t - mean);
    const len = Math.hypot(...w) || 1;
    return w.map((t) => t / len);
  };
  x = project(x);
  trace.push({ line: 1, nodeLabel: Object.fromEntries(deg.map((d, v) => [v, `deg ${d}`])), note: 'Each vertex gets its degree on the diagonal and −1 for each neighbour.' });
  let used = 0;
  for (let it = 1; it <= iterations && n > 1; it++) {
    // y = (cI − L) x = c·x − deg·x + (sum of neighbours' x)
    const y = x.map((xv, v) => (c - deg[v]) * xv + nb[v].reduce((s, w) => s + x[w], 0));
    const next = project(y);
    const change = Math.hypot(...next.map((t, i) => t - x[i]));
    x = next;
    used = it;
    if (it <= 5 || (it & (it - 1)) === 0) trace.push({ line: 3, nodeLabel: Object.fromEntries(x.map((t, v) => [v, t.toFixed(2)])), colors: x.map((t) => (t < 0 ? 0 : 1)), vars: { iteration: it, change: change.toExponential(1) }, note: `Iteration ${it}: numbers are each vertex's value in the estimate.` });
    if (change < 1e-10) break;
  }
  const order = [...Array(n).keys()].sort((a, b) => x[a] - x[b] || a - b);
  const side = new Array(n).fill(1);
  for (let i = 0; i < Math.floor(n / 2); i++) side[order[i]] = 0;
  const labels = Object.fromEntries(x.map((t, v) => [v, t.toFixed(2)]));
  trace.push({ line: 4, nodeLabel: labels, order, vars: { iterations: used }, note: 'Sort the vertices by their value: #1 has the lowest.' });
  const cut = cutSize(graph, side);
  return {
    side,
    cut,
    fiedler: x,
    summary: { 'Edges cut': cut, Iterations: used },
    stats: { iterations: used },
    trace: trace.finish({ line: 5, ...sideView(graph, side), nodeLabel: labels, vars: { cut, iterations: used }, note: n ? `Lower half: ${sideLabels(graph, side, 0)}. ${cut} edge${cut === 1 ? '' : 's'} cut.` : 'The graph is empty.' }),
  };
}
