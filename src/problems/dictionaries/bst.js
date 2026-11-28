// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
import { createTrace } from '../../lib/trace.js';
import { operations, answerFor, stepOf } from './common.js';
import { snapshot, measure } from './bst-common.js';

export const meta = { id: 'bst', name: 'Binary search tree (unbalanced)' };

export const pseudocode = [
  'find(k): start at the root; go left if k is smaller, right if larger; stop at k or at an empty link',
  'insert(k): if find(k) ends at an empty link, hang a new node holding k there',
  'delete(k): if the node has two children, copy in its successor (the smallest key on its right) and delete that instead',
  '    otherwise replace the node by its only child (or by nothing)',
  'return the answers',
];

/** Search, insert and delete each follow one root-to-leaf path: O(height), which is O(log n) for random keys and O(n) for sorted ones. */
export function solve(input) {
  const trace = createTrace(1500);
  const answers = (input.rows ?? []).map(() => null);
  let root = null;
  let comparisons = 0;
  // Walk down from the root; returns the path of keys and the parent link where k is or would be.
  const descend = (k) => {
    const path = [];
    let parent = null;
    let n = root;
    while (n) {
      path.push(n.key);
      comparisons++;
      if (k === n.key) break;
      parent = n;
      n = k < n.key ? n.left : n.right;
    }
    return { n, parent, path };
  };
  const replaceChild = (parent, old, next) => {
    if (!parent) root = next;
    else if (parent.left === old) parent.left = next;
    else parent.right = next;
  };
  for (const o of operations(input)) {
    const before = comparisons;
    const { n, parent, path } = descend(o.key);
    const cmp = comparisons - before;
    let line = 1;
    let extra = '';
    if (o.op === 'insert') {
      line = 2;
      if (!n) {
        const node = { key: o.key, left: null, right: null };
        if (!parent) root = node;
        else if (o.key < parent.key) parent.left = node;
        else parent.right = node;
        path.push(o.key);
      }
      answers[o.row] = answerFor.insert(!n);
    } else if (o.op === 'delete') {
      line = 3;
      if (n) {
        if (n.left && n.right) {
          let sp = n;
          let succ = n.right;
          while (succ.left) {
            sp = succ;
            succ = succ.left;
          }
          n.key = succ.key;
          replaceChild(sp, succ, succ.right);
          extra = ` Its successor ${succ.key} took its place.`;
        } else {
          line = 4;
          replaceChild(parent, n, n.left ?? n.right);
        }
      }
      answers[o.row] = answerFor.delete(!!n);
    } else answers[o.row] = answerFor.find(!!n);
    const hit = o.op === 'insert' ? !n : !!n;
    trace.push(stepOf(input, answers, o.row, { line, tree: snapshot(root, o.op === 'delete' ? [] : path, hit ? 'good' : 'bad'), vars: { comparisons, height: measure(root) }, note: `${o.op} ${o.key}: ${cmp} comparison${cmp === 1 ? '' : 's'} on the way down, ${answers[o.row]}.${extra}` }));
  }
  const h = measure(root);
  return {
    answers,
    summary: { Comparisons: comparisons, Height: h },
    trace: trace.finish(stepOf(input, answers, -1, { line: 5, tree: snapshot(root), vars: { comparisons, height: h }, note: `${comparisons} key comparisons; the tree ended with height ${h}.` })),
  };
}
