// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for the dictionary page: reading the list of operations,
// the answers every implementation must give, and the operation chips shown
// under each trace step.

const OPS = { insert: 'insert', add: 'insert', put: 'insert', i: 'insert', find: 'find', get: 'find', search: 'find', f: 'find', delete: 'delete', remove: 'delete', del: 'delete', d: 'delete' };

/** "insert 42" -> { op: 'insert', key: 42 }; anything else -> null. */
export function parseOp(text) {
  const m = String(text ?? '').trim().toLowerCase().match(/^([a-z]+)\s+(-?\d+)$/);
  if (!m || !OPS[m[1]]) return null;
  return { op: OPS[m[1]], key: Number(m[2]) };
}

/** The operations in the input, with their row numbers. Rows that don't parse are skipped. */
export function operations(input) {
  return (input?.rows ?? []).map((r, row) => ({ ...parseOp(r.op), row, ok: parseOp(r.op) !== null })).filter((o) => o.ok);
}

/** What each row should answer, using JavaScript's own Map as the reference. */
export function expectedAnswers(input) {
  const m = new Map();
  const out = (input?.rows ?? []).map(() => null);
  for (const o of operations(input)) {
    if (o.op === 'insert') out[o.row] = m.has(o.key) ? 'already there' : (m.set(o.key, true), 'added');
    else if (o.op === 'find') out[o.row] = m.has(o.key) ? 'found' : 'not found';
    else out[o.row] = m.delete(o.key) ? 'deleted' : 'not found';
  }
  return out;
}

/** The operations as chips: pending ones faded, the current one marked. */
export function chips(input, current, answers) {
  // Chip backgrounds can't be recoloured, so pending operations are faded and the current one gets an arrow.
  return (input?.rows ?? []).map((r, i) => ({ text: `${i === current ? '▶ ' : ''}${r.op}${answers[i] ? ` → ${answers[i]}` : ''}`, cls: i === current ? 'hot' : answers[i] ? 'none' : 'muted' }));
}

export const answerFor = {
  insert: (isNew) => (isNew ? 'added' : 'already there'),
  find: (hit) => (hit ? 'found' : 'not found'),
  delete: (hit) => (hit ? 'deleted' : 'not found'),
};

/** A trace step with the shared fields filled in. */
export function stepOf(input, answers, current, extra) {
  return { hideTable: true, listTitle: 'Operations', list: chips(input, current, answers), ...extra };
}

/** Rows like { op: 'insert 5' } from strings. */
export const rowsOf = (lines) => lines.map((op) => ({ op }));
