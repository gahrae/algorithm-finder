// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for the priority queue page: reading the operations, the
// answers every implementation must give, and the chips under each step.

/** "insert 42" -> { op: 'insert', key: 42 }; "pop" -> { op: 'pop' }; else null. */
export function parseOp(text) {
  const t = String(text ?? '').trim().toLowerCase();
  if (/^(pop|extract|extract-min|delete-min|remove-min|min)$/.test(t)) return { op: 'pop' };
  const m = t.match(/^(insert|push|add|i)\s+(-?\d+)$/);
  return m ? { op: 'insert', key: Number(m[2]) } : null;
}

export function operations(input) {
  return (input?.rows ?? []).map((r, row) => ({ ...parseOp(r.op), row, ok: parseOp(r.op) !== null })).filter((o) => o.ok);
}

/** Each pop's answer: the smallest key present, or 'empty'. Inserts answer 'added'. */
export function expectedAnswers(input) {
  const keys = [];
  const out = (input?.rows ?? []).map(() => null);
  for (const o of operations(input)) {
    if (o.op === 'insert') {
      keys.push(o.key);
      out[o.row] = 'added';
    } else if (!keys.length) out[o.row] = 'empty';
    else {
      let m = 0;
      for (let i = 1; i < keys.length; i++) if (keys[i] < keys[m]) m = i;
      out[o.row] = String(keys.splice(m, 1)[0]);
    }
  }
  return out;
}

export function chips(input, current, answers) {
  // Pending operations are faded and the current one gets an arrow.
  return (input?.rows ?? []).map((r, i) => ({
    text: `${i === current ? '▶ ' : ''}${r.op}${answers[i] && answers[i] !== 'added' ? ` → ${answers[i]}` : ''}`,
    cls: i === current ? 'hot' : answers[i] ? 'none' : 'muted',
  }));
}

export function stepOf(input, answers, current, extra) {
  return { hideTable: true, listTitle: 'Operations', list: chips(input, current, answers), ...extra };
}

export const rowsOf = (lines) => lines.map((op) => ({ op }));
