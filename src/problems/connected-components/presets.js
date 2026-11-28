// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the connected components page. Each "works well" /
// "falls short" claim links to one of these. Coordinates live in a 600 x 400
// drawing area.

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const named = (xy) => xy.map(([x, y], i) => ({ x, y, label: LETTERS[i] ?? String(i) }));
const edges = (pairs) => pairs.map(([u, v]) => ({ u, v, w: 1 }));

/** Items joined when they are similar: three groups and one loner. */
function clusters() {
  const nodes = named([
    [70, 90], [180, 60], [150, 170], [60, 230], [200, 260], // A–E
    [330, 70], [450, 60], [350, 180], [470, 170], // F–I
    [300, 320], [420, 330], [530, 290], // J–L
    [550, 380 - 20], // M, alone
  ]);
  const e = edges([
    [0, 1], [0, 2], [1, 2], [2, 3], [2, 4], [3, 4],
    [5, 6], [5, 7], [6, 8], [7, 8],
    [9, 10], [10, 11],
  ]);
  return { nodes, edges: e, directed: false, scale: 0.1 };
}

/**
 * One-way streets. Ignoring direction, everything is joined up. Following
 * the arrows, you can get from the west loop to the east loop but never back.
 */
function oneWay() {
  const nodes = named([
    [70, 110], [190, 60], [180, 190], // A, B, C: west loop
    [320, 130], [440, 60], [520, 170], [410, 250], // D, E, F, G: east loop
    [120, 330], [300, 340], // H, I: a dead-end street
  ]);
  const e = edges([
    [0, 1], [1, 2], [2, 0], // west loop
    [2, 3], // one-way link east
    [3, 4], [4, 5], [5, 6], [6, 3], // east loop
    [2, 7], [7, 8], [8, 6], // a side road that only leads east
  ]);
  return { nodes, edges: e, directed: true, scale: 0.1 };
}

/** A small black-and-white picture: each black pixel is a vertex, joined to black pixels above, below, left and right. */
function image() {
  const rows = [
    '##....#...',
    '##...###..',
    '#.....#...',
    '..........',
    '...##....#',
    '...###..##',
  ];
  const nodes = [];
  const id = {};
  rows.forEach((row, r) =>
    [...row].forEach((ch, c) => {
      if (ch !== '#') return;
      id[`${r},${c}`] = nodes.length;
      nodes.push({ x: 50 + c * 56, y: 45 + r * 62, label: LETTERS[nodes.length] ?? String(nodes.length) });
    }),
  );
  const pairs = [];
  for (const key of Object.keys(id)) {
    const [r, c] = key.split(',').map(Number);
    if (id[`${r},${c + 1}`] !== undefined) pairs.push([id[key], id[`${r},${c + 1}`]]);
    if (id[`${r + 1},${c}`] !== undefined) pairs.push([id[key], id[`${r + 1},${c}`]]);
  }
  return { nodes, edges: edges(pairs), directed: false, scale: 0.1 };
}

/** Friendships recorded one at a time. Some new friendships join people who were already linked through others. */
function friends() {
  const nodes = named([
    [60, 80], [190, 50], [300, 110], [150, 200], [60, 320], [250, 300], // A–F
    [420, 60], [540, 120], [450, 220], [560, 310], // G–J
  ]);
  const e = edges([
    [0, 1], [1, 2], [6, 7], [3, 4], [0, 3], [7, 8], [2, 3], // A–B, B–C, G–H, D–E, A–D, H–I, C–D (already linked)
    [4, 5], [8, 9], [1, 3], [6, 9], [5, 3], // E–F, I–J, B–D (already), G–J (already), F–D (already)
  ]);
  return { nodes, edges: e, directed: false, scale: 0.1 };
}

/** Tasks with dependencies: a directed graph with no cycles. */
function tasks() {
  const nodes = named([
    [60, 200], [190, 90], [190, 310], [330, 90], [330, 310], [450, 200], [560, 200],
  ]);
  const e = edges([
    [0, 1], [0, 2], [1, 3], [2, 4], [1, 4], [3, 5], [4, 5], [5, 6],
  ]);
  return { nodes, edges: e, directed: true, scale: 0.1 };
}

export const presets = [
  { id: 'clusters', name: 'Groups of similar items', input: clusters },
  { id: 'one-way', name: 'One-way streets', input: oneWay },
  { id: 'image', name: 'Blobs in a picture', input: image },
  { id: 'friends', name: 'Friendships, one at a time', input: friends },
  { id: 'tasks', name: 'Tasks with dependencies (no cycles)', input: tasks },
];
