// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the intersection detection page. Points 0-1 are
// segment s0, points 2-3 segment s1, and so on. Area: 600 x 400.
import { mulberry32 } from '../../lib/rng.js';

/** n short segments with random positions and directions. */
function shortSegments(n, seed, len = 40) {
  const r = mulberry32(seed);
  const out = [];
  for (let k = 0; k < n; k++) {
    const x = 40 + r() * 520;
    const y = 40 + r() * 320;
    const a = r() * Math.PI;
    out.push({ x: Math.round(x), y: Math.round(y) }, { x: Math.round(x + Math.cos(a) * len), y: Math.round(y + Math.sin(a) * len) });
  }
  return out;
}

export const presets = [
  { id: 'short-30', name: '30 short random segments', input: () => shortSegments(30, 5) },
  {
    id: 'ladder',
    name: '20 long horizontal segments, none crossing',
    input: () => Array.from({ length: 20 }, (_, k) => [{ x: 40 + (k % 3) * 10, y: 30 + k * 18 }, { x: 560 - (k % 4) * 10, y: 30 + k * 18 }]).flat(),
  },
  {
    id: 'ladder-crossed',
    name: 'The same ladder plus one diagonal',
    input: () => [...Array.from({ length: 20 }, (_, k) => [{ x: 40 + (k % 3) * 10, y: 30 + k * 18 }, { x: 560 - (k % 4) * 10, y: 30 + k * 18 }]).flat(), { x: 520, y: 20 }, { x: 580, y: 390 }],
  },
  {
    id: 'star',
    name: '12 segments through one point',
    input: () => Array.from({ length: 12 }, (_, k) => {
      const a = (k * Math.PI) / 12;
      return [{ x: Math.round(300 + 170 * Math.cos(a)), y: Math.round(200 + 170 * Math.sin(a)) }, { x: Math.round(300 - 170 * Math.cos(a)), y: Math.round(200 - 170 * Math.sin(a)) }];
    }).flat(),
  },
  {
    id: 'touching',
    name: 'Segments that only touch at ends',
    input: () => [{ x: 100, y: 100 }, { x: 250, y: 200 }, { x: 250, y: 200 }, { x: 400, y: 100 }, { x: 400, y: 300 }, { x: 500, y: 300 }, { x: 300, y: 300 }, { x: 400, y: 300 }, { x: 150, y: 250 }, { x: 150, y: 380 }],
  },
];
