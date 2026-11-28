// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the kd-tree page, in a 600 x 400 area. Point 0 is the
// query; the others are the data. Each claim links to one of these.
import { mulberry32 } from '../../lib/rng.js';

function scatter(n, seed) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => ({ x: Math.round(20 + r() * 560), y: Math.round(20 + r() * 360) }));
}

export const presets = [
  { id: 'random-80', name: '80 random points', input: () => [{ x: 290, y: 170 }, ...scatter(80, 7)] },
  { id: 'random-20', name: '20 random points', input: () => [{ x: 420, y: 260 }, ...scatter(20, 3)] },
  {
    id: 'circle',
    name: 'Query at the centre of a ring of points',
    input: () => {
      const r = mulberry32(9);
      const ring = Array.from({ length: 30 }, (_, i) => {
        const a = (2 * Math.PI * i) / 30;
        const rad = 150 + Math.round(r() * 6);
        return { x: Math.round(300 + rad * Math.cos(a)), y: Math.round(200 + rad * Math.sin(a)) };
      });
      return [{ x: 300, y: 200 }, ...ring];
    },
  },
  {
    id: 'sorted',
    name: 'Points that arrive in order along a curve',
    input: () => {
      const pts = Array.from({ length: 40 }, (_, i) => ({ x: 20 + i * 14, y: Math.round(380 - 9 * i + 40 * Math.sin(i / 3)) }));
      return [{ x: 330, y: 260 }, ...pts.map((p) => ({ x: p.x, y: Math.max(10, Math.min(390, p.y)) }))];
    },
  },
  { id: 'few', name: 'Just 5 points', input: () => [{ x: 300, y: 200 }, { x: 120, y: 90 }, { x: 470, y: 120 }, { x: 200, y: 320 }, { x: 520, y: 330 }, { x: 330, y: 260 }] },
];
