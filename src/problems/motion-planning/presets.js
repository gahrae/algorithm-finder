// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Example inputs for the motion planning page. Point 0 is the start, point 1
// the goal, then each group of 4 points is one obstacle (corners in order).
// Each "works well" or "falls short" claim links to one of these.

const box = (x0, y0, x1, y1) => [
  { x: x0, y: y0 },
  { x: x1, y: y0 },
  { x: x1, y: y1 },
  { x: x0, y: y1 },
];

export const presets = [
  {
    id: 'two-boxes',
    name: 'Two boxes in the way',
    input: () => [{ x: 40, y: 200 }, { x: 560, y: 200 }, ...box(140, 100, 240, 260), ...box(340, 150, 450, 330)],
  },
  {
    id: 'open-field',
    name: 'Open field, diagonal trip',
    input: () => [{ x: 60, y: 340 }, { x: 540, y: 70 }, ...box(420, 260, 500, 330)],
  },
  {
    id: 'narrow-gap',
    name: 'Wall with narrow gaps',
    input: () => [{ x: 80, y: 200 }, { x: 520, y: 200 }, ...box(280, 10, 320, 194), ...box(280, 206, 320, 390)],
  },
  {
    id: 'u-trap',
    name: 'Start inside a U',
    input: () => [{ x: 210, y: 200 }, { x: 520, y: 200 }, ...box(260, 100, 280, 300), ...box(140, 100, 260, 120), ...box(140, 280, 260, 300)],
  },
  {
    id: 'enclosed-goal',
    name: 'Goal walled in (no path)',
    input: () => [{ x: 80, y: 200 }, { x: 450, y: 200 }, ...box(380, 130, 520, 145), ...box(380, 255, 520, 270), ...box(380, 130, 395, 270), ...box(505, 130, 520, 270)],
  },
  {
    id: 'scattered',
    name: 'Eight scattered obstacles',
    input: () => [
      { x: 30, y: 30 },
      { x: 570, y: 370 },
      ...box(80, 60, 150, 140),
      ...box(200, 20, 250, 120),
      ...box(120, 200, 220, 260),
      ...box(290, 150, 360, 230),
      ...box(400, 40, 470, 110),
      ...box(260, 290, 330, 380),
      ...box(420, 200, 500, 280),
      ...box(520, 120, 580, 170),
    ],
  },
];
