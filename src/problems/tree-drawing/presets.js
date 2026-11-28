// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example trees for the tree drawing page, rooted at vertex 0 (A). Each is
// given as a parent list and drawn in a rough starting position.
// Each "works well" / "falls short" claim links to one of these.

const letter = (i) => String.fromCharCode(65 + i);

/** Build a tree from parent[v] (parent[0] = -1), with a plain starting drawing by depth. */
function fromParents(parent) {
  const depth = parent.map(() => 0);
  for (let v = 1; v < parent.length; v++) depth[v] = depth[parent[v]] + 1;
  const perLevel = {};
  const nodes = parent.map((_, v) => {
    const d = depth[v];
    perLevel[d] = (perLevel[d] ?? 0) + 1;
    return { x: 40 + ((perLevel[d] * 97) % 520), y: 40 + d * 70, label: letter(v) };
  });
  const edges = parent.map((p, v) => ({ u: p, v, w: 1 })).filter((e) => e.u >= 0);
  return { nodes, edges, directed: false, scale: 0 };
}

export const presets = [
  // A small company: the left department is deep, the right one shallow.
  { id: 'org-chart', name: 'Company chart (uneven departments)', input: () => fromParents([-1, 0, 0, 0, 1, 1, 4, 4, 6, 6, 2, 3, 3, 3]) },
  // Complete binary tree with 15 vertices.
  { id: 'binary', name: 'Complete binary tree (15)', input: () => fromParents([-1, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6]) },
  // A long path on the left and a short one on the right, joined at the root.
  { id: 'lopsided', name: 'Long branch and short branch', input: () => fromParents([-1, 0, 0, 1, 2, 3, 4, 3, 2]) },
  // A root with many children, each with two or three of its own: wide and shallow.
  { id: 'bushy', name: 'Wide and shallow (18 leaves)', input: () => fromParents([-1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 3, 3, 3, 4, 4, 5, 5, 6, 6, 6, 7, 7, 7]) },
  // A random tree (17 vertices) where bending the level drawing into rings makes two edges cross.
  { id: 'deep', name: 'Deep random tree (17)', input: () => fromParents([-1, 0, 1, 2, 3, 1, 3, 5, 3, 8, 4, 5, 1, 5, 3, 2, 7]) },
  // A random tree (17 vertices) where bending the level drawing into rings makes two edges cross.
  { id: 'deep', name: 'Deep random tree (17)', input: () => fromParents([-1, 0, 1, 2, 3, 1, 3, 5, 3, 8, 4, 5, 1, 5, 3, 2, 7]) },
];
