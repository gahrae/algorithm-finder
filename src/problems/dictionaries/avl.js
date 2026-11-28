// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { operations, answerFor, stepOf } from './common.js';
import { snapshot, measure } from './bst-common.js';

export const meta = { id: 'avl', name: 'AVL tree (balanced)' };

export const pseudocode = [
  'find(k): as in a binary search tree: left if smaller, right if larger',
  'insert(k) or delete(k): as in a binary search tree, then walk back up the path',
  '    at each node, recompute its height; if its two subtrees differ in height by 2:',
  '        rotate (once, or twice if the taller grandchild is on the inside) so they differ by at most 1',
  'return the answers',
];

const ht = (n) => (n ? n.h : 0);
const fix = (n) => {
  n.h = 1 + Math.max(ht(n.left), ht(n.right));
  return n;
};

/** A binary search tree that rebalances after every change, so its height stays below about 1.44 log2 n. */
export function solve(input) {
  const trace = createTrace(1500);
  const answers = (input.rows ?? []).map(() => null);
  let root = null;
  let comparisons = 0;
  let rotations = 0;
  let rotatedAt = [];

  const rotRight = (y) => {
    const x = y.left;
    y.left = x.right;
    x.right = fix(y);
    rotations++;
    return fix(x);
  };
  const rotLeft = (x) => {
    const y = x.right;
    x.right = y.left;
    y.left = fix(x);
    rotations++;
    return fix(y);
  };
  const balance = (n) => {
    fix(n);
    const b = ht(n.left) - ht(n.right);
    if (b > 1) {
      rotatedAt.push(n.key);
      if (ht(n.left.left) < ht(n.left.right)) n.left = rotLeft(n.left);
      return rotRight(n);
    }
    if (b < -1) {
      rotatedAt.push(n.key);
      if (ht(n.right.right) < ht(n.right.left)) n.right = rotRight(n.right);
      return rotLeft(n);
    }
    return n;
  };
  const path = [];
  let hit = false;
  const insert = (n, k) => {
    if (!n) return { key: k, left: null, right: null, h: 1 };
    path.push(n.key);
    comparisons++;
    if (k === n.key) {
      hit = true;
      return n;
    }
    if (k < n.key) n.left = insert(n.left, k);
    else n.right = insert(n.right, k);
    return balance(n);
  };
  const removeMin = (n) => {
    if (!n.left) return n.right;
    n.left = removeMin(n.left);
    return balance(n);
  };
  const remove = (n, k) => {
    if (!n) return null;
    path.push(n.key);
    comparisons++;
    if (k < n.key) n.left = remove(n.left, k);
    else if (k > n.key) n.right = remove(n.right, k);
    else {
      hit = true;
      if (!n.left || !n.right) return n.left ?? n.right;
      let succ = n.right;
      while (succ.left) succ = succ.left;
      const right = removeMin(n.right);
      n = { key: succ.key, left: n.left, right, h: 1 };
    }
    return balance(n);
  };
  const find = (k) => {
    let n = root;
    while (n) {
      path.push(n.key);
      comparisons++;
      if (k === n.key) return true;
      n = k < n.key ? n.left : n.right;
    }
    return false;
  };

  for (const o of operations(input)) {
    path.length = 0;
    rotatedAt = [];
    hit = false;
    const before = comparisons;
    let line = 1;
    if (o.op === 'insert') {
      line = 2;
      root = insert(root, o.key);
      answers[o.row] = answerFor.insert(!hit);
      if (!hit) path.push(o.key);
    } else if (o.op === 'delete') {
      line = 2;
      root = remove(root, o.key);
      answers[o.row] = answerFor.delete(hit);
    } else answers[o.row] = answerFor.find(find(o.key));
    if (rotatedAt.length) line = 4;
    const cmp = comparisons - before;
    const ok = o.op === 'insert' ? !hit : answers[o.row] !== 'not found';
    const rot = rotatedAt.length ? ` Rebalanced at ${rotatedAt.join(', ')}.` : '';
    trace.push(stepOf(input, answers, o.row, { line, tree: snapshot(root, o.op === 'delete' || rotatedAt.length ? [] : path, ok ? 'good' : 'bad'), vars: { comparisons, rotations, height: ht(root) }, note: `${o.op} ${o.key}: ${cmp} comparison${cmp === 1 ? '' : 's'}, ${answers[o.row]}.${rot}` }));
  }
  const h = measure(root);
  return {
    answers,
    summary: { Comparisons: comparisons, Height: h, Rotations: rotations },
    trace: trace.finish(stepOf(input, answers, -1, { line: 5, tree: snapshot(root), vars: { comparisons, rotations, height: h }, note: `${comparisons} key comparisons and ${rotations} rotations; height ${h}.` })),
  };
}
