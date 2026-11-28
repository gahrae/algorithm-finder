// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example shapes for the medial axis page. The points, in order, are the
// corners of a polygon. Each "works well" / "falls short" claim links to one.

const noisyTop = () => {
  const pts = [{ x: 100, y: 120 }];
  for (let k = 1; k < 20; k++) pts.push({ x: 100 + k * 20, y: k % 2 ? 112 : 120 });
  pts.push({ x: 500, y: 120 }, { x: 500, y: 280 }, { x: 100, y: 280 });
  return pts;
};

export const presets = [
  { id: 'rectangle', name: 'Rectangle', input: () => [{ x: 100, y: 120 }, { x: 500, y: 120 }, { x: 500, y: 280 }, { x: 100, y: 280 }] },
  { id: 'triangle', name: 'Triangle', input: () => [{ x: 120, y: 340 }, { x: 300, y: 50 }, { x: 500, y: 340 }] },
  {
    id: 'l-shape',
    name: 'L shape (one inward corner)',
    input: () => [{ x: 100, y: 60 }, { x: 240, y: 60 }, { x: 240, y: 220 }, { x: 500, y: 220 }, { x: 500, y: 340 }, { x: 100, y: 340 }],
  },
  { id: 'noisy-rectangle', name: 'Rectangle with a bumpy top edge', input: noisyTop },
  {
    id: 'thin-strip',
    name: 'Thin diagonal strip',
    input: () => [{ x: 80, y: 330 }, { x: 500, y: 60 }, { x: 504, y: 66 }, { x: 84, y: 336 }],
  },
  {
    id: 'star',
    name: 'Five-pointed star',
    input: () =>
      Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 ? 70 : 170;
        return { x: Math.round(300 + r * Math.cos(a)), y: Math.round(205 + r * Math.sin(a)) };
      }),
  },
];
