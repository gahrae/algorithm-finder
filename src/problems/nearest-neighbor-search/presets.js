// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the nearest neighbour page. Point 0 is the query.
// Coordinates live in a 600 x 400 drawing area.
import { mulberry32 } from '../../lib/rng.js';

function random(n, seed, box = { x: 30, y: 30, w: 540, h: 340 }) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => ({ x: Math.round(box.x + r() * box.w), y: Math.round(box.y + r() * box.h) }));
}

function disc(n, seed, cx, cy, rad) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * rad;
    return { x: Math.round(cx + Math.cos(a) * d), y: Math.round(cy + Math.sin(a) * d) };
  });
}

export const presets = [
  { id: 'uniform-200', name: '200 random points', input: () => [{ x: 310, y: 190 }, ...random(200, 8)] },
  { id: 'small-12', name: '12 random points', input: () => [{ x: 280, y: 220 }, ...random(12, 4)] },
  { id: 'clustered', name: 'Tight cluster plus a few outliers', input: () => [{ x: 455, y: 285 }, ...disc(180, 3, 450, 280, 35), ...random(20, 12)] },
  {
    id: 'circle',
    name: 'Points on a circle, query at the centre',
    input: () => [{ x: 300, y: 200 }, ...Array.from({ length: 100 }, (_, i) => ({ x: Math.round(300 + 180 * Math.cos((i * 2 * Math.PI) / 100)), y: Math.round(200 + 180 * Math.sin((i * 2 * Math.PI) / 100)) }))],
  },
  { id: 'vertical-band', name: 'Narrow vertical band', input: () => [{ x: 300, y: 200 }, ...random(150, 21, { x: 292, y: 20, w: 16, h: 360 })] },
];
