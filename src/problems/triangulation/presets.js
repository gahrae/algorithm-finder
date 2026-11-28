// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the triangulation page. Coordinates live in a 600 x 400 area.
import { mulberry32 } from '../../lib/rng.js';

function random(n, seed, box = { x: 40, y: 40, w: 520, h: 320 }) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => ({ x: Math.round(box.x + r() * box.w), y: Math.round(box.y + r() * box.h) }));
}

export const presets = [
  {
    id: 'jittered-grid',
    name: '8 × 5 grid, inner points nudged',
    input: () => {
      const r = mulberry32(9);
      return Array.from({ length: 40 }, (_, i) => {
        const col = i % 8;
        const row = Math.floor(i / 8);
        const inner = col > 0 && col < 7 && row > 0 && row < 4; // the outline stays straight
        return { x: Math.round(90 + col * 60 + (inner ? (r() - 0.5) * 36 : 0)), y: Math.round(70 + row * 65 + (inner ? (r() - 0.5) * 36 : 0)) };
      });
    },
  },
  { id: 'random-30', name: '30 random points', input: () => random(30, 4) },
  { id: 'random-150', name: '150 random points', input: () => random(150, 12) },
  { id: 'grid', name: '6 × 5 grid (many points on one circle)', input: () => Array.from({ length: 30 }, (_, i) => ({ x: 125 + (i % 6) * 70, y: 60 + Math.floor(i / 6) * 70 })) },
];
