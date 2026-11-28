// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the Voronoi page: the sites. Area: 600 x 400.
import { mulberry32 } from '../../lib/rng.js';

function random(n, seed, box = { x: 30, y: 30, w: 540, h: 340 }) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => ({ x: Math.round(box.x + r() * box.w), y: Math.round(box.y + r() * box.h) }));
}

export const presets = [
  { id: 'random-12', name: '12 random sites', input: () => random(12, 6) },
  { id: 'random-100', name: '100 random sites', input: () => random(100, 21) },
];
