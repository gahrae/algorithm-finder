// Starting points for the authoring page, and the reference notes shown
// beside the code editor.

const HEADER = `// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
`;

export const codeTemplates = {
  tsp: `${HEADER}import { distanceMatrix, tourLength } from './geometry.js';
import { createTrace } from '../trace.js';

export const meta = {
  id: 'my-algorithm',
  name: 'My algorithm',
  exact: false, // true if it always finds the optimal tour
  maxN: 1000, // refuse inputs larger than this
};

export const pseudocode = [
  'tour ← [city 0]',
  'while some city is not in the tour:',
  '    add the next city (describe your rule here)',
  'return tour',
];

export function solve(points) {
  const n = points.length;
  if (n > meta.maxN) return { error: \`Limited to \${meta.maxN} points.\` };
  const d = distanceMatrix(points);
  const trace = createTrace(1500);
  if (n === 0) return { tour: [], length: 0, trace: trace.finish({ line: 4, note: 'No points.' }), stats: {} };

  const tour = [0];
  trace.push({ line: 1, path: [...tour], note: 'Start at city 0.' });
  for (let v = 1; v < n; v++) {
    // Replace this with your algorithm's rule.
    tour.push(v);
    trace.push({ line: 3, path: [...tour], highlight: [v], note: \`Add city \${v}.\` });
  }

  const length = tourLength(tour, d);
  return {
    tour,
    length,
    trace: trace.finish({ line: 4, tour, vars: { length: length.toFixed(1) }, note: \`Done. Length \${length.toFixed(1)}.\` }),
    stats: {},
  };
}
`,
  'shortest-path': `${HEADER}import { adjacency, pathTo } from './graph.js';
import { createTrace } from '../trace.js';

export const meta = {
  id: 'my-algorithm',
  name: 'My algorithm',
  weights: 'non-negative only', // shown on the page
};

export const pseudocode = [
  'dist[s] ← 0; every other dist ← ∞',
  'repeat until nothing changes:',
  '    for each edge u → v with weight w:',
  '        if dist[u] + w < dist[v]: dist[v] ← dist[u] + w; prev[v] ← u',
  'return dist, prev',
];

export function solve(graph, s, t) {
  const n = graph.nodes.length;
  const adj = adjacency(graph);
  const dist = new Array(n).fill(Infinity);
  const prev = new Array(n).fill(-1);
  const prevEdge = new Array(n).fill(-1); // edge ids, so the view can draw the tree
  const trace = createTrace(1500);
  let relaxations = 0;

  dist[s] = 0;
  trace.push({ line: 1, dist: [...dist], note: 'Start.' });
  for (let changed = true, round = 0; changed && round < n; round++) {
    changed = false;
    for (let u = 0; u < n; u++) {
      for (const a of adj[u]) {
        relaxations++;
        if (dist[u] + a.w < dist[a.v]) {
          dist[a.v] = dist[u] + a.w;
          prev[a.v] = u;
          prevEdge[a.v] = a.id;
          changed = true;
          trace.push({ line: 4, current: u, edge: a.id, dist: [...dist], prev: [...prevEdge], note: \`\${a.v} improves to \${dist[a.v]}.\` });
        }
      }
    }
  }

  const path = pathTo(prev, s, t);
  return {
    dist,
    prev,
    path,
    distance: dist[t],
    trace: trace.finish({ line: 5, dist: [...dist], prev: [...prevEdge], path, note: \`Distance \${dist[t]}.\` }),
    stats: { relaxations },
  };
}
`,
};

/** What solve() must return and what a trace step may contain, per problem. */
export const codeNotes = {
  tsp: {
    signature: 'solve(points) where points is [{ x, y }, ...]',
    returns: ['tour: array of point indices, each exactly once', 'length: total length of the closed tour', 'trace: from createTrace(), ended with trace.finish(...)', 'stats: any numbers worth showing', 'or { error: "message" } to refuse an input'],
    step: ['line: pseudocode line (1-based) being run', 'note: one sentence shown under the picture', 'vars: { name: value } shown under the note', 'tour: closed tour to draw', 'path: open path to draw', 'ghost: faint tour (e.g. best so far)', 'edges: [[i, j], ...] tree edges', 'candidate: [i, j] dashed edge being considered', 'candidates / removed: lists of [i, j]', 'highlight: [i, ...] points to highlight'],
    helpers: ['./geometry.js: dist, distanceMatrix, tourLength, isValidTour, primMST', '../trace.js: createTrace', 'Other TSP algorithms, e.g. import { solve as nearestNeighbour } from \'./nearest-neighbour.js\''],
  },
  'shortest-path': {
    signature: 'solve(graph, s, t) where graph is { nodes: [{ x, y, label }], edges: [{ u, v, w }], directed }',
    returns: ['dist: distance to every vertex (Infinity if unreachable)', 'prev: previous vertex on the best path (-1 if none)', 'path: vertex list from s to t ([] if unreachable)', 'distance: dist[t]', 'trace: from createTrace(), ended with trace.finish(...)', 'stats: { settled, relaxations } are shown in the results table', 'optional: warning, negativeCycle, hops, or { error: "message" }'],
    step: ['line: pseudocode line (1-based) being run', 'note: one sentence shown under the picture', 'vars: { name: value }', 'dist: copy of the distance array', 'prev: copy of the predecessor EDGE ids (draws the tree)', 'current: vertex being processed', 'edge: edge id being relaxed', 'settled / frontier: vertex lists', 'path: final path', 'cycle: vertices on a negative cycle', 'order: vertices in processing order'],
    helpers: ['./graph.js: arcs, adjacency (arcs carry id, u, v, w), hasNegativeEdge, straightLine, pathTo, pathWeight', '../../lib/heap.js: MinHeap (push(key, value), pop(), size)', '../trace.js: createTrace'],
  },
};

export function blankContent(problem) {
  return {
    id: 'my-algorithm',
    problem,
    name: 'My algorithm',
    primarySource: '',
    summary: '',
    intuition: [''],
    complexity: { time: '', space: '', reasoning: '' },
    guarantee: '',
    exact: false,
    ease: '',
    chooseWhen: '',
    ...(problem === 'shortest-path' ? { weights: '' } : {}),
    worksWell: [],
    fallsShort: [],
    correctness: '',
    history: '',
    learnMore: [],
  };
}

export function slugify(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Point meta.id / meta.name in the code at new values, if the pattern is there. */
export function syncMeta(code, { id, name }) {
  let out = code;
  if (id !== undefined) out = out.replace(/(export const meta\s*=\s*\{[^}]*?\bid:\s*)(['"])[^'"]*\2/, `$1'${id}'`);
  if (name !== undefined) out = out.replace(/(export const meta\s*=\s*\{[^}]*?\bname:\s*)(['"])((?:\\.|(?!\2).)*)\2/, (_, pre) => `${pre}'${name.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`);
  return out;
}
