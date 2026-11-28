// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { incident, maxDegree, countColours, colourLabels, edgeName, label, hasLoop, hasParallel, LOOP_ERROR } from './common.js';

export const meta = { id: 'misra-gries', name: 'Misra–Gries (Δ + 1 colours)' };

export const pseudocode = [
  'colours available: 1 .. Δ + 1, where Δ is the largest degree',
  'for each uncoloured edge xv:',
  '    fan ← [v, then neighbours f of x whose edge xf has a colour free at the previous fan vertex]',
  '    c ← a colour free at x; d ← a colour free at the last fan vertex',
  '    swap c and d along the path from x that uses only colours c and d',
  '    w ← the first fan vertex where d is free and the fan up to w is still a fan',
  "    shift colours down the fan up to w (xf₁ takes xf₂'s colour, and so on)",
  '    colour xw with d',
  'return colour',
];

/**
 * Misra and Gries (1992): colour every edge of a simple graph with at most
 * Δ + 1 colours, as Vizing's theorem promises. O(V · E).
 */
export function solve(graph) {
  if (hasLoop(graph)) return { error: LOOP_ERROR };
  if (hasParallel(graph)) return { error: 'Misra–Gries needs a simple graph: two edges join the same pair of vertices. Remove one.' };
  const n = graph.nodes.length;
  const m = graph.edges.length;
  const inc = incident(graph);
  const D = maxDegree(graph);
  const colors = new Array(m).fill(-1);
  // at[x].get(c) = id of the edge at x with colour c
  const at = Array.from({ length: n }, () => new Map());
  const edgeTo = Array.from({ length: n }, () => new Map()); // edgeTo[x].get(y) = edge id
  graph.edges.forEach((e, i) => {
    edgeTo[e.u].set(e.v, i);
    edgeTo[e.v].set(e.u, i);
  });
  const other = (i, x) => (graph.edges[i].u === x ? graph.edges[i].v : graph.edges[i].u);
  const isFree = (x, c) => !at[x].has(c);
  const freeAt = (x) => {
    for (let c = 0; c <= D; c++) if (isFree(x, c)) return c;
    throw new Error('no free colour'); // cannot happen: x has at most Δ edges and one is uncoloured
  };
  const setColour = (i, c) => {
    const e = graph.edges[i];
    if (colors[i] >= 0) {
      at[e.u].delete(colors[i]);
      at[e.v].delete(colors[i]);
    }
    colors[i] = c;
    if (c >= 0) {
      at[e.u].set(c, i);
      at[e.v].set(c, i);
    }
  };

  const trace = createTrace(1500);
  let inversions = 0;
  let rotations = 0;
  const snap = (extra) => trace.push({ edgeColors: [...colors], edgeLabel: colourLabels(colors), ...extra });
  snap({ line: 1, vars: { Δ: D }, note: `Largest degree Δ = ${D}, so colours 1 to ${D + 1} are allowed.` });

  for (let i0 = 0; i0 < m; i0++) {
    const x = graph.edges[i0].u;
    const v = graph.edges[i0].v;
    // 1. A maximal fan of x starting at v.
    const fan = [v];
    const inFan = new Set([v]);
    for (let grown = true; grown; ) {
      grown = false;
      const last = fan[fan.length - 1];
      for (const j of inc[x]) {
        const f = other(j, x);
        if (inFan.has(f) || colors[j] < 0 || !isFree(last, colors[j])) continue;
        fan.push(f);
        inFan.add(f);
        grown = true;
        break;
      }
    }
    const fanEdges = fan.map((f) => edgeTo[x].get(f));
    snap({ line: 3, edge: i0, current: x, edgeLabel: { ...colourLabels(colors), [i0]: '?' }, nodeClass: Object.fromEntries(fan.map((f) => [f, 'accent'])), edgeClass: Object.fromEntries(fanEdges.map((j) => [j, 'hot'])), note: `Edge ${edgeName(graph, i0)}. Fan of ${label(graph, x)}: ${fan.map((f) => label(graph, f)).join(', ')}.` });

    // 2. Free colours c (at x) and d (at the end of the fan).
    const c = freeAt(x);
    const d = freeAt(fan[fan.length - 1]);

    // 3. Swap c and d on the path from x that alternates d, c, d, ...
    if (c !== d) {
      const path = [];
      let y = x;
      let want = d;
      const seen = new Set();
      while (at[y].has(want)) {
        const j = at[y].get(want);
        if (seen.has(j)) break;
        seen.add(j);
        path.push(j);
        y = other(j, y);
        want = want === d ? c : d;
      }
      if (path.length) {
        inversions++;
        for (const j of path) colors[j] = colors[j] === c ? -2 : -3; // mark, then recolour
        for (const j of path) {
          const e = graph.edges[j];
          at[e.u].delete(c); at[e.u].delete(d); at[e.v].delete(c); at[e.v].delete(d);
        }
        for (const j of path) {
          const nc = colors[j] === -2 ? d : c;
          colors[j] = -1;
          setColour(j, nc);
        }
        snap({ line: 5, current: x, edgeLabel: { ...colourLabels(colors), [i0]: '?' }, edgeClass: Object.fromEntries(path.map((j) => [j, 'hot'])), note: `Swap colours ${c + 1} and ${d + 1} along the ${path.length}-edge path that starts at ${label(graph, x)}. Now ${d + 1} is free at ${label(graph, x)}.` });
      }
    }

    // 4. First w such that fan[0..w] is still a fan and d is free at fan[w].
    let w = -1;
    for (let k = 0; k < fan.length; k++) {
      if (k > 0) {
        const ck = colors[fanEdges[k]];
        if (ck < 0 || !isFree(fan[k - 1], ck)) break;
      }
      if (isFree(fan[k], d)) {
        w = k;
        break;
      }
    }
    if (w < 0) throw new Error('Misra–Gries: no fan vertex with d free'); // the proof rules this out

    // 5. Rotate the fan up to w, then colour x–fan[w] with d.
    for (let k = 0; k < w; k++) {
      const next = colors[fanEdges[k + 1]];
      setColour(fanEdges[k + 1], -1);
      setColour(fanEdges[k], next);
    }
    if (w > 0) rotations++;
    setColour(fanEdges[w], d);
    snap({ line: 8, edge: fanEdges[w], current: x, vars: { colours: countColours(colors) }, note: w > 0 ? `Shift colours down the fan to ${label(graph, fan[w])}, then give ${label(graph, x)}–${label(graph, fan[w])} colour ${d + 1}.` : `Give ${edgeName(graph, i0)} colour ${d + 1}.` });
  }
  const k = countColours(colors);
  return {
    colors,
    colours: k,
    summary: { Colours: k, 'Path swaps': inversions, 'Fan shifts': rotations },
    trace: trace.finish({ line: 9, edgeColors: [...colors], edgeLabel: colourLabels(colors), vars: { Δ: D }, note: `${k} colour${k === 1 ? '' : 's'}; the lower bound is Δ = ${D}.` }),
  };
}
