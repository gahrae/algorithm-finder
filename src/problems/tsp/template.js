// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Starting code and reference notes for the draft page (/author/).

export const codeTemplate = `// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { distanceMatrix, tourLength } from './geometry.js';
import { createTrace } from '../../lib/trace.js';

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
`;

export const codeNotes = {
    signature: 'solve(points) where points is [{ x, y }, ...]',
    returns: ['tour: array of point indices, each exactly once', 'length: total length of the closed tour', 'trace: from createTrace(), ended with trace.finish(...)', 'stats: any numbers worth showing', 'or { error: "message" } to refuse an input'],
    step: ['line: pseudocode line (1-based) being run', 'note: one sentence shown under the picture', 'vars: { name: value } shown under the note', 'tour: closed tour to draw', 'path: open path to draw', 'ghost: faint tour (e.g. best so far)', 'edges: [[i, j], ...] tree edges', 'candidate: [i, j] dashed edge being considered', 'candidates / removed: lists of [i, j]', 'highlight: [i, ...] points to highlight'],
    helpers: ['./geometry.js: dist, distanceMatrix, tourLength, isValidTour, primMST', '../../lib/trace.js: createTrace', 'Other TSP algorithms, e.g. import { solve as nearestNeighbour } from \'./nearest-neighbour.js\''],
  };
