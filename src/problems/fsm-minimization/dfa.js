// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for the DFA minimization algorithms: reading the machine
// from the input rows, reachability, running strings, and drawing a step.

export const SIGMA = ['0', '1'];
export const DEAD = '∅';

const YES = new Set(['yes', 'y', 'true', '1', 'accept', '*']);

/**
 * The machine as arrays: names[i], accept[i], next[i][c] (c = 0 or 1).
 * Row 0 is the start state. A blank or unknown target goes to a rejecting
 * dead state, added at the end only when something uses it.
 */
export function parse(input) {
  const rows = input.rows ?? [];
  const names = rows.map((r, i) => String(r.state ?? '').trim() || `q${i}`);
  const index = new Map();
  names.forEach((n, i) => {
    if (!index.has(n)) index.set(n, i);
  });
  const accept = rows.map((r) => YES.has(String(r.accept ?? '').trim().toLowerCase()));
  const dead = rows.length;
  let usesDead = false;
  const target = (t) => {
    const k = index.get(String(t ?? '').trim());
    if (k !== undefined) return k;
    usesDead = true;
    return dead;
  };
  const next = rows.map((r) => [target(r.on0), target(r.on1)]);
  if (usesDead) {
    names.push(DEAD);
    accept.push(false);
    next.push([dead, dead]);
  }
  return { names, accept, next, start: names.length ? 0 : -1, rows: rows.length };
}

/** Reachable states in breadth-first order, each with a shortest word that reaches it. */
export function reachable(dfa) {
  const word = new Map();
  if (dfa.start < 0) return { order: [], word };
  const order = [dfa.start];
  word.set(dfa.start, '');
  for (let k = 0; k < order.length; k++) {
    const q = order[k];
    for (let c = 0; c < 2; c++) {
      const t = dfa.next[q][c];
      if (!word.has(t)) {
        word.set(t, word.get(q) + SIGMA[c]);
        order.push(t);
      }
    }
  }
  return { order, word };
}

/** Does the machine (from state q) accept the word? */
export function runs(dfa, word, q = dfa.start) {
  if (q < 0) return false;
  for (const ch of word) q = dfa.next[q][ch === '1' ? 1 : 0];
  return dfa.accept[q];
}

/**
 * Builds the answer from a partition of the reachable states: blocks of
 * state indices, plus the smaller machine, whose state b stands for block b.
 */
export function quotient(dfa, blocks) {
  const blockOf = new Map();
  blocks.forEach((b, i) => b.forEach((q) => blockOf.set(q, i)));
  const machine = {
    states: blocks.map((b) => label(dfa, b)),
    start: dfa.start < 0 ? -1 : blockOf.get(dfa.start),
    accept: blocks.map((b) => dfa.accept[b[0]]),
    next: blocks.map((b) => [blockOf.get(dfa.next[b[0]][0]), blockOf.get(dfa.next[b[0]][1])]),
  };
  return { blocks: blocks.map((b) => b.map((q) => dfa.names[q])), machine };
}

export const label = (dfa, block) => (block.length === 1 ? dfa.names[block[0]] : `{${block.map((q) => dfa.names[q]).join(',')}}`);

/** Row colours and notes: unreachable rows greyed, each state's block number, a hot block. */
export function marks(dfa, blocks, { hot = null, unreachable = [] } = {}) {
  const rowClass = {};
  const rowNote = {};
  for (const q of unreachable) if (q < dfa.rows) {
    rowClass[q] = 'muted';
    rowNote[q] = 'unreachable';
  }
  blocks.forEach((b, i) => b.forEach((q) => {
    if (q < dfa.rows) rowNote[q] = `block ${i + 1}`;
    if (hot !== null && hot.includes(q) && q < dfa.rows) rowClass[q] = 'hot';
  }));
  return { rowClass, rowNote };
}

/** The blocks as chips, the hot one highlighted. */
export const blockChips = (dfa, blocks, hotIndex = -1) => blocks.map((b, i) => ({ text: label(dfa, b), cls: i === hotIndex ? 'hot' : undefined }));

/** The minimized machine as a table for the final step. */
export function machineTable(machine, title = 'Minimized machine') {
  return {
    title,
    rows: machine.states.map((s, i) => (i === machine.start ? `→ ${s}` : s)),
    cols: ['accept', 'on 0', 'on 1'],
    cells: machine.states.map((_, i) => [machine.accept[i] ? 'yes' : 'no', machine.states[machine.next[i][0]], machine.states[machine.next[i][1]]]),
  };
}
