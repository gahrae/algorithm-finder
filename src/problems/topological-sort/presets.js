// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the topological sort page. Each "works well" / "falls
// short" claim links to one of these. Coordinates live in a 600 x 400
// drawing area. Every graph is directed: an edge u → v means u comes first.

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const named = (xy) => xy.map(([x, y], i) => ({ x, y, label: LETTERS[i] ?? String(i) }));
const edges = (pairs) => pairs.map(([u, v]) => ({ u, v, w: 1 }));
const dag = (xy, pairs) => ({ nodes: named(xy), edges: edges(pairs), directed: true, scale: 0.1 });

/** A course plan: an edge points from a course to one that needs it. */
function courses() {
  return dag(
    [
      [60, 90], [60, 300], // A Intro programming, B Discrete maths
      [200, 60], [200, 200], [200, 340], // C Data structures, D Logic, E Probability
      [350, 110], [350, 290], // F Algorithms, G Statistics
      [480, 200], [560, 330], // H Machine learning, I Theory of computation
    ],
    [
      [0, 2], [1, 3], [1, 4], [2, 5], [3, 5], [4, 6], [5, 7], [6, 7], [3, 8], [5, 8],
    ],
  );
}

/** Build steps where one dependency was added by mistake, closing a loop B → C → D → B. */
function cycle() {
  return dag(
    [[60, 200], [200, 90], [360, 90], [280, 230], [460, 300], [200, 330], [560, 160]],
    [
      [0, 1], [1, 2], [2, 3], [3, 1], // the loop
      [3, 4], [0, 5], [5, 4], [2, 6],
    ],
  );
}

/** A long chain of steps, each needing the one before, plus a few shortcuts. Only one order works. */
function chain() {
  const xy = [];
  for (let i = 0; i < 16; i++) {
    const row = Math.floor(i / 6);
    const col = row % 2 === 0 ? i % 6 : 5 - (i % 6);
    xy.push([60 + col * 96, 70 + row * 130]);
  }
  const pairs = [];
  for (let i = 0; i + 1 < 16; i++) pairs.push([i, i + 1]);
  pairs.push([0, 3], [4, 9], [7, 12], [10, 15]);
  return dag(xy, pairs);
}

/** A build with independent parts: work comes out in rounds that could run in parallel. */
function build() {
  return dag(
    [
      [60, 70], [60, 200], [60, 330], // A, B, C: fetch sources
      [210, 120], [210, 280], // D, E: compile libraries
      [360, 60], [360, 200], [360, 340], // F, G, H: compile programs
      [510, 130], [510, 290], // I: link, J: run tests
    ],
    [
      [0, 3], [1, 3], [1, 4], [2, 4], [3, 5], [3, 6], [4, 6], [4, 7], [5, 8], [6, 8], [7, 9], [8, 9],
    ],
  );
}

export const presets = [
  { id: 'courses', name: 'Course prerequisites', input: courses },
  { id: 'build', name: 'Build steps in rounds', input: build },
  { id: 'cycle', name: 'A dependency loop', input: cycle },
  { id: 'chain', name: 'Long chain (only one order)', input: chain },
];
