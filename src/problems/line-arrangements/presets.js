// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the line arrangements page. Points come in pairs; each
// pair defines one line.
import { mulberry32 } from '../../lib/rng.js';

function randomLines(n, seed) {
  const r = mulberry32(seed);
  const pts = [];
  for (let i = 0; i < n; i++) {
    pts.push({ x: Math.round(40 + r() * 520), y: Math.round(30 + r() * 340) });
    pts.push({ x: Math.round(40 + r() * 520), y: Math.round(30 + r() * 340) });
  }
  return pts;
}

/** Lines through a common centre: each pair is symmetric about it. */
function star() {
  const c = { x: 300, y: 180 };
  const ds = [
    [150, 0],
    [120, 70],
    [60, 120],
    [-20, 140],
    [-110, 90],
  ];
  const pts = ds.flatMap(([dx, dy]) => [
    { x: c.x + dx, y: c.y + dy },
    { x: c.x - dx, y: c.y - dy },
  ]);
  return [...pts, { x: 40, y: 360 }, { x: 560, y: 340 }];
}

export const presets = [
  { id: 'three-lines', name: 'Three lines', input: () => [{ x: 80, y: 340 }, { x: 330, y: 40 }, { x: 270, y: 40 }, { x: 540, y: 350 }, { x: 40, y: 260 }, { x: 560, y: 280 }] },
  { id: 'general-6', name: 'Six lines in general position', input: () => randomLines(6, 4) },
  {
    id: 'grid',
    name: 'Three by three grid (parallel lines)',
    input: () => [
      ...[100, 200, 300].flatMap((y) => [{ x: 60, y }, { x: 540, y }]),
      ...[180, 300, 420].flatMap((x) => [{ x, y: 40 }, { x, y: 360 }]),
    ],
  },
  { id: 'star', name: 'Five lines through one point', input: star },
  { id: 'random-12', name: '12 random lines', input: () => randomLines(12, 9) },
  { id: 'random-30', name: '30 random lines', input: () => randomLines(30, 21) },
];
