// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { parse, view, litText, makeTrace, answerText } from './cnf.js';

export const meta = { id: 'two-sat', name: '2-SAT by implication graph' };

export const pseudocode = [
  'for each clause (a ∨ b): add edges ¬a → b and ¬b → a',
  'find the strongly connected components (Tarjan)',
  'if some x and ¬x are in the same component: return unsatisfiable',
  'for each x: set x true if its component comes later in topological order than the component of ¬x',
  'return satisfiable, with that assignment',
];

// Literal l as a vertex: x_v is 2(v − 1), ¬x_v is 2(v − 1) + 1.
const node = (l) => 2 * (Math.abs(l) - 1) + (l > 0 ? 0 : 1);
const nodeText = (u) => litText((u & 1 ? -1 : 1) * ((u >> 1) + 1));

/** Linear time for clauses with at most two literals each (Aspvall, Plass and Tarjan). */
export function solve(input) {
  const { clauses, n } = parse(input);
  if (clauses.some((c) => c.length > 2)) return { error: 'Only works when every clause has at most two literals (2-SAT).' };
  const trace = makeTrace();
  const empty = clauses.findIndex((c) => c.length === 0);
  if (empty >= 0) return { satisfiable: false, assignment: null, summary: { Answer: answerText(false), 'Implication edges': 0 }, trace: trace.finish(view(clauses, [], n, { line: 3, hot: [empty], note: 'An empty clause can never be true.' })) };
  const adj = Array.from({ length: 2 * n }, () => []);
  const edgeList = [];
  clauses.forEach((c, i) => {
    // A one-literal clause (a) is (a ∨ a): a single edge ¬a → a.
    const [a, b = c[0]] = c;
    const edges = a === b ? [[-a, a]] : [[-a, b], [-b, a]];
    for (const [from, to] of edges) {
      adj[node(from)].push(node(to));
      edgeList.push(`${litText(from)} → ${litText(to)}`);
    }
    trace.push(() => view(clauses, [], n, { line: 1, hot: [i], note: `Clause ${i + 1}: if ${litText(-a)} then ${litText(b)}, and if ${litText(-b)} then ${litText(a)}.`, list: edgeList.slice(-12), listTitle: 'Latest edges' }));
  });
  // Tarjan's algorithm, iterative. Components are numbered in reverse topological order.
  const N = 2 * n;
  const index = new Array(N).fill(-1);
  const low = new Array(N).fill(0);
  const comp = new Array(N).fill(-1);
  const onStack = new Array(N).fill(false);
  const stack = [];
  let counter = 0;
  let comps = 0;
  for (let s = 0; s < N; s++) {
    if (index[s] >= 0) continue;
    const work = [[s, 0]];
    index[s] = low[s] = counter++;
    stack.push(s);
    onStack[s] = true;
    while (work.length) {
      const top = work[work.length - 1];
      const [u, k] = top;
      if (k < adj[u].length) {
        top[1]++;
        const w = adj[u][k];
        if (index[w] < 0) {
          index[w] = low[w] = counter++;
          stack.push(w);
          onStack[w] = true;
          work.push([w, 0]);
        } else if (onStack[w]) low[u] = Math.min(low[u], index[w]);
      } else {
        work.pop();
        if (work.length) low[work[work.length - 1][0]] = Math.min(low[work[work.length - 1][0]], low[u]);
        if (low[u] === index[u]) {
          const members = [];
          let w;
          do {
            w = stack.pop();
            onStack[w] = false;
            comp[w] = comps;
            members.push(w);
          } while (w !== u);
          trace.push(() => view(clauses, [], n, { line: 2, note: `Component ${comps + 1}: ${members.map(nodeText).join(', ')}.`, list: members.map(nodeText), listTitle: `Component ${comps + 1}` }));
          comps++;
        }
      }
    }
  }
  for (let v = 1; v <= n; v++) {
    if (comp[node(v)] === comp[node(-v)]) {
      return {
        satisfiable: false,
        assignment: null,
        summary: { Answer: answerText(false), 'Implication edges': edgeList.length },
        trace: trace.finish(view(clauses, [], n, { line: 3, note: `x${v} and ¬x${v} imply each other, so no assignment works.`, vars: { components: comps } })),
      };
    }
  }
  const assign = [undefined];
  for (let v = 1; v <= n; v++) assign.push(comp[node(v)] < comp[node(-v)]);
  trace.push(() => view(clauses, assign, n, { line: 4, note: 'Each variable takes the value whose component comes later in topological order (Tarjan numbers those first).', vars: { components: comps } }));
  return { satisfiable: true, assignment: assign, summary: { Answer: answerText(true), 'Implication edges': edgeList.length }, trace: trace.finish(view(clauses, assign, n, { line: 5, note: 'Satisfiable.', vars: { components: comps } })) };
}
