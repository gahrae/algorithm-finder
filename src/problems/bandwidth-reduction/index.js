// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// The bandwidth reduction problem's code: algorithms (display order), input
// kind, example inputs and checks. A graph stands for the non-zero pattern of
// a symmetric sparse matrix: an edge u–v means entries (u, v) and (v, u).
import * as cuthillMcKee from './cuthill-mckee.js';
import * as reverseCuthillMcKee from './reverse-cuthill-mckee.js';
import * as bruteForce from './brute-force.js';
import { neighbours, bandwidth, fillIn } from './common.js';

export const algorithms = [cuthillMcKee, reverseCuthillMcKee, bruteForce];

export { presets } from './presets.js';

export const kind = 'graph';
export const defaults = ['cuthill-mckee', 'reverse-cuthill-mckee'];
export const options = {
  weighted: false,
  directed: false,
  hint: 'Pick a mode, then click the graph. Each vertex is a row and column of a symmetric matrix; each edge is a pair of non-zeros. #1, #2, … is the new order, and the table shows the matrix in that order.',
};

const node = (x, y, label) => ({ x, y, label });
export const edgeCases = () => [
  { name: 'empty', input: { nodes: [], edges: [], directed: false } },
  { name: 'one vertex', input: { nodes: [node(300, 200, 'A')], edges: [], directed: false } },
  { name: 'no edges', input: { nodes: [node(200, 200, 'A'), node(400, 200, 'B'), node(300, 300, 'C')], edges: [], directed: false } },
  { name: 'self-loop and repeated edge', input: { nodes: [node(200, 200, 'A'), node(400, 200, 'B')], edges: [{ u: 0, v: 0, w: 1 }, { u: 0, v: 1, w: 1 }, { u: 1, v: 0, w: 1 }], directed: false } },
];

/** The answer must be an ordering of all vertices, with its bandwidth reported correctly. */
export function validate(g, res) {
  const n = g.nodes.length;
  const order = res.order ?? [];
  if (order.length !== n || new Set(order).size !== n || order.some((v) => !Number.isInteger(v) || v < 0 || v >= n)) return 'order must list every vertex exactly once';
  const b = bandwidth(neighbours(g), order);
  if (res.bandwidth !== b) return `reported bandwidth ${res.bandwidth}, but the order has bandwidth ${b}`;
  return null;
}

export function check(g, res) {
  return validate(g, res) ? { ok: false, text: 'Invalid order' } : { ok: true, text: 'Valid order' };
}

export function resultsNote(g) {
  const n = g.nodes.length;
  if (!n) return null;
  const adj = neighbours(g);
  const given = [...Array(n).keys()];
  return `${n} vertices. In the order as given (A, B, C, …) the bandwidth is ${bandwidth(adj, given)} and the fill-in is ${fillIn(adj, given)}. Fill-in counts zeros that Gaussian elimination would turn into non-zeros.`;
}
