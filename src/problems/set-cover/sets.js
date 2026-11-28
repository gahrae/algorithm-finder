// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Shared helpers for the set cover and set packing pages: reading the sets
// out of the input rows and drawing a step.

/** The sets as arrays of distinct numbers, in row order. */
export function setsOf(input) {
  return (input.rows ?? []).map((r) => [...new Set(r.elements ?? [])]);
}

/** Every element that appears in some set, in increasing order. */
export function universeOf(sets) {
  return [...new Set(sets.flat())].sort((a, b) => a - b);
}

/** The label shown for set i: its name if it has one, else S1, S2, ... */
export const nameOf = (input, i) => input.rows?.[i]?.name || `S${i + 1}`;

/**
 * Row colours and notes for a step: chosen rows, the row being looked at,
 * rows ruled out, plus a note per row.
 */
export function marks({ chosen = [], hot = null, out = [], notes = {} } = {}) {
  const rowClass = {};
  for (const i of out) rowClass[i] = 'muted';
  for (const i of chosen) rowClass[i] = 'chosen';
  if (hot !== null && hot !== undefined) rowClass[hot] = 'hot';
  return { rowClass, rowNote: notes };
}

/** Chips listing elements, e.g. those still uncovered. */
export const chips = (elements, cls) => elements.map((x) => ({ text: x, cls }));
