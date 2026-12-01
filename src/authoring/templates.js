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

/**
 * Starting code for an Everyday JavaScript entry: a built-in the problem's
 * "Start here" advice recommends, run on the same input as the algorithms.
 */
export function everydayTemplate(pm) {
  return `${HEADER}import { createTrace } from '../../lib/trace.js';

export const meta = { id: 'builtin-my-feature', name: 'Built-in feature', everyday: true };

export const pseudocode = [
  'the call to the built-in, written as you would write it',
  'return the answer',
];

// Not an algorithm: this shows the built-in that the "Start here" advice
// recommends, on the same input every algorithm on this page receives
// (input kind: ${pm.kind}). Return the answer fields this problem checks (copy
// an existing algorithm to see them). A step or two of trace is enough.
export function solve(input) {
  const trace = createTrace(10);
  trace.push({ line: 1, note: 'Call the built-in.' });
  return {
    summary: { Answer: '?' }, // columns in the results table
    trace: trace.finish({ line: 2, note: 'Done.' }),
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

/** Fields only an Everyday JavaScript entry has, and the only fields it keeps. */
export const EVERYDAY_FIELDS = ['id', 'problem', 'name', 'everyday', 'builtin', 'primarySource', 'summary', 'notes', 'example', 'draftedBy'];

export function blankContent(problem, { weights = false, everyday = false } = {}) {
  return {
    id: everyday ? 'builtin-my-feature' : 'my-algorithm',
    problem,
    name: everyday ? 'Built-in feature' : 'My algorithm',
    ...(everyday ? { everyday: true } : {}),
    builtin: '',
    notes: [''],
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

/** Point meta.id / meta.name (and the everyday flag) in the code at new values, if the pattern is there. */
export function syncMeta(code, { id, name, everyday }) {
  let out = code;
  if (everyday !== undefined) {
    out = out.replace(/export const meta\s*=\s*\{[^}]*\}/, (block) => {
      const has = /\beveryday:\s*true\b/.test(block);
      if (everyday && !has) return block.replace(/(\bname:\s*(['"])(?:\\.|(?!\2).)*\2)/, '$1, everyday: true');
      if (!everyday && has) {
        const once = block.replace(/,\s*everyday:\s*true\b/, '');
        return once !== block ? once : block.replace(/\beveryday:\s*true\s*,\s*/, '');
      }
      return block;
    });
  }
  if (id !== undefined) out = out.replace(/(export const meta\s*=\s*\{[^}]*?\bid:\s*)(['"])[^'"]*\2/, `$1'${id}'`);
  if (name !== undefined) out = out.replace(/(export const meta\s*=\s*\{[^}]*?\bname:\s*)(['"])((?:\\.|(?!\2).)*)\2/, (_, pre) => `${pre}'${name.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`);
  return out;
}
