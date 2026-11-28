// Starting points for the authoring page, and the reference notes shown
// beside the code editor.

const HEADER = `// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
`;

/** Starting code when a problem has no template.js of its own. */
export function genericTemplate(pm) {
  return `${HEADER}import { createTrace } from '../../lib/trace.js';

export const meta = {
  id: 'my-algorithm',
  name: 'My algorithm',
};

export const pseudocode = [
  'first step',
  'repeat until done:',
  '    the main step',
  'return the answer',
];

// The input is the same object every algorithm on this page receives
// (input kind: ${pm.kind}). Copy an existing algorithm to see its shape.
export function solve(input) {
  const trace = createTrace(1500);
  trace.push({ line: 1, note: 'Start.' });
  // ... your algorithm, pushing a trace step at each interesting moment ...
  return {
    summary: { Answer: '?' }, // columns in the results table
    trace: trace.finish({ line: 4, note: 'Done.' }),
  };
}
`;
}

/** Notes shown beside the code editor when a problem has none of its own. */
export function genericNotes(pm) {
  return {
    signature: pm.kind === 'graph' ? 'solve(graph, s, t)' : 'solve(input)',
    returns: ['summary: { column: value } shown in the results table', 'trace: from createTrace(), ended with trace.finish(...)', 'or { error: "message" } to refuse an input', 'plus whatever the problem checks (see its other algorithms)'],
    step: ['line: pseudocode line (1-based) being run', 'note: one sentence shown under the drawing', 'vars: { name: value }', `drawing fields for the "${pm.kind}" kind: see src/playground/kinds/${pm.kind}.js`, 'table, list, output: see src/viz/extras.js'],
    helpers: ['../../lib/trace.js: createTrace', '../../lib/heap.js: MinHeap', '../../lib/rng.js: mulberry32 (seeded random numbers)', 'files in this problem\'s folder'],
  };
}

export function blankContent(problem, { weights = false } = {}) {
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
    ...(weights ? { weights: '' } : {}),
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
