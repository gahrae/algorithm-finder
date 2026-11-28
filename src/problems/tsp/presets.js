// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the TSP page. Each "works well" or "falls short" claim
// links to one of these, so readers can check it themselves.
// Coordinates live in a 600 x 400 drawing area.
import { mulberry32 } from '../../lib/rng.js';

const W = 600;
const H = 400;
const M = 30; // margin

function randomPoints(n, seed) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => ({ x: Math.round(M + r() * (W - 2 * M)), y: Math.round(M + r() * (H - 2 * M)) }));
}

function clusters(seed) {
  const r = mulberry32(seed);
  const centres = [
    { x: 110, y: 100 },
    { x: 480, y: 90 },
    { x: 300, y: 320 },
    { x: 520, y: 330 },
  ];
  const pts = [];
  for (const c of centres) {
    for (let i = 0; i < 7; i++) {
      const a = r() * Math.PI * 2;
      const d = r() * 45;
      pts.push({ x: Math.round(c.x + Math.cos(a) * d), y: Math.round(c.y + Math.sin(a) * d) });
    }
  }
  return pts;
}

/**
 * Points on a horizontal line at 0, +1, -2, +4, -8, ... (scaled), with the
 * start in the middle. Each nearest unvisited point is on the opposite side,
 * so nearest neighbour sweeps back and forth across the line.
 */
function zigzag() {
  const offsets = [0, 1, -2, 4, -8, 16, -32];
  return offsets.map((o, i) => ({ x: 380 + o * 8, y: 190 + i * 3 }));
}

export const presets = [
  { id: 'random-20', name: '20 random points', input: () => randomPoints(20, 7) },
  { id: 'small-8', name: '8 random points', input: () => randomPoints(8, 3) },
  { id: 'small-10', name: '10 random points', input: () => randomPoints(10, 11) },
  { id: 'clusters', name: 'Four clusters', input: () => clusters(5) },
  { id: 'zigzag', name: 'Zig-zag on a line', input: zigzag },
  {
    id: 'circle',
    name: 'Circle (optimum is obvious)',
    input: () =>
      Array.from({ length: 16 }, (_, i) => {
        const a = (i * 7 * Math.PI * 2) / 16; // shuffled order around the circle
        return { x: Math.round(300 + Math.cos(a) * 160), y: Math.round(200 + Math.sin(a) * 160) };
      }),
  },
  {
    id: 'grid',
    name: '5 × 4 grid',
    input: () => Array.from({ length: 20 }, (_, i) => ({ x: 120 + (i % 5) * 90, y: 70 + Math.floor(i / 5) * 90 })),
  },
  { id: 'random-200', name: '200 random points', input: () => randomPoints(200, 42) },
];
