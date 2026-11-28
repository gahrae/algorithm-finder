// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the convex hull page. Each "works well" or "falls short"
// claim links to one of these. Coordinates live in a 600 x 400 drawing area.
import { mulberry32 } from '../../lib/rng.js';

function randomPoints(n, seed, box = { x: 40, y: 40, w: 520, h: 320 }) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => ({ x: Math.round(box.x + r() * box.w), y: Math.round(box.y + r() * box.h) }));
}

/** n points on a circle, listed in a scrambled order. Every point is a corner. */
function circle(n, step = 7) {
  return Array.from({ length: n }, (_, i) => {
    const a = ((i * step) % n) * ((Math.PI * 2) / n);
    return { x: Math.round(300 + Math.cos(a) * 170), y: Math.round(200 + Math.sin(a) * 170) };
  });
}

/** Four corners far out, everything else well inside them. */
function fewCorners() {
  const inner = randomPoints(116, 19, { x: 200, y: 140, w: 200, h: 120 });
  return [{ x: 40, y: 200 }, { x: 300, y: 30 }, { x: 560, y: 200 }, { x: 300, y: 370 }, ...inner];
}

/** A 7 x 5 grid: many points lie exactly on hull edges. */
function grid() {
  return Array.from({ length: 35 }, (_, i) => ({ x: 120 + (i % 7) * 60, y: 80 + Math.floor(i / 7) * 60 }));
}

export const presets = [
  { id: 'random-30', name: '30 random points', input: () => randomPoints(30, 5) },
  { id: 'circle-40', name: '40 points on a circle', input: () => circle(40, 13) },
  { id: 'few-corners', name: '120 points, 4 corners', input: fewCorners },
  { id: 'grid', name: '7 × 5 grid (points on edges)', input: grid },
  { id: 'random-200', name: '200 random points', input: () => randomPoints(200, 42) },
];
