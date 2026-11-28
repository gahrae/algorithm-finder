// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared backtracking search for an isomorphism, used by two algorithms that
// differ only in which H vertices they allow as images of each G vertex.
import { isIsomorphism, toOriginal, mappingStep, label } from './iso.js';

export const MAX_STEPS = 1_000_000;

/**
 * order: G vertices (local) in the order to map them.
 * allowed(a, x): may G vertex a map to H vertex x at all?
 */
export function backtrack(graph, g, h, order, allowed, trace, line) {
  const n = g.ids.length;
  const map = new Array(n).fill(-1);
  const used = new Array(n).fill(false);
  let steps = 0;
  let stopped = false;
  function go(i) {
    if (i === n) return true;
    const a = order[i];
    for (let x = 0; x < n; x++) {
      if (used[x] || !allowed(a, x)) continue;
      if (++steps > MAX_STEPS) {
        stopped = true;
        return false;
      }
      // Every already-mapped neighbour or non-neighbour must stay that way.
      let fits = true;
      for (let k = 0; k < i && fits; k++) {
        const b = order[k];
        if (g.adj[a][b] !== h.adj[x][map[b]]) fits = false;
      }
      map[a] = x;
      trace.push({
        line: fits ? line.fit : line.reject,
        current: g.ids[a],
        ...mappingStep(graph, g, h, map),
        vars: { 'search steps': steps, mapped: fits ? i + 1 : i },
        note: fits ? `Map ${label(graph, g.ids[a])} → ${label(graph, h.ids[x])}: consistent so far.` : `${label(graph, g.ids[a])} → ${label(graph, h.ids[x])} would break an edge or non-edge with a vertex already mapped.`,
      });
      if (fits) {
        used[x] = true;
        if (go(i + 1)) return true;
        used[x] = false;
        if (stopped) return false;
      }
      map[a] = -1;
    }
    return false;
  }
  const found = go(0);
  if (stopped) return { stopped: true, steps };
  if (found && !isIsomorphism(g, h, map)) throw new Error('search returned a non-isomorphism');
  return { found, steps, map, mapping: found ? toOriginal(g, h, map) : null };
}
