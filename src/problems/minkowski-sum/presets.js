// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the Minkowski sum page. Points left of x = 300 form A,
// the rest form B. Each "works well" / "falls short" claim links to one.
import { mulberry32 } from '../../lib/rng.js';

const ngon = (cx, cy, r, k, turn = 0) =>
  Array.from({ length: k }, (_, i) => {
    const a = turn + (i * 2 * Math.PI) / k;
    return { x: Math.round(cx + r * Math.cos(a)), y: Math.round(cy + r * Math.sin(a)) };
  });

function cloud(n, cx, cy, r, seed) {
  const rand = mulberry32(seed);
  const out = [];
  while (out.length < n) {
    const x = (rand() * 2 - 1) * r;
    const y = (rand() * 2 - 1) * r;
    if (x * x + y * y <= r * r) out.push({ x: Math.round(cx + x), y: Math.round(cy + y) });
  }
  return out;
}

export const presets = [
  {
    id: 'square-triangle',
    name: 'Square plus triangle',
    input: () => [
      { x: 110, y: 150 }, { x: 190, y: 150 }, { x: 190, y: 230 }, { x: 110, y: 230 },
      { x: 450, y: 160 }, { x: 495, y: 232 }, { x: 408, y: 222 },
    ],
  },
  {
    id: 'two-squares',
    name: 'Two squares (parallel edges)',
    input: () => [
      { x: 110, y: 150 }, { x: 190, y: 150 }, { x: 190, y: 230 }, { x: 110, y: 230 },
      { x: 420, y: 170 }, { x: 480, y: 170 }, { x: 480, y: 230 }, { x: 420, y: 230 },
    ],
  },
  { id: 'polygons-16-12', name: '16-gon plus 12-gon', input: () => [...ngon(150, 200, 60, 16, 0.1), ...ngon(450, 200, 40, 12, 0.3)] },
  { id: 'point-clouds', name: 'Two clouds of points', input: () => [...cloud(30, 150, 200, 60, 4), ...cloud(15, 450, 200, 40, 9)] },
  {
    id: 'robot-obstacle',
    name: 'Obstacle plus robot (turned 180 degrees)',
    input: () => [
      { x: 120, y: 160 }, { x: 200, y: 140 }, { x: 230, y: 220 }, { x: 170, y: 270 }, { x: 100, y: 240 },
      // A triangular robot, entered already rotated by 180 degrees.
      { x: 450, y: 230 }, { x: 420, y: 180 }, { x: 480, y: 180 },
    ],
  },
];
