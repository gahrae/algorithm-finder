// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared parts of the union-find page: reading the operations, the right
// answers, the chips under each step and the drawing of the forest.

/** "union 3 7" / "find 3 7" (are 3 and 7 in the same set?) -> { op, p, q }; else null. */
export function parseOp(text) {
  const m = String(text ?? '').trim().toLowerCase().match(/^(union|join|merge|u|find|connected|same|f)\s+(\d+)\s+(\d+)$/);
  if (!m) return null;
  return { op: ['union', 'join', 'merge', 'u'].includes(m[1]) ? 'union' : 'find', p: Number(m[2]), q: Number(m[3]) };
}

export const sizeOf = (input) => Math.max(0, Math.min(64, Math.floor(Number(input?.n) || 0)));

/** The operations that parse and name elements 0..n−1, with their row numbers. */
export function operations(input) {
  const n = sizeOf(input);
  return (input?.rows ?? []).map((r, row) => ({ ...parseOp(r.op), row })).filter((o) => o.op && o.p < n && o.q < n);
}

/** Reference answers, by relabelling whole sets (slow but obviously right). */
export function expectedAnswers(input) {
  const label = Array.from({ length: sizeOf(input) }, (_, i) => i);
  const out = (input?.rows ?? []).map(() => null);
  for (const o of operations(input)) {
    const a = label[o.p];
    const b = label[o.q];
    if (o.op === 'find') out[o.row] = a === b ? 'same set' : 'different sets';
    else {
      out[o.row] = a === b ? 'already joined' : 'merged';
      for (let i = 0; i < label.length; i++) if (label[i] === a) label[i] = b;
    }
  }
  return out;
}

export function chips(input, current, answers) {
  return (input?.rows ?? []).map((r, i) => ({ text: `${i === current ? '▶ ' : ''}${r.op}${answers[i] ? ` → ${answers[i]}` : ''}`, cls: i === current ? 'hot' : answers[i] ? 'none' : 'muted' }));
}

/** The parent array as a forest for ../dictionaries/tree-view.js. hot: elements to highlight. */
export function forest(parent, hot = new Map()) {
  const nodes = {};
  const roots = [];
  parent.forEach((p, i) => {
    nodes[i] = { label: i, children: [], cls: hot.get(i) ?? null };
    if (p === i) roots.push(i);
  });
  parent.forEach((p, i) => {
    if (p !== i) nodes[p].children.push(i);
  });
  for (const v of Object.values(nodes)) if (!v.children.length) delete v.children;
  return { nodes, roots, title: `${roots.length} set${roots.length === 1 ? '' : 's'}` };
}

export function stepOf(input, answers, current, extra) {
  return { hideTable: true, listTitle: 'Operations', list: chips(input, current, answers), ...extra };
}

export const rowsOf = (lines) => lines.map((op) => ({ op }));

/**
 * Runs the operations with a find/union pair supplied by each method, and
 * records one step per operation. counter.accesses counts parent-array reads and writes.
 */
export function runOps(input, impl, trace, lines) {
  const answers = (input.rows ?? []).map(() => null);
  for (const o of operations(input)) {
    const before = impl.counter.accesses;
    const hot = new Map();
    let note;
    if (o.op === 'find') {
      const same = impl.connected(o.p, o.q, hot);
      answers[o.row] = same ? 'same set' : 'different sets';
      note = `find ${o.p} ${o.q}: ${answers[o.row]}`;
    } else {
      const merged = impl.union(o.p, o.q, hot);
      answers[o.row] = merged ? 'merged' : 'already joined';
      note = `union ${o.p} ${o.q}: ${answers[o.row]}`;
    }
    const cost = impl.counter.accesses - before;
    trace.push(stepOf(input, answers, o.row, { line: o.op === 'find' ? lines.find : lines.union, tree: forest(impl.parent, hot), slots: { title: impl.title, cells: [...impl.parent], marks: Object.fromEntries(hot) }, vars: { 'array accesses': impl.counter.accesses }, note: `${note}, ${cost} array access${cost === 1 ? '' : 'es'}.` }));
  }
  return answers;
}

export function result(input, impl, answers, trace, line) {
  const sets = impl.parent.filter((p, i) => p === i).length;
  const height = (() => {
    let h = 0;
    for (let i = 0; i < impl.parent.length; i++) {
      let d = 0;
      for (let v = i; impl.parent[v] !== v; v = impl.parent[v]) d++;
      h = Math.max(h, d);
    }
    return h;
  })();
  return {
    answers,
    summary: { 'Array accesses': impl.counter.accesses, Sets: sets, 'Tallest tree': height },
    trace: trace.finish(stepOf(input, answers, -1, { line, tree: forest(impl.parent), slots: { title: impl.title, cells: [...impl.parent] }, vars: { 'array accesses': impl.counter.accesses }, note: `${impl.counter.accesses} array accesses in all; ${sets} set${sets === 1 ? '' : 's'} left.` })),
  };
}
