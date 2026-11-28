// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the range search page. Points 0 and 1 are opposite
// corners of the query rectangle. Coordinates live in a 600 x 400 area.
import { mulberry32 } from '../../lib/rng.js';

function random(n, seed, box = { x: 20, y: 20, w: 560, h: 360 }) {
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

const data = () => random(300, 17);

export const presets = [
  { id: 'small-box', name: '300 points, small box', input: () => [{ x: 250, y: 150 }, { x: 330, y: 210 }, ...data()] },
  { id: 'big-box', name: '300 points, box covering most of them', input: () => [{ x: 40, y: 30 }, { x: 560, y: 370 }, ...data()] },
  { id: 'tall-thin', name: '300 points, tall thin box', input: () => [{ x: 290, y: 20 }, { x: 310, y: 380 }, ...data()] },
  { id: 'wide-flat', name: '300 points, wide flat box', input: () => [{ x: 20, y: 190 }, { x: 580, y: 210 }, ...data()] },
  { id: 'clustered', name: 'Tight cluster, small box inside it', input: () => [{ x: 430, y: 260 }, { x: 450, y: 280 }, ...disc(250, 9, 440, 270, 40), ...random(50, 31)] },
  { id: 'few', name: '10 points', input: () => [{ x: 150, y: 100 }, { x: 420, y: 300 }, ...random(10, 2)] },
];
