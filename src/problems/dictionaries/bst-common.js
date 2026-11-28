// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Helpers shared by the two search-tree dictionaries: height, and a snapshot
// of the tree for drawing.

export const height = (n) => (n ? n.h ?? 1 + Math.max(height(n.left), height(n.right)) : 0);

/** Height by walking the tree (works whether or not nodes store it). */
export function measure(n) {
  return n ? 1 + Math.max(measure(n.left), measure(n.right)) : 0;
}

/** Snapshot for tree-view.js. path: keys on the search path; cls of the last one is `end`. */
export function snapshot(root, path = [], end = 'hot', title) {
  const nodes = {};
  const on = new Set(path);
  const last = path[path.length - 1];
  const walk = (n) => {
    if (!n) return;
    nodes[n.key] = { label: n.key, left: n.left?.key, right: n.right?.key, cls: n.key === last ? end : on.has(n.key) ? 'accent' : null };
    walk(n.left);
    walk(n.right);
  };
  walk(root);
  return { nodes, roots: root ? [root.key] : [], title: title ?? `height ${measure(root)}` };
}
