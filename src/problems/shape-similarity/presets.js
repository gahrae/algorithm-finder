// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the shape similarity page. Each list holds curve A
// (first half) followed by curve B (second half). Each "works well" or
// "falls short" claim links to one of these.
import { mulberry32 } from '../../lib/rng.js';

const round = (p) => ({ x: Math.round(p.x), y: Math.round(p.y) });

/** A gentle wave from left to right, n points. */
function wave(n, { y0 = 160, amp = 50, x0 = 60, x1 = 540, phase = 0 } = {}) {
  return Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0 : i / (n - 1);
    return round({ x: x0 + t * (x1 - x0), y: y0 + amp * Math.sin(phase + t * Math.PI * 2) });
  });
}

function jitter(pts, seed, size) {
  const r = mulberry32(seed);
  return pts.map((p) => round({ x: p.x + (r() - 0.5) * 2 * size, y: p.y + (r() - 0.5) * 2 * size }));
}

const shift = (pts, dx, dy) => pts.map((p) => ({ x: p.x + dx, y: p.y + dy }));

export const presets = [
  {
    id: 'similar',
    name: 'Two similar waves',
    input: () => [...wave(10), ...jitter(shift(wave(10), 0, 60), 3, 12)],
  },
  {
    id: 'reversed',
    name: 'Same path, opposite direction',
    input: () => [...wave(10), ...shift(wave(10), 0, 20).reverse()],
  },
  {
    id: 'outlier',
    name: 'One stray point',
    input: () => {
      const b = shift(wave(10), 0, 30);
      b[5] = { x: b[5].x, y: 370 };
      return [...wave(10), ...b];
    },
  },
  {
    id: 'sparse',
    name: 'Parallel lines, staggered vertices',
    input: () => [
      { x: 100, y: 150 },
      { x: 200, y: 150 },
      { x: 400, y: 150 },
      { x: 500, y: 150 },
      { x: 100, y: 190 },
      { x: 300, y: 190 },
      { x: 500, y: 190 },
    ],
  },
  {
    id: 'uneven-sampling',
    name: 'Same wave, sampled unevenly',
    input: () => {
      // B follows the same wave 30 lower, but 9 of its 12 points are crowded into the first half.
      const ts = [0, 0.0625, 0.125, 0.1875, 0.25, 0.3125, 0.375, 0.4375, 0.5, 0.6667, 0.8333, 1];
      const b = ts.map((t) => round({ x: 60 + t * 480, y: 190 + 50 * Math.sin(t * Math.PI * 2) }));
      return [...wave(12), ...b];
    },
  },
  {
    id: 'large-similar',
    name: 'Two similar waves, 120 points each',
    input: () => [...wave(120), ...jitter(shift(wave(120), 0, 40), 9, 10)],
  },
  {
    id: 'large-different',
    name: 'Wave against a straight line, 120 points each',
    input: () => [...wave(120), ...wave(120, { amp: 0, y0: 330 })],
  },
];
