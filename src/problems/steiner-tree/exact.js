// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { adjacency, kruskal, terminalsOf, label, answer, disconnected, negativeError, weightOf, pruneLeaves } from './common.js';

export const meta = { id: 'exact', name: 'Try every set of extra vertices', exact: true, maxOthers: 16 };

export const pseudocode = [
  'others ← the vertices that are not terminals',
  'for each subset X of others:',
  '    if the terminals plus X are connected using only edges among them:',
  '        tree ← a minimum spanning tree of those vertices',
  '        keep tree if it is the lightest so far',
  'return the lightest tree',
];

/**
 * Some optimal tree uses exactly the terminals plus some set X of other
 * vertices, and is then a minimum spanning tree of them. Trying every X is
 * exact, in O(2^k · E log E) for k non-terminals.
 */
export function solve(graph) {
  const bad = negativeError(graph);
  if (bad) return { error: bad };
  const adj = adjacency(graph);
  const terms = terminalsOf(graph);
  const trace = createTrace(1500);
  const cut = disconnected(graph, adj, terms);
  if (cut) return { error: cut };
  if (terms.length < 2) {
    trace.push({ line: 1, note: terms.length ? 'Only one terminal: nothing to connect.' : 'No terminals marked. Double-click vertices to mark them.' });
    return answer(graph, [], trace, 6, 'The empty tree.', { 'Subsets tried': 0 });
  }
  const isT = graph.nodes.map((n) => !!n.terminal);
  const others = graph.nodes.flatMap((_, v) => (isT[v] ? [] : [v]));
  const k = others.length;
  if (k > meta.maxOthers) return { error: `${k} vertices are not terminals, so there are 2^${k} subsets to try. This page stops at ${meta.maxOthers}.` };
  trace.push({ line: 1, nodeClass: Object.fromEntries(others.map((v) => [v, 'muted'])), note: `${k} non-terminal vertices: ${2 ** k} subsets to try.` });

  let best = null;
  let bestW = Infinity;
  let tried = 0;
  for (let mask = 0; mask < 2 ** k; mask++) {
    tried++;
    const keep = [...isT];
    for (let b = 0; b < k; b++) if (mask & (1 << b)) keep[others[b]] = true;
    const ids = graph.edges.flatMap((e, id) => (e.u !== e.v && keep[e.u] && keep[e.v] ? [id] : []));
    const tree = kruskal(graph, ids);
    const count = keep.filter(Boolean).length;
    if (tree.length !== count - 1) continue; // not connected
    const w = weightOf(graph, tree);
    if (w < bestW) {
      bestW = w;
      best = tree;
      trace.push({
        line: 5,
        edgeClass: Object.fromEntries(tree.map((id) => [id, 'good'])),
        nodeClass: Object.fromEntries(others.map((v) => [v, keep[v] ? 'accent' : 'muted'])),
        vars: { 'subsets tried': tried, best: w },
        note: `Extra vertices {${others.filter((v) => keep[v]).map((v) => label(graph, v)).join(', ') || 'none'}}: tree of weight ${w}, the best so far.`,
      });
    }
  }
  const tree = pruneLeaves(graph, best, isT); // zero-weight edges can leave dangling leaves
  return answer(graph, tree, trace, 6, `Optimal tree: weight ${weightOf(graph, tree)}, after trying ${tried.toLocaleString()} subsets.`, { 'Subsets tried': tried });
}
